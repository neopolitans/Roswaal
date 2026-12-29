/**
 * Autosave, and keeping open graphs in step with their files on disk.
 *
 * The queue itself is made by the editor, because switching project has to
 * flush it before anything here exists; see `saveQueue.ts`. This puts every
 * dirty graph and node map on it, writes it when the page is hidden, and
 * answers the daemon's news that a graph's file changed underneath it.
 */

import { useCallback, useEffect, useRef } from "react";

import { serialiseScript } from "../core/compiler/index.js";
import type { NodeScript } from "../core/schema.js";
import { api, type MapOutcome, ProjectChangedError, type ProjectInfo } from "./api.js";
import type { SaveQueue } from "./saveQueue.js";
import { store } from "./store.js";
import type { Dialogs } from "./useDialogs.js";

export interface AutosaveContext {
	saves: SaveQueue;
	project: ProjectInfo | null;
	ask: Dialogs["ask"];
	notify: Dialogs["notify"];
	onWriteFailed: (error: Error) => void;
	runCompile: (path: string | undefined, write: boolean, force?: boolean) => Promise<void>;
	/** Whether the host compiles a graph when it sees it written: the daemon, in Dynamic mode. */
	hostCompilesOnSave: { readonly current: boolean };
	/** A map Dynamic mode compiled after saving it: what it said. */
	onMapCompiled?: (results: MapOutcome[]) => void;
	/** A map saved and, in Dynamic mode, compiled: what the tree says of it is older now. */
	onMapSettled?: () => void;
	/** A graph just written: what was checked of it is older now. */
	onGraphSaved?: (path: string) => void;
}

export interface Autosave {
	/** Writes a graph now, and marks it saved if it has not changed since. */
	writeGraph: (path: string, script: NodeScript) => Promise<void>;
	/** Handles a file the daemon reports changed or removed. A ref, for an event listener set up once. */
	followDiskRef: { readonly current: (type: string, path: string) => Promise<void> };
}

/**
 * What to do with a graph's file as it now reads on disk.
 *
 * - `ours`: it is what this tab wrote, lately or just now, or what is open;
 * - `later`: somebody else's, but a wire is in the air or waiting in the menu,
 *   so it is asked again once that has landed;
 * - `reload`: somebody else's, and the open graph has nothing unsaved;
 * - `ask`: somebody else's, and the open graph has edits of its own.
 */
export function diskVerdict(
	disk: string,
	written: readonly string[],
	open: { text: string; dirty: boolean; busy: boolean },
): "ours" | "later" | "reload" | "ask" {
	if (written.includes(disk) || disk === open.text) return "ours";
	if (open.busy) return "later";
	return open.dirty ? "ask" : "reload";
}

/** What is said of graphs and node maps whose last change could not be saved in time. */
export function tooLate(paths: readonly string[]): string {
	const names = paths.map((path) => (path.split("/").pop() ?? path).replace(/\.\w+$/, ""));
	return `The last change to ${names.join(", ")} came too late to be saved: another project had been opened.`;
}

export function useAutosave(context: AutosaveContext): Autosave {
	const {
		saves,
		project,
		ask,
		notify,
		onWriteFailed,
		runCompile,
		hostCompilesOnSave,
		onMapCompiled,
		onMapSettled,
	} = context;

	// Autosave. The graph on disk is the document; there is no separate "saved"
	// copy to diverge from, so an explicit save button would only be ceremony.
	//
	// Every dirty graph is queued, not only the one on screen: the queue holds
	// a write per file, so a tab switched away from or closed inside the pause
	// is still written.
	const compileAfterSave = useRef<(path: string) => void>(() => undefined);
	compileAfterSave.current = (path) => {
		// The daemon's watcher compiles the file it sees written; compiling it
		// here as well did every compile twice.
		if (project?.config.compileMode === "hot" && !hostCompilesOnSave.current)
			void runCompile(path, true);
	};
	// A node map in Dynamic mode writes its project file as it is saved, as a
	// graph writes its Luau. Folders are not moved or made here: a path half
	// typed would drag its folder through every partial name. That waits for
	// the map's own Compile, and until then a path not on disk keeps the last
	// project file, which the map's errors say.
	const compileMapAfterSave = useRef<(path: string) => void>(() => undefined);
	compileMapAfterSave.current = (path) => {
		if (project?.config.compileMode !== "hot") {
			onMapSettled?.();
			return;
		}
		void api
			.compileMap({ path, write: true, sync: false })
			.then(({ results }) => onMapCompiled?.(results))
			.catch(() => undefined)
			.finally(() => onMapSettled?.());
	};
	/**
	 * What this tab recently wrote to each graph, newest last, to tell its own
	 * writes from somebody else's.
	 *
	 * Several, not the last one. With Dynamic compiling every save is followed
	 * by the daemon's news that the file changed, and when saves come quickly
	 * that news can arrive about one write after the next has been made. Known
	 * only by the newest, the older one read as somebody else's edit, and a
	 * clean graph took it: a recombined pin came apart on its own.
	 */
	const lastWritten = useRef(new Map<string, string[]>());
	const graphSaved = useRef(context.onGraphSaved);
	graphSaved.current = context.onGraphSaved;
	/**
	 * Runs a write put off until now. Refused because its project is not open
	 * any more, it came too late, which is said; nothing else is wrong.
	 */
	const inTime = useCallback(
		async (path: string, root: string | null, write: () => Promise<void>) => {
			try {
				await write();
			} catch (err) {
				if (!(err instanceof ProjectChangedError) || root === api.projectRoot()) throw err;
				notify("A change was not saved", tooLate([path]));
			}
		},
		[notify],
	);
	const writeGraph = useCallback(async (path: string, script: NodeScript, root?: string | null) => {
		const recent = lastWritten.current.get(path) ?? [];
		lastWritten.current.set(path, [...recent, serialiseScript(script)].slice(-16));
		await api.writeScript(path, script, root);
		store.markSaved(path, script);
		// Before the compile that may follow, which then counts as the newer.
		graphSaved.current?.(path);
		compileAfterSave.current(path);
	}, []);
	useEffect(() => {
		const queued = new Map<string, NodeScript>();
		return store.subscribe(() => {
			const root = api.projectRoot();
			for (const { path, script } of store.unsaved()) {
				if (queued.get(path) === script) continue;
				queued.set(path, script);
				saves.put(path, () => inTime(path, root, () => writeGraph(path, script, root)));
			}
		});
	}, [saves, writeGraph, inTime]);

	/**
	 * Leaving the page: write what is waiting, and say so if there is any.
	 *
	 * A hidden tab may be closed without another chance, so the queue is
	 * written as soon as the page is hidden. The browser's own "leave this
	 * page?" question is asked only while something has not been written yet.
	 */
	useEffect(() => {
		const hidden = () => {
			if (document.visibilityState === "hidden") saves.flushAll().catch(onWriteFailed);
		};
		const leaving = (event: BeforeUnloadEvent) => {
			if (!saves.busy()) return;
			saves.flushAll().catch(onWriteFailed);
			event.preventDefault();
		};
		document.addEventListener("visibilitychange", hidden);
		window.addEventListener("beforeunload", leaving);
		return () => {
			document.removeEventListener("visibilitychange", hidden);
			window.removeEventListener("beforeunload", leaving);
		};
	}, [saves, onWriteFailed]);

	/**
	 * An open graph's file changed or went on disk: a branch switch, a pull,
	 * another editor.
	 *
	 * Nothing used to listen, so the next autosave wrote the graph on screen
	 * over the one just checked out. Now a clean graph takes what the file
	 * says, one with edits of its own asks which to keep, and one whose file
	 * is gone is closed. This tab's own writes come back here too and are
	 * recognised by their content.
	 */
	const followDisk = useCallback(
		async (type: string, path: string) => {
			if (!path.endsWith(".nodescript") || !store.document(path)) return;
			// A write of this file is waiting or on its way: this news is about
			// an older one, and the newer one will bring news of its own.
			if (type !== "removed" && saves.has(path)) return;
			const disk = await api.readScript(path).then(
				(reply) => reply.script,
				() => null,
			);
			const open = store.document(path);
			if (!open) return;

			if (disk === null) {
				if (type !== "removed") return;
				if (open.dirty) {
					notify(
						"A graph was deleted on disk",
						`${path} is gone. Your edits are still open, and saving them will bring the file back.`,
					);
					return;
				}
				saves.drop(path);
				store.closePath(path);
				return;
			}

			const verdict = diskVerdict(serialiseScript(disk), lastWritten.current.get(path) ?? [], {
				...open,
				text: serialiseScript(open.script),
			});
			if (verdict === "ours") return;
			if (verdict === "later") {
				setTimeout(() => void followDiskRef.current(type, path), 400);
				return;
			}
			if (verdict === "reload") {
				store.reload(path, disk);
				return;
			}

			saves.drop(path);
			const choice = await ask({
				kind: "choice",
				title: "This graph changed on disk",
				message: "It was changed outside this tab while you had edits that were not saved yet.",
				items: [path],
				choices: [
					{ value: "disk", label: "Use the file" },
					{ value: "mine", label: "Keep my edits", primary: true },
				],
			});
			const now = store.document(path);
			if (!now) return;
			if (choice === "disk") store.reload(path, disk);
			else saves.put(path, () => writeGraph(path, now.script));
		},
		[ask, notify, saves, writeGraph],
	);
	const followDiskRef = useRef(followDisk);
	followDiskRef.current = followDisk;

	/**
	 * Node maps autosave on the same terms graphs do, through the same queue,
	 * and every map with edits is queued, not only the one in front.
	 */
	useEffect(() => {
		const queued = new Map<string, unknown>();
		return store.subscribe(() => {
			const root = api.projectRoot();
			for (const { path, map } of store.unsavedMaps()) {
				if (queued.get(path) === map) continue;
				queued.set(path, map);
				saves.put(path, () =>
					inTime(path, root, async () => {
						await api.writeMap(path, map, root);
						store.markMapSaved(path, map);
						compileMapAfterSave.current(path);
					}),
				);
			}
		});
	}, [saves, inTime]);

	return { writeGraph, followDiskRef };
}
