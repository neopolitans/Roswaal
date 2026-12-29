/**
 * Application shell: project chrome around the canvas.
 *
 * Diagnostics are produced by running the compiler in the browser against the
 * in-memory graph, so they update as you wire rather than when you compile.
 * The daemon is asked only to put files on disk — same compiler, same result,
 * one source of truth.
 */

import {
	type ReactNode,
	useCallback,
	useDeferredValue,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";

import { toBase64 } from "../core/base64.js";
import { compile, type Diagnostic } from "../core/compiler/index.js";
import { offTargetNames, offTargetNodes } from "../core/compiler/validate.js";
import { readDocText, tidyDoc } from "../core/docComments.js";
import { buildSearchIndex, buildSite } from "../core/docs/site.js";
import { errorMessage } from "../core/errorMessage.js";
import { diffLines, shownLines } from "../core/lineDiff.js";
import { instanceSpecifier } from "../core/modules.js";
import type { InstanceLocation } from "../core/nodemap.js";
import { FUNCTION_NODES } from "../core/nodes/flow.js";
import { BUILTIN_NODES, createRegistry } from "../core/nodes/index.js";
import type { PlaceInstanceInfo } from "../core/rbx/browse.js";
import { indentUnit, type NodeDef, type RoswaalConfig } from "../core/schema.js";
import { unformattedGroups, unformattedMessage, unformattedWhat } from "../core/unformatted.js";
import {
	EXTENSIONS,
	OUTLINE_WIDTHS,
	PLACE_EDITOR,
	type PlaceEditorModule,
	type PlaceEditorSettings,
} from "../extensions/index.js";
import { AddPackageDialog, realmLanding } from "./AddPackageDialog.jsx";
import { AliasDocument } from "./AliasDocument.jsx";
import { analyseProject, graphLabel, mergeOutcomes } from "./analysis.js";
import {
	api,
	type CompileOutcome,
	type CompileStep,
	type MapOutcome,
	type NewProjectChoice,
	openEventStream,
	ProjectChangedError,
	type ProjectInfo,
	type RequireCycle,
	type TreeEntry,
} from "./api.js";
import { Canvas } from "./Canvas.jsx";
import { CanvasStrip, frameNode } from "./CanvasStrip.jsx";
import { PanelHead } from "./Cards.jsx";
import { CodePanel, type CodeTab, codeTabKey, codeValue } from "./CodePanel.jsx";
import { CompileToast } from "./CompileToast.jsx";
import { type CodeOpenRequest, onCodeEditRequest } from "./codeEditRequests.js";
import { cx } from "./cx.js";
import type { FormAnswers } from "./Dialog.jsx";
import { previewFor } from "./DocsPanel.jsx";
import { DocsSearch } from "./DocsSearch.jsx";
import { ExportMenu } from "./ExportMenu.jsx";
import { keepSession, takeSession } from "./editorSession.js";
import {
	type Clipping,
	declareModule,
	disconnectPin,
	setLiteral,
	setConfig as setNodeConfig,
	updateComment,
} from "./edits.js";
import { useExtension } from "./extensionSettings.js";
import { FloatingTools, ToolGroup } from "./FloatingTools.jsx";
import { chooseFolder } from "./folderDialog.js";
import { GraphSettings } from "./GraphSettings.jsx";
import { GraphTabs } from "./GraphTabs.jsx";
import {
	NOT_HERE,
	useCanImportPlace,
	useCanImportZip,
	useCanOpenDirectory,
	useHostCan,
	useRememberedFolders,
} from "./host.js";
import { Inspector } from "./Inspector.jsx";
import { IntroPanel } from "./IntroPanel.jsx";
import { MapCanvas, MapStrip, MapTools } from "./MapCanvas.jsx";
import {
	MapFilePanel,
	MapInstancePanel,
	MapSettingsPanel,
	MapTreeView,
	useMapEditor,
} from "./MapEditor.jsx";
import { MenuButton } from "./Menu.jsx";
import { ModeStrip } from "./ModeStrip.jsx";
import type { WireFrom } from "./menuSearch.js";
import type { NodeMenuTarget } from "./NodeActionMenu.jsx";
import type { MenuAnchor } from "./NodeMenu.jsx";
import { NodePicker } from "./NodePicker.jsx";
import { functionNameOf } from "./nodeConfig.js";
import { Overlays } from "./Overlays.jsx";
import type { PinMenuTarget } from "./PinMenu.jsx";
import { DockedPin, type PinnedFrame, PinnedWindow } from "./PinnedWindow.jsx";
import {
	PlaceBrowser,
	PlaceProperties,
	type PlaceTarget,
	rememberViewerChange,
	targetAtPath,
} from "./PlaceBrowser.jsx";
import { PlaceEditorOff } from "./PlaceEditorOff.jsx";
import { ProjectPicker } from "./ProjectPicker.jsx";
import { ProjectTree } from "./ProjectTree.jsx";
import { setEditorOpener, setPageReady, switchMode, useOnShown, useShowing } from "./pageHost.jsx";
import { IS_STATIC_HOST, openHome, openPage } from "./pages.js";
import {
	cardOf,
	DEFAULT_LAYOUT,
	foldCard,
	type PanelId,
	panelsFor,
	reopenPanel,
	showTab,
} from "./panels.js";
import {
	EMPTY as NO_PLACE_HISTORY,
	placeHasKeys,
	seen,
	setHistory as setPlaceHistory,
	setPlaceInFront,
	watchPlaceFocus,
} from "./placeHistory.js";
import { placeClassAt, readInstances, readOutline, rememberOutline } from "./placeOutline.js";
import { placeSaveState, saveKey, usePlaceSave } from "./placeSave.js";
import { readPreferences, wheelAction } from "./preferences.js";
import { SiteBanner } from "./previewBuild.jsx";
import { setProjectAliases } from "./projectAliases.js";
import { setProjectFunctions, setProjectTypes } from "./projectTypes.js";
import { RefactorPanel } from "./RefactorPanel.jsx";
import { forget, lastProject, remember } from "./recents.js";
import { previewSelection } from "./SelectionPreview.jsx";
import { SourceView } from "./SourceView.jsx";
import { type MapProblem, StatusPanel } from "./StatusPanel.jsx";
import { SaveQueue } from "./saveQueue.js";
import { isStaleBuild, STALE_BUILD_MESSAGE } from "./staleBuild.js";
import { sideKey, store, tabKey, useDocuments, useEditor, useOutline } from "./store.js";
import { showToast, Toasts } from "./Toast.jsx";
import { DocumentAction, DocumentBar, graphMenuEntries, ProjectBar } from "./Toolbar.jsx";
import { liveSelection, TouchBar } from "./TouchBar.jsx";
import { tooLate, useAutosave } from "./useAutosave.js";
import { useDialogs } from "./useDialogs.js";
import { useGraphCommands } from "./useGraphCommands.js";
import { useLayoutPrefs } from "./useLayoutPrefs.js";
import { dataModelField, useProjectActions } from "./useProjectActions.js";
import { SpecifierHints, VariablesPanel } from "./VariablesPanel.jsx";
import { WindowMark } from "./WindowMark.jsx";
import { Workspace } from "./Workspace.jsx";

/** Node packs, from the Project panel's foot. A module-level function, so ProjectTree's memo holds. */
const openNodePacks = () => void switchMode("designer");

/** Written as a code unit so the escape survives the JSX attribute. */
const SEP = String.fromCharCode(92);

/**
 * Asks the daemon which types the project's modules export. Best effort: a
 * daemon from before 0.30.0 has no answer, and the lists simply go without.
 */
function refreshTypes(): void {
	void api.exportedTypes().then(
		({ types, functions }) => {
			setProjectTypes(types);
			setProjectFunctions(functions ?? []);
		},
		() => {
			setProjectTypes([]);
			setProjectFunctions([]);
		},
	);
}

/**
 * Asks the daemon for the project's `.luaurc` files, so a specifier field can
 * offer the aliases somebody has already defined.
 *
 * Best effort and refreshed with the types: they change for the same reasons —
 * somebody edited a file — and a project with no `.luaurc` simply has none.
 */
function refreshAliases(): void {
	void api.luaurcFiles().then(
		({ files }) => setProjectAliases(files),
		() => setProjectAliases([]),
	);
}

/**
 * The page was opened on `#picker`: the docs' mark links here, and it opens
 * the editor with the projects panel up, as pressing the editor's own mark
 * does. That panel rather than the bare picker screen, because in the browser
 * build the panel is where the demos and your folders are.
 *
 * Read once when the module loads. The effect that tidies the address runs
 * twice in development, and the second run would find nothing to read.
 */
/** Script analysis with its own chevron down: a window of it is only its bar. */
const STATUS_FOLDED: ReadonlySet<PanelId> = new Set<PanelId>(["analysis"]);

const OPENED_FOR_PICKER = typeof window !== "undefined" && window.location.hash === "#picker";

export function App() {
	const editor = useEditor();
	const documents = useDocuments();
	const outline = useOutline();
	const [project, setProject] = useState<ProjectInfo | null>(null);
	const [customNodes, setCustomNodes] = useState<NodeDef[]>([]);
	const [menu, setMenu] = useState<MenuAnchor | null>(null);
	/**
	 * Where a node picked from the picker would land, and whether it is open.
	 *
	 * A world position rather than a boolean: the picker is opened by a
	 * right-click on the canvas, and the node goes where that click was however
	 * long you spend looking through it.
	 */
	const [nodePicker, setNodePicker] = useState<{ x: number; y: number; from?: WireFrom } | null>(
		null,
	);
	// A wire dropped into the menu or the picker is still half-done: a graph
	// taken from disk now would take the pin it is waiting to land on.
	useEffect(() => {
		store.hold("menu", Boolean(menu?.from || nodePicker?.from));
	}, [menu, nodePicker]);
	/** The docs page the editor's Ctrl+K jumped to, opened in the docs window. */
	const [docsJump, setDocsJump] = useState(false);
	const [pinMenu, setPinMenu] = useState<PinMenuTarget | null>(null);
	const [nodeMenu, setNodeMenu] = useState<NodeMenuTarget | null>(null);
	const [outcomes, setOutcomes] = useState<CompileOutcome[]>([]);
	/**
	 * Every graph as the last project compile or Check saw it, for Script
	 * analysis's Project scope; a graph compiled on its own since is merged in.
	 */
	const [checked, setChecked] = useState<{ outcomes: CompileOutcome[]; at: number } | null>(null);
	const [checking, setChecking] = useState<string | null>(null);
	/** Whether the walk the progress card shows was a Check: it says so, and that nothing was written. */
	const [walkIsCheck, setWalkIsCheck] = useState(false);
	/** Graphs saved since that check: what is listed of them is older. */
	const [editedSince, setEditedSince] = useState<ReadonlySet<string>>(new Set());
	/** A compile's outcomes, for the Project scope: all of them, or one graph's. */
	const noteOutcomes = useCallback((results: CompileOutcome[], whole: boolean) => {
		if (whole) {
			setChecked({ outcomes: results, at: Date.now() });
			setEditedSince(new Set());
			return;
		}
		setChecked((was) => (was ? { ...was, outcomes: mergeOutcomes(was.outcomes, results) } : was));
		setEditedSince((was) => {
			const next = new Set(was);
			for (const r of results) next.delete(r.scriptPath);
			return next;
		});
	}, []);
	// The walk of the current project compile, one entry per file. Empty
	// between compiles, and it holds the last walk until the next one starts.
	const [progress, setProgress] = useState<CompileStep[]>([]);
	// A compile this tab asked for is in flight. Narrower than `busy`, which is
	// also set for opening a project and writing a node map — neither of which
	// is a reason to stop editing the graph.
	const [compiling, setCompiling] = useState(false);
	const [statusOpen, setStatusOpen] = useState(true);
	const {
		prefs,
		updatePrefs,
		revealPanel,
		onDockResize,
		onDockResizeEnd,
		onDockToggle,
		onLayout,
		onFramePanel,
		onFramePanelEnd,
	} = useLayoutPrefs();
	const [settingsOpen, setSettingsOpen] = useState(false);
	/**
	 * The node map, Luau file or `.luaurc` in front, if a graph is not. Each has
	 * a tab of its own, kept by the store beside the graphs'.
	 *
	 * A `.luaurc` carries every one in the project, because the open file
	 * inherits from the files above it and a name added here must not collide
	 * with one of those. They are read when it is opened rather than held, so
	 * the document cannot be showing a file somebody changed on disk half an
	 * hour ago.
	 */
	const aliasDoc = editor.side?.kind === "luaurc" ? editor.side.doc : null;
	const source = editor.side?.kind === "luau" ? editor.side.doc : null;
	const mapDoc = editor.side?.kind === "map" ? editor.side.doc : null;
	const placeDoc = editor.side?.kind === "place" ? editor.side.doc : null;
	// Ctrl+Z undoes the place while its tab is in front, or Explorer or Properties was last clicked.
	useEffect(() => setPlaceInFront(placeDoc !== null), [placeDoc]);
	useEffect(() => watchPlaceFocus(), []);
	const layout = prefs.layout;

	/**
	 * The Refactor panel, there once the toolbar's Refactor button opens it.
	 * The button shuts it again, and a session starts without it.
	 */
	const [refactorShown, setRefactorShown] = useState(false);
	const toggleRefactor = useCallback(() => {
		if (refactorShown && layout.panels.refactor.open) {
			setRefactorShown(false);
			return;
		}
		setRefactorShown(true);
		setShowDrawer((prev) => ({ panel: "refactor", seq: (prev?.seq ?? 0) + 1 }));
		revealPanel("refactor");
		// A window never moved opens at the top of the graph, between the docks,
		// rather than over the Project panel.
		onLayout((l) => {
			const panel = l.panels.refactor;
			const start = DEFAULT_LAYOUT.panels.refactor.frame;
			if (!panel.floating || panel.frame.x !== start.x || panel.frame.y !== start.y) return l;
			const x = Math.max(start.x, Math.round((window.innerWidth - panel.frame.w) / 2));
			return {
				...l,
				panels: { ...l.panels, refactor: { ...panel, frame: { ...panel.frame, x } } },
			};
		});
	}, [refactorShown, layout.panels.refactor.open, revealPanel, onLayout]);

	/** The selection preview, which is opened deliberately and never sits open. */
	const [previewOpen, setPreviewOpen] = useState(false);

	const [mapOutcomes, setMapOutcomes] = useState<MapOutcome[]>([]);
	// Generated files whose graph has moved or gone. Rojo cannot tell they are
	// stale, so it syncs them, and the same module turns up twice.
	const [orphans, setOrphans] = useState<string[]>([]);
	const [unsynced, setUnsynced] = useState<{ graph: string; folder: string }[]>([]);
	const [cycles, setCycles] = useState<RequireCycle[]>([]);
	/** The project's own lines in Script analysis: stale and unsynced files, require cycles. */
	const refreshStale = useCallback(async () => {
		const stale = await api.orphans().catch(() => ({ orphans: [], unsynced: [], cycles: [] }));
		setOrphans(stale.orphans);
		setUnsynced(stale.unsynced ?? []);
		setCycles(stale.cycles ?? []);
	}, []);
	// And after every Check and compile: a compile changes the Luau a cycle is read from.
	useEffect(() => {
		if (checked) void refreshStale();
	}, [checked, refreshStale]);
	/**
	 * The Code panel's tabs, for each open graph: the fields of its nodes
	 * open as code, and the one in front. A graph's tabs come back when it
	 * does; see `CodePanel.tsx`.
	 */
	const [codeTabs, setCodeTabs] = useState<
		Record<string, { tabs: CodeTab[]; active: string | null }>
	>({});
	// Full view: the Code panel grown up over the graph, the side panels kept.
	const [codeFull, setCodeFull] = useState(false);
	/**
	 * The folder a new graph or map goes into.
	 *
	 * Set by clicking anything in the tree — a folder is itself, a file is its
	 * parent — and shown in the dialog before anything is created, so it is
	 * never a hidden setting. `null` means the project's source root, which is
	 * where everything went before this existed.
	 */
	const [targetDir, setTargetDir] = useState<string | null>(null);
	/**
	 * What the Project panel shows when the project has a place: its files, or
	 * the place's instances. The browser stays mounted once opened, as the
	 * tree does, so switching back keeps what was open.
	 */
	const [projectView, setProjectView] = useState<"files" | "datamodel">("files");
	const [placeSeen, setPlaceSeen] = useState(false);
	/** The place instance the Properties panel shows; the panel is there only while one is. */
	const [placeInspect, setPlaceInspect] = useState<PlaceTarget | null>(null);
	/** A reference followed in Properties, for the browser to pick and show. */
	const [placeReveal, setPlaceReveal] = useState<{
		index: number;
		seq: number;
		open?: boolean;
		selection?: readonly number[];
	} | null>(null);
	/** Slides a drawer out on a phone or a tablet: Properties, when it is asked for. */
	const [showDrawer, setShowDrawer] = useState<{ panel: PanelId; seq: number } | null>(null);

	/**
	 * Shows an instance's properties. Asked for outright -- a double-click or
	 * a double tap -- it also brings the panel out: its drawer on a tablet,
	 * and its dock back if that was collapsed.
	 */
	const onPlaceInspect = useCallback(
		(target: PlaceTarget | null, open: boolean) => {
			setPlaceInspect(target);
			if (!target || !open) return;
			setShowDrawer((prev) => ({ panel: "properties", seq: (prev?.seq ?? 0) + 1 }));
			revealPanel("properties");
		},
		[revealPanel],
	);
	const onPlacePick = useCallback((index: number) => {
		setPlaceReveal((prev) => ({ index, seq: (prev?.seq ?? 0) + 1 }));
	}, []);
	const onPlaceClose = useCallback(() => setPlaceInspect(null), []);
	// Another project's place numbers its instances differently.
	useEffect(() => setPlaceInspect(null), [project?.root]);
	/**
	 * The place in 3D, kept for the session so the camera is where it was when
	 * its tab comes back. A pick in the view picks in the browser, which shows
	 * it in Properties without bringing the panel out -- on a tablet its drawer
	 * would cover the view -- and the sky picks nothing. A box drawn in the view
	 * picks many, and the browser picks each. The view follows the browser's
	 * picked rows. Another project's place is a new view.
	 */
	//
	// An extension: loaded the first time a place's tab opens with it
	// on, and never while it is off, so a browser that does not want it pays
	// for none of it.
	const placeEditor = useExtension(PLACE_EDITOR);
	const sceneView = placeEditor.values as unknown as PlaceEditorSettings;
	const [viewer, setViewer] = useState<PlaceEditorModule | null>(null);
	const wantsViewer = placeEditor.on && placeDoc !== null;
	useEffect(() => {
		if (!wantsViewer || viewer) return;
		let live = true;
		void PLACE_EDITOR.load().then(
			(loaded) => {
				if (live) setViewer(loaded);
			},
			(err: unknown) => {
				if (!live) return;
				notify(
					isStaleBuild(err) ? "Roswaal was updated" : "The Place Editor did not load",
					isStaleBuild(err) ? STALE_BUILD_MESSAGE : errorMessage(err),
				);
			},
		);
		return () => {
			live = false;
		};
	}, [wantsViewer, viewer]);
	// biome-ignore lint/correctness/useExhaustiveDependencies: a new project is a new view.
	const viewport = useMemo(
		() =>
			viewer && placeEditor.on
				? new viewer.ViewportController((indices) =>
						setPlaceReveal((prev) => ({
							index: indices.at(-1) ?? -1,
							seq: (prev?.seq ?? 0) + 1,
							open: false,
							selection: indices,
						})),
					)
				: null,
		[viewer, placeEditor.on, project?.root],
	);
	const onPlaceSelect = useCallback(
		(indices: readonly number[]) => viewport?.select(indices),
		[viewport],
	);
	// Settings' say in how the place is drawn.
	useEffect(
		() =>
			viewport?.setOptions({
				renderer: sceneView.renderer,
				outlineWidth: OUTLINE_WIDTHS[sceneView.outlineWidth],
				hideBehind: !sceneView.outlineThrough,
				glassHides: sceneView.glassHides,
				postEffects: sceneView.postEffects,
				editable: prefs.modifyDataModel,
				frameRate:
					sceneView.frameRate === "vsync" || sceneView.frameRate === "unlimited"
						? sceneView.frameRate
						: Number(sceneView.frameRate),
				altClickSteps: sceneView.altClickSteps,
			}),
		[
			viewport,
			sceneView.renderer,
			sceneView.outlineWidth,
			sceneView.outlineThrough,
			sceneView.glassHides,
			sceneView.postEffects,
			prefs.modifyDataModel,
			sceneView.frameRate,
			sceneView.altClickSteps,
		],
	);
	// The folder from a previous session, when one is waiting on a click.
	const rememberedFolders = useRememberedFolders();
	// What this host can do, for the project actions in the panel's footer.
	// Hidden rather than disabled: a button that needs a different host is a
	// button with no action behind it to explain.
	const hostCanBrowse = useHostCan("browse");
	const hostCanReset = useHostCan("reset");
	const hostCanGithub = useHostCan("githubDownload");
	const hostCanOpenFolder = useCanOpenDirectory();
	const hostCanImportZip = useCanImportZip();
	const zipInput = useRef<HTMLInputElement>(null);
	const hostCanImportPlace = useCanImportPlace();
	const placeInput = useRef<HTMLInputElement>(null);
	// Add Place's own: a place for the open project, not a project from one.
	const addPlaceInput = useRef<HTMLInputElement>(null);
	/**
	 * The introduction panel. No anchor: it is centred rather than dropped
	 * under the mark, because it is the same panel in all three windows and
	 * two of them have nothing to anchor it to.
	 */
	const [introOpen, setIntroOpen] = useState(OPENED_FOR_PICKER);
	// A file dropped on the canvas, once we know where it lives in the DataModel
	// and therefore what can usefully be made from it.
	const [dropMenu, setDropMenu] = useState<{
		screen: { x: number; y: number };
		world: { x: number; y: number };
		name: string;
		location: InstanceLocation;
	} | null>(null);

	const { dialog, dialogOpen, ask, notify } = useDialogs();

	/** The version of the place a change last made, for the browser and the view to read. */
	const [placeWritten, setPlaceWritten] = useState<string | null>(null);
	/** Place files a property change has been agreed to this session. */
	const placeEditsAgreed = useRef(new Set<string>());
	/** Whether the place has edits not saved, and whether its file changed under them. */
	const placeSave = usePlaceSave();
	const [placeSaving, setPlaceSaving] = useState(false);

	/** The place's edits let go: the file's version again, with nothing to undo. */
	const revertPlace = useCallback(async () => {
		const answer = await api.placeRevert();
		setPlaceHistory(api.projectRoot() ?? "", seen(NO_PLACE_HISTORY, answer.stamp));
		setPlaceWritten(answer.stamp);
	}, []);

	/**
	 * Writes the place's edits into its file. When Studio saved the file since
	 * they began, asks which to keep. Resolves to whether nothing is left
	 * unsaved: saved, or let go for the file's version.
	 */
	const savePlace = useCallback(async (): Promise<boolean> => {
		const file = project?.place;
		if (!file || !placeSaveState().unsaved) return true;
		const saved = (backup?: string) =>
			showToast({
				title: `Saved **${file.split("/").pop()}**`,
				detail: backup ? `Backup: ${backup}` : undefined,
				icon: "save",
				tone: "ok",
			});
		setPlaceSaving(true);
		try {
			saved((await api.placeSave()).backup);
			return true;
		} catch (err) {
			if ((err as { code?: string }).code !== "place-changed-on-disk") {
				notify("The place was not saved", errorMessage(err));
				return false;
			}
			const choice = await ask({
				kind: "choice",
				title: "The place changed on disk",
				message: "It was saved outside Roswaal since your edits began.",
				items: [file],
				choices: [
					{ value: "disk", label: "Use the file" },
					{ value: "mine", label: "Save mine over it", primary: true },
				],
			});
			try {
				if (choice === "mine") saved((await api.placeSave(true)).backup);
				else if (choice === "disk") await revertPlace();
				else return false;
				return true;
			} catch (again) {
				notify("The place was not saved", errorMessage(again));
				return false;
			}
		} finally {
			setPlaceSaving(false);
		}
	}, [project?.place, ask, notify, revertPlace]);

	/**
	 * Before the place's edits would be left behind -- its tab closed, another
	 * place or project opened -- asks whether to save them. Resolves to
	 * whether to go on.
	 */
	const settlePlace = useCallback(async (): Promise<boolean> => {
		const file = project?.place;
		if (!file || !placeSaveState().unsaved) return true;
		const choice = await ask({
			kind: "choice",
			title: `Save changes to ${file.split("/").pop()}?`,
			message: "Your changes to the place are not saved.",
			choices: [
				{ value: "discard", label: "Don't Save" },
				{ value: "save", label: "Save", primary: true },
			],
		});
		if (choice === "save") return savePlace();
		if (choice !== "discard") return false;
		try {
			await revertPlace();
			return true;
		} catch (err) {
			notify("The changes were not let go", errorMessage(err));
			return false;
		}
	}, [project?.place, ask, notify, savePlace, revertPlace]);

	// The file changed on disk under edits not saved: which is kept is asked, once.
	const askedDiskChange = useRef(false);
	useEffect(() => {
		if (!placeSave.diskChanged) {
			askedDiskChange.current = false;
			return;
		}
		const file = project?.place;
		if (askedDiskChange.current || !file) return;
		askedDiskChange.current = true;
		void (async () => {
			const choice = await ask({
				kind: "choice",
				title: "The place changed on disk",
				message: "It was saved outside Roswaal while you had changes that are not saved.",
				items: [file],
				choices: [
					{ value: "disk", label: "Use the file" },
					{ value: "mine", label: "Keep my changes", primary: true },
				],
			});
			try {
				if (choice === "disk") await revertPlace();
				else if (choice === "mine") await api.placeKeep();
			} catch (err) {
				notify("The place could not be read", errorMessage(err));
			}
		})();
	}, [placeSave.diskChanged, project?.place, ask, notify, revertPlace]);

	/**
	 * Asks before the first change to a place this session: changes are kept
	 * until Save, which writes them into the file Studio may have open.
	 */
	const confirmPlaceEdit = useCallback(
		async (target: { studio?: boolean }) => {
			const file = project?.place;
			if (!file) return false;
			if (placeEditsAgreed.current.has(file)) return true;
			const yes = await ask({
				kind: "confirm",
				title: `Change ${file}?`,
				message:
					"Changes show at once and reach the file when you save (Ctrl+S). A copy of the " +
					"file as it was goes in .roswaal/backups first.",
				points: [
					target.studio
						? "Studio has this place open. Its next save puts back the values it has, so close it first."
						: "If Studio has this place open, its next save puts back the values it has.",
				],
				confirmLabel: "Change the Place",
			});
			if (yes === true) placeEditsAgreed.current.add(file);
			return yes === true;
		},
		[ask, project?.place],
	);
	const confirmTreeEdit = useCallback(
		(studio: boolean) => confirmPlaceEdit({ studio }),
		[confirmPlaceEdit],
	);
	const onPlaceWritten = useCallback((stamp: string, now?: PlaceInstanceInfo) => {
		// Renamed, it sorts elsewhere: the panel follows it to its new place.
		setPlaceInspect((shown) =>
			shown
				? { ...shown, stamp, ...(now ? { index: now.index, name: now.name, path: now.path } : {}) }
				: shown,
		);
		setPlaceWritten(stamp);
	}, []);

	// A drag in the place editor, written into the place as Properties' changes
	// are: the first asks, and Ctrl+Z takes it back.
	useEffect(() => {
		if (!viewport) return;
		viewport.setMover(async ({ stamp, items, by, label }) => {
			if (!prefs.modifyDataModel || !(await confirmPlaceEdit({}))) return null;
			try {
				const answer = await api.placeChange(stamp, {
					kind: "transform",
					index: items[0],
					items,
					by,
				});
				rememberViewerChange(
					answer.undo ? { kind: "instance", change: answer.undo, label } : null,
					answer.stamp,
				);
				onPlaceWritten(answer.stamp);
				return answer.stamp;
			} catch (err) {
				showToast({ title: "Could not move it", detail: errorMessage(err), tone: "warn" });
				return null;
			}
		});
		return () => viewport.setMover(null);
	}, [viewport, prefs.modifyDataModel, confirmPlaceEdit, onPlaceWritten]);

	/**
	 * Properties pinned to one instance each, in windows of their own, while the
	 * docked panel follows the pick. Each finds what it shows again by its path
	 * whenever the place is written, from whichever panel.
	 */
	const [pins, setPins] = useState<
		{ id: number; target: PlaceTarget; frame: PinnedFrame; docked?: boolean }[]
	>([]);
	/** A pin into the Properties panel, or out of it into its window again. */
	const dockPin = useCallback(
		(id: number, docked: boolean) =>
			setPins((was) => was.map((p) => (p.id === id ? { ...p, docked } : p))),
		[],
	);
	const pinSeq = useRef(0);
	const pinProperties = useCallback(() => {
		if (!placeInspect) return;
		setPins((was) => {
			const n = was.length % 8;
			return [
				...was,
				{
					id: ++pinSeq.current,
					target: placeInspect,
					frame: {
						x: Math.max(16, innerWidth - 720 - n * 28),
						y: 96 + n * 28,
						w: 320,
						h: Math.min(480, innerHeight - 140),
					},
				},
			];
		});
	}, [placeInspect]);
	useEffect(() => setPins([]), [project?.root]);
	// biome-ignore lint/correctness/useExhaustiveDependencies: the place's version is what moves them.
	useEffect(() => {
		if (pins.length === 0) return;
		let live = true;
		api.place().then(
			(answer) => {
				if (!live) return;
				// The docked panel too: a rename in a window can sort what it shows elsewhere.
				setPlaceInspect((shown) =>
					shown ? (targetAtPath(answer, shown.path, shown.className) ?? shown) : shown,
				);
				setPins((was) =>
					was.flatMap((pin) => {
						const now = targetAtPath(answer, pin.target.path, pin.target.className);
						// Gone from the place, deleted or moved out from under it: its window goes too.
						return now ? [{ ...pin, target: now }] : [];
					}),
				);
			},
			() => {},
		);
		return () => {
			live = false;
		};
	}, [placeWritten, project?.tree]);
	/**
	 * The Properties panel's contents with the docked pins under them, each
	 * folding on its own; the panel alone, as before, while none is docked.
	 */
	const withDockedPins = (shown: ReactNode): ReactNode => {
		const docked = project?.place ? pins.filter((pin) => pin.docked) : [];
		if (docked.length === 0) return shown;
		return (
			<div className="properties-stack">
				{shown}
				{docked.map((pin) => (
					<DockedPin key={pin.id} onFloat={() => dockPin(pin.id, false)}>
						<PlaceProperties
							target={pin.target}
							pinned
							onPick={onPlacePick}
							onOpenFile={onPlaceOpenFile}
							graphFor={placeGraphFor}
							onClose={() => setPins((was) => was.filter((p) => p.id !== pin.id))}
							editable={prefs.modifyDataModel}
							confirmEdit={confirmPlaceEdit}
							onWritten={(stamp, now) => pinWritten(pin.id, stamp, now)}
							ask={ask}
						/>
					</DockedPin>
				))}
			</div>
		);
	};

	/** A change written from a pinned window: that window follows its instance, renamed or not. */
	const pinWritten = useCallback((id: number, stamp: string, now?: PlaceInstanceInfo) => {
		setPins((was) =>
			was.map((pin) =>
				pin.id === id
					? {
							...pin,
							target: {
								...pin.target,
								stamp,
								...(now ? { index: now.index, name: now.name, path: now.path } : {}),
							},
						}
					: pin,
			),
		);
		setPlaceInspect((shown) => (shown ? { ...shown, stamp } : shown));
		setPlaceWritten(stamp);
	}, []);

	/**
	 * The notice for files StyLua left as emitted. Written, so it is a warning
	 * and not a failure; what StyLua said is a click away.
	 */
	const warnUnformatted = useCallback(
		(outcomes: CompileOutcome[]) => {
			const groups = unformattedGroups(outcomes);
			if (groups.length === 0) return;
			showToast({
				title:
					groups.length === 1
						? `StyLua did not format ${unformattedWhat(groups[0])}`
						: "StyLua did not format some files",
				detail: "Written as emitted · click for details",
				tone: "warn",
				onClick: () => notify("Not formatted", groups.map(unformattedMessage).join("\n\n")),
			});
		},
		[notify],
	);
	/** What StyLua last said about a file Dynamic mode wrote, so it is said once. */
	const hotUnformatted = useRef<string | null>(null);
	/**
	 * The last compile Dynamic mode could not do, so it is said once rather than
	 * on every save until it is fixed. These used to arrive and go unshown: a
	 * graph whose output a link led out of the project was refused in silence.
	 */
	const hotFailure = useRef<string | null>(null);

	/**
	 * Autosave's queue: one pending write per file, graphs and node maps alike.
	 * See `saveQueue.ts`.
	 *
	 * One for the life of the page, reading the pause and the failure handler
	 * through refs, so that changing either does not build a new queue and
	 * drop what the old one was holding.
	 */
	const autosaveMs = useRef(prefs.autosaveMs);
	autosaveMs.current = prefs.autosaveMs;
	const writeFailed = useRef<(error: Error) => void>(() => undefined);
	/** Whether the host compiles a graph when it sees it written: the daemon, in Dynamic mode. */
	const hostCompilesOnSave = useRef(false);
	const saves = useMemo(
		() =>
			new SaveQueue(
				() => autosaveMs.current,
				(error) => writeFailed.current(error),
			),
		[],
	);
	const [busy, setBusy] = useState<string | null>(null);
	// Deliberately in-memory rather than the system clipboard: a graph fragment
	// is not text, and round-tripping it through one would lose pin identity.
	const clipboard = useRef<Clipping | null>(null);
	/** Whether there is anything to paste, for the touch bar's Paste button. */
	const [hasClip, setHasClip] = useState(false);
	/**
	 * Where the pointer is over the canvas, in world coordinates.
	 *
	 * A ref rather than state: it changes on every mouse move and nothing
	 * renders from it — only `paste` reads it, once, when a key is pressed.
	 */
	const pointerAt = useRef<{ x: number; y: number } | null>(null);

	const registry = useMemo(() => createRegistry(customNodes), [customNodes]);

	// -- the Code panel ------------------------------------------------------

	// The open graph's tabs, less any whose node has gone -- kept, so an undo
	// that brings the node back brings its tab back too.
	const codeHere = editor.path ? codeTabs[editor.path] : undefined;
	const shownCodeTabs = useMemo(
		() =>
			(codeHere?.tabs ?? []).filter((tab) => codeValue(editor.script, registry, tab) !== undefined),
		[codeHere, editor.script, registry],
	);
	const codeShown = shownCodeTabs.length > 0;
	// The graph each edit is for, read when it lands: an edit typed into one
	// graph's tab must never be written into another that has since opened.
	const openPath = useRef(editor.path);
	openPath.current = editor.path;

	/** A field into the Code panel: its tab added or brought forward, the panel shown. */
	const openCode = useCallback(
		(request: CodeOpenRequest) => {
			const path = openPath.current;
			if (!path) return;
			const key = request.doc
				? `${request.nodeId}:doc`
				: codeTabKey(request.nodeId, request.pin, request.field);
			setCodeTabs((all) => {
				const here = all[path] ?? { tabs: [], active: null };
				const tab: CodeTab = {
					key,
					nodeId: request.nodeId,
					...(request.pin ? { pin: request.pin } : {}),
					...(request.field ? { field: request.field } : {}),
					...(request.kind ? { kind: request.kind } : {}),
					...(request.doc ? { doc: true as const } : {}),
				};
				const tabs = here.tabs.some((t) => t.key === key) ? here.tabs : [...here.tabs, tab];
				return { ...all, [path]: { tabs, active: key } };
			});
			onLayout((l) => (l.panels.code.open ? showTab(l, "code") : reopenPanel(l, "code")));
		},
		[onLayout],
	);
	// The Inspector asks for a field this way; see `codeEditRequests.ts`.
	useEffect(() => onCodeEditRequest(openCode), [openCode]);

	const closeCode = (key: string) => {
		const path = openPath.current;
		if (!path) return;
		setCodeTabs((all) => {
			const here = all[path];
			if (!here) return all;
			const index = here.tabs.findIndex((t) => t.key === key);
			const tabs = here.tabs.filter((t) => t.key !== key);
			const active =
				here.active === key ? ((tabs[index] ?? tabs[index - 1])?.key ?? null) : here.active;
			return { ...all, [path]: { tabs, active } };
		});
	};
	// With nothing left open, full view has nothing to show.
	useEffect(() => {
		if (!codeShown) setCodeFull(false);
	}, [codeShown]);
	// The place's outline, for the class at an Instance node's path: none for
	// another project's place, then this one's, read once in the background.
	useEffect(() => {
		rememberOutline(null);
		if (project?.place) readOutline();
	}, [project?.root, project?.place]);
	// The DataModel as the project knows it, for Instance nodes: read again,
	// a moment after the tree settles, whenever the tree changes.
	const robloxProject = project?.config.target === "roblox";
	useEffect(() => {
		if (!robloxProject || !project?.tree) return;
		const later = setTimeout(readInstances, 400);
		return () => clearTimeout(later);
	}, [robloxProject, project?.tree]);
	// Ctrl+Shift+Enter: full view in and out, wherever the focus is.
	const showing = useShowing();
	useEffect(() => {
		if (!codeShown) return;
		const onKey = (e: KeyboardEvent) => {
			if (!showing()) return;
			if (e.key === "Enter" && e.shiftKey && (e.ctrlKey || e.metaKey)) {
				e.preventDefault();
				setCodeFull((full) => !full);
			}
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [codeShown, showing]);

	/** How the node picker draws: the same settings the docs pictures follow. */
	const nodePreview = useMemo(() => previewFor(prefs), [prefs]);
	/**
	 * The documentation, for the editor's own Ctrl+K.
	 *
	 * Built here rather than in the docs window, which is a separate page: this
	 * is the index of what there is to jump *to*, and building it costs one walk
	 * of the site the first time somebody asks.
	 */
	const docsIndex = useMemo(
		() => buildSearchIndex(buildSite(registry, new Set(BUILTIN_NODES.map((d) => d.id)))),
		[registry],
	);

	// The store needs it for the rules that resolve a node's pins -- see
	// `Store.apply`. Set here rather than passed to every edit, because every
	// edit goes through the store and none of them should have to remember.
	useEffect(() => {
		store.setRegistry(registry);
	}, [registry]);

	/**
	 * The in-browser compile of the open graph.
	 *
	 * Was `.diagnostics` alone; the whole result is kept now because the
	 * selection preview needs the code and the source map, and they come from
	 * the same call that was already running on every edit. Nothing extra is
	 * compiled to support it.
	 */
	// Indented the way the project says, so the Source view and the compiled
	// file on disk are the same text rather than nearly the same text.
	const indent = project ? indentUnit(project.config) : undefined;
	const withComments = project?.config.comments ?? true;
	const castsByHierarchy = project?.config.castsByHierarchy === true;
	const conditionalBindings = project?.config.conditionalBindings === true;
	// Deferred, because every pointer move of a drag is an edit: the canvas
	// renders each frame at once, and the compile catches up when React has a
	// moment, skipping the scripts it no longer needs.
	const compileSource = useDeferredValue(editor.script);
	const compiled = useMemo(
		() =>
			compileSource
				? compile(compileSource, registry, {
						indent,
						comments: withComments,
						castsByHierarchy,
						conditionalBindings,
					})
				: null,
		[compileSource, registry, indent, withComments, castsByHierarchy, conditionalBindings],
	);
	const diagnostics: Diagnostic[] = compiled?.diagnostics ?? [];

	/** What `P` previews, and the function's name when that is a whole function. */
	const previewScope = useMemo(() => {
		if (!editor.script) return { selection: editor.selection, functionName: undefined };
		const selection = previewSelection(editor.script, editor.graph, editor.selection);
		const fn =
			selection === editor.selection
				? undefined
				: editor.script.nodes.find((n) => n.id === editor.graph);
		const functionName = fn ? functionNameOf(fn) : undefined;
		return { selection, functionName };
	}, [editor.script, editor.graph, editor.selection]);

	// -- project -----------------------------------------------------------

	/**
	 * Opens a project, and says whether it opened.
	 *
	 * The answer matters to the introduction panel, which lists projects from
	 * a previous session: a root that has since been deleted, renamed or -- in
	 * the browser build -- thrown away with the volume is still on that list,
	 * and the panel needs to know the open failed so it can offer to take it
	 * off rather than closing over a dialog that says only what went wrong.
	 */
	/**
	 * Closes what is open, as its project is not any more, and forgets what
	 * waited to be written. Answers with the graphs and maps not saved yet.
	 */
	const closeDocuments = useCallback((): string[] => {
		const late = [...store.unsaved(), ...store.unsavedMaps()].map(({ path }) => path);
		saves.drop("");
		store.closeAll();
		return late;
	}, [saves]);

	const loadProject = useCallback(
		async (
			root: string,
			init: boolean | NewProjectChoice = false,
			quiet = false,
		): Promise<boolean> => {
			setBusy(typeof init === "object" ? "Making the project…" : "Opening project…");
			try {
				const info =
					typeof init === "object"
						? await api.newProject(root, init)
						: init
							? await api.initProject(root)
							: await api.openProject(root);
				// What is still open is of the project before this one, and would be
				// written into this one.
				const late = closeDocuments();
				if (late.length > 0) notify("A change was not saved", tooLate(late));
				api.setProjectRoot(info.root);
				setProject(info);
				/**
				 * Only where a root means something next time.
				 *
				 * The browser build's roots are *mount points* on its own volume —
				 * `/lune_test` for a folder whose real name is all the page is ever
				 * told. Between sessions that path means nothing: the folder is
				 * reached through the handle the browser kept, and the mount point
				 * is made again from its name. Remembering it produced a card that
				 * looked openable and was not.
				 */
				if (!IS_STATIC_HOST) remember(info.root);
				setCustomNodes((await api.customNodes()).custom);
				refreshTypes();
				refreshAliases();
				return true;
			} catch (err) {
				// `quiet` is the introduction panel, which stays open and says so on
				// the card itself, with the cross to take it off the list beside it.
				// A dialog as well would be the same news twice, over the top of the
				// one place the reader can act on it.
				if (!quiet) notify("Something went wrong", errorMessage(err));
				return false;
			} finally {
				setBusy(null);
			}
		},
		[notify, closeDocuments],
	);

	/**
	 * Leaves the project that is open and opens another.
	 *
	 * The daemon has always been able to do this — `POST /api/project/open`, and
	 * a 409 guard so a tab left on the old project cannot write into the new one.
	 * What was missing was any way to ask, once the first-run shell was behind
	 * you, and the workaround was to restart the daemon.
	 *
	 * **Unsaved work is written first, and a failure cancels the switch.**
	 * Autosave is debounced and follows the document you are looking at, so an
	 * edit from the last few hundred milliseconds — or one in a tab you moved
	 * away from inside that window — may not be on disk yet. Closing every
	 * document, which is what changing project does, would take it with it.
	 */
	const switchProject = useCallback(
		async (root: string, quiet = false, init = false): Promise<boolean> => {
			if (!(await settlePlace())) return false;
			try {
				await saves.flushAll();
				// Still dirty means an earlier write failed and nothing is
				// queued for it any more: one more try before closing it.
				for (const { path, script } of store.unsaved()) {
					await api.writeScript(path, script);
				}
				for (const map of store.unsavedMaps()) await api.writeMap(map.path, map.map);
			} catch (err) {
				notify(
					"Staying where we are",
					`Something still had unsaved changes and they could not be written: ${errorMessage(
						err,
					)}. Nothing was closed and the project has not changed.`,
				);
				return false;
			}

			store.closeAll();
			return loadProject(root, init, quiet);
		},
		[loadProject, notify, saves, settlePlace],
	);

	/** Import Rojo project, which the project actions further down provide. */
	const offerRojo = useRef<(offered?: "zip" | "folder") => Promise<void>>(async () => undefined);

	/**
	 * The folder dialog, then whatever comes back.
	 *
	 * A directory that is not a project yet is offered rather than refused, on
	 * the same terms the first-run shell offers it: initialising writes a
	 * `roswaal.json` and nothing else. Asked rather than assumed, because
	 * choosing a folder and creating a project in it are two decisions and only
	 * one of them was made by picking it.
	 */
	const browseForProject = useCallback(async () => {
		let chosen: string | null;
		let opened: boolean;
		try {
			chosen = (await chooseFolder()).path;
		} catch (err) {
			// No dialog on this machine — a daemon over SSH, a container. Typing
			// the path is the fallback the shell has always had.
			const typed = await ask({
				kind: "prompt",
				title: "Open a project",
				label: `This machine has no folder dialog (${errorMessage(err)})`,
				icon: "folderOpen",
				placeholder: "C:" + SEP + "path" + SEP + "to" + SEP + "project",
			});
			chosen = typeof typed === "string" && typed.trim() !== "" ? typed.trim() : null;
		}
		if (!chosen) return;

		const look = await api.inspectProject(chosen).catch(() => null);
		if (!look || !look.exists || !look.directory) {
			notify("Nothing to open", `There is no directory at ${chosen}.`);
			return;
		}
		if (!look.initialised) {
			const yes = await ask({
				kind: "confirm",
				title: "Not a Roswaal project yet",
				message:
					`${chosen} has no roswaal.json. Initialising writes one and nothing else — ` +
					"no files are moved and nothing existing is changed.",
				confirmLabel: "Initialise",
			});
			if (yes !== true) return;
			opened = await switchProject(chosen, false, true);
		} else {
			opened = await switchProject(chosen);
		}
		// As Open folder does: a Rojo project no map writes yet is offered.
		if (opened) await offerRojo.current("folder");
	}, [ask, loadProject, notify, switchProject]);

	/**
	 * Whether the editor has found its first state: the project it reopens and
	 * the session it puts back, or that there is none and the picker is right.
	 *
	 * Until then it draws an empty canvas with the mark and the mode strip,
	 * not the picker. A mode switch crossfades into whatever the first frame
	 * is, and a picker there was a state the editor was never in.
	 */
	const [ready, setReady] = useState(false);
	const [arriving, setArriving] = useState(false);
	const arrive = useCallback(() => {
		setReady((was) => {
			if (!was) setArriving(true);
			return true;
		});
	}, []);
	// A switch to the editor waits for this before the editor fades in.
	useEffect(() => {
		if (ready) setPageReady("editor");
	}, [ready]);
	useEffect(() => {
		if (!arriving) return;
		const done = window.setTimeout(() => setArriving(false), 400);
		return () => window.clearTimeout(done);
	}, [arriving]);
	// However the start went, never longer than this behind an empty canvas.
	useEffect(() => {
		const late = window.setTimeout(arrive, 5000);
		return () => window.clearTimeout(late);
	}, [arrive]);

	useEffect(() => {
		// The daemon wins over the remembered path: if it was started with
		// `roswaal serve` in a directory, that is the project the developer meant.
		void (async () => {
			// Taken off the address once read, or every reload would open the
			// projects panel again. See `OPENED_FOR_PICKER`.
			if (OPENED_FOR_PICKER) {
				history.replaceState(null, "", window.location.pathname + window.location.search);
			}
			try {
				const existing = await api.currentProject();
				if (existing.open) {
					api.setProjectRoot(existing.root);
					setProject(existing);
					// Guarded for the reason `loadProject` is: the browser build's
					// roots are mount points on its own volume, and the playground
					// always has one open — so every load was putting `/demo` on
					// the recent list, which is not a project anybody chose.
					if (!IS_STATIC_HOST) remember(existing.root);
					setCustomNodes((await api.customNodes()).custom);
					refreshTypes();
					refreshAliases();
					return;
				}
			} catch {
				// No daemon yet, or an older one. Fall through to the last project.
			}
			// Only this branch is a preference. A project the daemon already has
			// open is the one `roswaal serve` was pointed at, and starting at the
			// picker instead would be ignoring an instruction rather than
			// honouring a setting.
			// No project to wait for: the picker is the editor's real first state.
			if (!readPreferences().reopenLastProject) {
				arrive();
				return;
			}
			const last = lastProject();
			if (!last || !(await loadProject(last))) arrive();
		})();
	}, [loadProject, arrive]);

	/**
	 * Where the editor was, for the next load of this tab.
	 *
	 * Node Design never unloads the editor, but the hosted docs are pages of
	 * their own and a reload is a reload: on the way out the open graphs, the
	 * one in front, their cameras and the Code panel's tabs are written down,
	 * and the same project opening again in this tab puts them back. See
	 * `editorSession.ts`.
	 */
	const leaving = useRef({ root: null as string | null, code: codeTabs });
	useEffect(() => {
		leaving.current = { root: project?.root ?? null, code: codeTabs };
	}, [project?.root, codeTabs]);
	useEffect(() => {
		const keep = () => {
			const { root, code } = leaving.current;
			if (!root) return;
			keepSession({ root, tabs: store.sessionTabs(), active: store.activeTabKey(), code });
		};
		window.addEventListener("pagehide", keep);
		return () => window.removeEventListener("pagehide", keep);
	}, []);
	const resumed = useRef(false);
	useEffect(() => {
		if (!project || resumed.current) return;
		resumed.current = true;
		const session = takeSession(project.root);
		if (!session || store.sessionTabs().length > 0) {
			arrive();
			return;
		}
		void (async () => {
			for (const path of new Set(session.tabs.map((t) => t.path))) {
				try {
					const { script } = await api.readScript(path);
					store.open(path, script);
				} catch {
					// Moved or deleted since: the rest still come back.
				}
			}
			for (const t of session.tabs) if (t.graph !== null) store.openFunction(t.path, t.graph);
			store.restoreViews(
				new Map(session.tabs.map((t) => [tabKey(t.path, t.graph), t.view])),
				session.active,
			);
			setCodeTabs((open) => ({ ...session.code, ...open }));
			arrive();
		})();
	}, [project, arrive]);

	// The projects panel in Node Design and the docs opens a project through
	// here while the editor is kept behind them. See `setEditorOpener`.
	useEffect(() => {
		setEditorOpener((root) => switchProject(root, true));
		return () => setEditorOpener(null);
	}, [switchProject]);

	/**
	 * Back from Node Design or the docs, which share this tab.
	 *
	 * The editor stayed as it was the whole time -- see `pageHost.tsx` -- but
	 * Node Design may have saved a node into one of the project's packs, and
	 * the palette should have it now rather than after a reload.
	 */
	useOnShown(() => {
		if (!project) return;
		void api.customNodes().then(
			({ custom }) => setCustomNodes(custom),
			() => {
				// The packs the editor had are still right enough to go on with.
			},
		);
	});

	/**
	 * The daemon's event stream.
	 *
	 * Open whenever a project is, rather than only on Dynamic, because it now
	 * carries three kinds of news. Dynamic-compile events say one happened that
	 * this tab did not ask for — a branch switch, a pull, another editor — and
	 * only ever arrive when the watcher is running. The `project` event says the
	 * daemon has been pointed somewhere else, and a tab that does not hear that
	 * goes on editing a document belonging to a project it is no longer serving.
	 * And `compile` events narrate a project compile while it runs, because the
	 * POST that asked for it does not answer until the whole walk is done.
	 */
	useEffect(() => {
		if (!project) return;
		const open = project.root;
		const stream = openEventStream();

		// Only the daemon's stream says it is ready, and the daemon watches the
		// graphs: in Dynamic mode it compiles each saved file itself.
		stream.addEventListener("ready", () => {
			hostCompilesOnSave.current = true;
		});

		stream.addEventListener("hot", (event) => {
			const detail = JSON.parse((event as MessageEvent).data) as {
				type: string;
				path: string;
				outcome?: CompileOutcome;
				message?: string;
			};
			// A save that changed nothing the file says, such as a node moved:
			// nothing was written, so there is nothing to show or reload. The
			// graph's own file did change, which `followDisk` still hears.
			if (detail.outcome?.unchanged) {
				void followDiskRef.current(detail.type, detail.path);
				return;
			}
			if (detail.type === "error") {
				const said = `${detail.path}: ${detail.message ?? "it could not be compiled."}`;
				if (said !== hotFailure.current) notify("Dynamic mode could not compile", said);
				hotFailure.current = said;
			}
			if (detail.type === "compiled") hotFailure.current = null;
			if (detail.outcome) {
				setOutcomes([detail.outcome]);
				noteOutcomes([detail.outcome], false);
				// When StyLua starts refusing, or says something new; every save
				// would be every few seconds.
				const said = detail.outcome.written ? (detail.outcome.unformatted ?? null) : null;
				if (said && said !== hotUnformatted.current) warnUnformatted([detail.outcome]);
				if (detail.outcome.written) hotUnformatted.current = said;
			}
			void api.tree().then(({ tree, place }) => setProject((p) => (p ? { ...p, tree, place } : p)));
			refreshTypes();
			refreshAliases();
			void followDiskRef.current(detail.type, detail.path);
		});

		/**
		 * The walk of a project compile, file by file, while it is running.
		 *
		 * A fresh walk announces itself by starting at 1, which is what resets
		 * the list — rather than the compile button clearing it, because the
		 * compile may have been started in another tab or by the watcher, and
		 * this tab wants to show that one too.
		 */
		stream.addEventListener("compile", (event) => {
			const step = JSON.parse((event as MessageEvent).data) as CompileStep;
			setProgress((steps) => {
				if (step.index === 1 && step.state === "working") return [step];
				const next = steps.slice();
				const at = next.findIndex((s) => s.index === step.index);
				if (at === -1) next.push(step);
				else next[at] = step;
				return next;
			});
		});

		// The extensions' own events: Sign in with Roblox started, finished or
		// ended, for one, which says who and never a token.
		for (const extension of EXTENSIONS) {
			for (const [name, handle] of Object.entries(extension.events ?? {})) {
				stream.addEventListener(name, (event) => {
					handle(JSON.parse((event as MessageEvent).data));
				});
			}
		}

		// Following it opens it here too, which the daemon tells everybody as well.
		let followed: string | null = null;
		stream.addEventListener("project", (event) => {
			const { root } = JSON.parse((event as MessageEvent).data) as { root: string | null };
			// The tab that asked for the switch has already followed it.
			if (!root || root === open || root === followed) return;
			followed = root;
			const late = closeDocuments();
			notify(
				"Following the daemon to another project",
				`The daemon is now serving ${root}. Anything open here belonged to ${open}, ` +
					"so it has been closed rather than saved into the new one." +
					(late.length > 0 ? ` ${tooLate(late)}` : ""),
			);
			void loadProject(root);
		});

		return () => stream.close();
	}, [project?.root, notify, loadProject, closeDocuments, warnUnformatted, noteOutcomes]);

	const refreshTree = useCallback(async () => {
		const { tree, place } = await api.tree();
		setProject((p) => (p ? { ...p, tree, place } : p));
		for (const side of store.sideDocuments()) {
			if (side.kind !== "map" || side.doc.dirty) continue;
			const fresh = await api.readMap(side.doc.path).catch(() => null);
			if (!fresh || JSON.stringify(fresh.map) === JSON.stringify(side.doc.map)) continue;
			store.updateSide(`map:${side.doc.path}`, (was) =>
				was.kind === "map" && !was.doc.dirty
					? { kind: "map", doc: { ...was.doc, map: fresh.map } }
					: was,
			);
		}
		// Asked here rather than only after a compile. Renaming, moving and
		// deleting all change what is stale, and none of them compiles anything —
		// so the count went on describing whatever the last compile saw.
		await refreshStale();
		refreshTypes();
		refreshAliases();
	}, [refreshStale]);

	// -- documents ---------------------------------------------------------

	/** The directory a file is in, project-relative. */
	const dirOf = (filePath: string) => filePath.split("/").slice(0, -1).join("/");

	/** Modify DataModel Instances, as an import's answer sets it. */
	const setModifyDataModel = useCallback(
		(on: boolean) => updatePrefs({ modifyDataModel: on }),
		[updatePrefs],
	);

	/**
	 * A place file the developer has, as the open project's place, shown in
	 * DataModel. Asked first, as an import is, whether it is to be edited here.
	 */
	const addPlaceFile = useCallback(
		async (picked: File) => {
			const answer = await ask({
				kind: "form",
				title: "Import a place",
				message: `${picked.name} becomes the project's place. With View and Edit, Properties and DataModel can change it, with a backup first; Settings › Workspace changes this later.`,
				fields: [dataModelField(prefs.modifyDataModel)],
				confirmLabel: "Import",
			});
			if (typeof answer !== "string") return;
			setModifyDataModel((JSON.parse(answer) as FormAnswers).dataModel === "edit");
			try {
				const data = toBase64(new Uint8Array(await picked.arrayBuffer()));
				const { file } = await api.addPlaceFile(picked.name, data);
				await refreshTree();
				setProjectView("datamodel");
				setPlaceSeen(true);
				notify("Place added", `${file} is the project's place.`);
			} catch (err) {
				notify("No place was added", errorMessage(err));
			}
		},
		[ask, notify, refreshTree, prefs.modifyDataModel, setModifyDataModel],
	);

	/** Adds Studio's starting place to a project that has none, and shows it in DataModel. */
	const addPlace = useCallback(async () => {
		try {
			const { file } = await api.newPlace();
			await refreshTree();
			if (file.startsWith(".roswaal/places/")) {
				notify("Place added", `${file} waits there. Use it from its row to work in it.`);
				return;
			}
			setProjectView("datamodel");
			setPlaceSeen(true);
			notify(
				"Place added",
				`${file}: a baseplate, a spawn and the usual services, as a new project starts with.`,
			);
		} catch (err) {
			notify("No place was added", errorMessage(err));
		}
	}, [notify, refreshTree]);

	/** A copy of the place in use, waiting in .roswaal/places. */
	const copyPlace = useCallback(async () => {
		try {
			const { file } = await api.copyPlace();
			await refreshTree();
			notify("Place copied", `${file} waits there, as the file was. Use it from its row.`);
		} catch (err) {
			notify("The place was not copied", errorMessage(err));
		}
	}, [notify, refreshTree]);

	/**
	 * What opening a place from the tree needs, as it is now: `openEntry` is
	 * made once, so it reads these rather than the first render's.
	 */
	const placeContext = useRef<{
		place: string | null | undefined;
		setConfig: (patch: Partial<RoswaalConfig>) => Promise<void>;
		settle: () => Promise<boolean>;
	}>({ place: null, setConfig: async () => {}, settle: async () => true });

	const openEntry = useCallback(async (entry: TreeEntry): Promise<void> => {
		// A package listed under wally.toml opens the module a require of it reaches.
		if (entry.kind === "package") {
			if (entry.target)
				return openEntry({
					path: entry.target,
					name: entry.target.split("/").pop()!,
					kind: "luau",
				});
			return;
		}
		if (entry.kind === "wally" || entry.kind === "model") return;
		// The project's place opens in DataModel; another one can become it.
		if (entry.kind === "place") {
			const { place, setConfig: saveConfig, settle } = placeContext.current;
			if (entry.path === place) {
				setProjectView("datamodel");
				setPlaceSeen(true);
				store.openSide({ kind: "place", doc: { path: entry.path } });
				return;
			}
			// Any other place swaps in: the one in use waits in .roswaal/places.
			const yes = await ask({
				kind: "confirm",
				title: `Use ${entry.name}?`,
				message: place
					? `${place} moves to .roswaal/places, and ${entry.name} takes its place. DataModel, Properties, the Place Editor and Export read it from then on.`
					: `${entry.name} becomes the project's place.`,
				confirmLabel: "Use It",
			});
			if (yes !== true || !(await settle())) return;
			// Where you are stays where you are: a graph in front stays in front.
			// The old place's tab, if one is open, shows the new place instead.
			const tabs = store.getTabs();
			const placeTab = place ? tabs.find((t) => t.kind === "place" && t.path === place) : undefined;
			const front = tabs.find((t) => t.active)?.key;
			try {
				const { file } = await api.usePlace(entry.path);
				if (place) store.closePath(place);
				await saveConfig({ place: file });
				await refreshTree();
				if (placeTab) {
					store.openSide({ kind: "place", doc: { path: file } });
					if (!placeTab.active && front) store.activate(front);
				}
			} catch (err) {
				notify("The place was not changed", errorMessage(err));
			}
			return;
		}
		// Each opens in a tab of its own, beside the graphs, and leaves them open.
		if (entry.kind === "luaurc") {
			const { files } = await api.luaurcFiles();
			store.openSide({ kind: "luaurc", doc: { dir: dirOf(entry.path), files } });
			return;
		}
		if (entry.kind === "luau") {
			const { text } = await api.readSource(entry.path);
			store.openSide({
				kind: "luau",
				doc: { path: entry.path, text, generatedFrom: entry.generatedFrom },
			});
			return;
		}
		if (entry.kind === "nodemap") {
			const { map } = await api.readMap(entry.path);
			store.openSide({ kind: "map", doc: { path: entry.path, map, dirty: false } });
			return;
		}
		// Already loaded: go to its tab rather than re-reading, which would throw
		// away its undo history and where it was scrolled to. `showGraph` puts
		// the tab back when only a function's tab is keeping the file open.
		if (store.showGraph(entry.path)) return;
		const { script } = await api.readScript(entry.path);
		store.open(entry.path, script);
	}, []);

	/**
	 * Opens a graph by path rather than by tree entry.
	 *
	 * A generated file knows the graph it came from as a path and nothing more,
	 * and hunting for that entry in the tree to open it the long way round would
	 * be work for its own sake.
	 */
	const openGraphPath = useCallback(
		async (path: string) => {
			try {
				if (store.showGraph(path)) return;
				const { script } = await api.readScript(path);
				store.open(path, script);
			} catch (err) {
				notify("Could not open that graph", errorMessage(err));
			}
		},
		[notify],
	);

	// -- Script analysis -----------------------------------------------------

	// Another project's graphs are not this one's.
	useEffect(() => {
		setChecked(null);
		setEditedSince(new Set());
	}, [project?.root]);

	/** Check: every graph compiled and nothing written, for the Project scope. */
	const runCheck = useCallback(async () => {
		setWalkIsCheck(true);
		setChecking("Checking…");
		try {
			// The graphs as they are on screen, edits not yet saved included.
			await saves.flushAll();
			for (const { path: open, script } of store.unsaved()) await api.writeScript(open, script);
			const { results } = await api.compile({ write: false });
			noteOutcomes(results, true);
		} catch (err) {
			notify("Could not check the project", errorMessage(err));
		} finally {
			setChecking(null);
		}
	}, [noteOutcomes, notify, saves]);

	/** A problem clicked: its graph opened, if it is not the open one, and the node framed. */
	const goToProblem = useCallback(
		async (path: string, nodeId?: string) => {
			if (path !== editor.path) await openGraphPath(path);
			if (!nodeId) return;
			setCodeFull(false);
			// A frame later, so a graph just opened is the one revealed in.
			requestAnimationFrame(() => {
				store.reveal(nodeId);
				requestAnimationFrame(() => frameNode(nodeId, registry));
			});
		},
		[openGraphPath, registry, editor.path],
	);

	/**
	 * A write the daemon refused because it is now serving a different project.
	 *
	 * Nothing was written, which is the point — before the guard existed this
	 * was a silent success into the wrong repository. The document is closed
	 * rather than kept open over a project it no longer belongs to, because the
	 * next keystroke would try to save it again.
	 */
	const onProjectChanged = useCallback(
		async (err: ProjectChangedError) => {
			// Every write still waiting is for the project that has gone.
			saves.drop("");
			store.closeAll();
			notify(
				"The daemon moved to another project",
				`${err.message} Nothing was written to either project.`,
			);
			if (err.root) await loadProject(err.root);
		},
		[notify, loadProject, saves],
	);

	/** Reports a failed write, telling a moved project apart from a real error. */
	const onWriteFailed = useCallback(
		(err: Error) => {
			if (err instanceof ProjectChangedError) void onProjectChanged(err);
			// A notice rather than a window: a save that fails while you work
			// should not stop the work. The full error is a click away.
			else {
				showToast({
					title: "Could not save",
					detail: "Click for details",
					tone: "warn",
					onClick: () => notify("Could not save", err.message),
				});
			}
		},
		[notify, onProjectChanged],
	);

	writeFailed.current = onWriteFailed;

	// -- compiling ---------------------------------------------------------

	// Defined further down, by the project actions; read through refs so the
	// compile can follow a moved folder and ask again with the answer.
	const followMoveRef = useRef<((from: string, to: string) => Promise<void>) | null>(null);
	const runCompileMapRef = useRef<
		((path: string | undefined, force?: boolean, merge?: boolean) => Promise<void>) | null
	>(null);

	const runCompileMap = useCallback(
		async (path: string | undefined, force = false, merge = false): Promise<void> => {
			setBusy("Writing project file…");
			try {
				// A folder may move under the open graphs: what they hold has to
				// be on disk first, or a late autosave writes them back where
				// they were.
				await saves.flushAll();
				for (const { path: open, script } of store.unsaved()) await api.writeScript(open, script);
				const { results } = await api.compileMap({ path, write: true, force, merge });
				setMapOutcomes(results);
				setStatusOpen(true);
				// The tabs and the open file follow a folder that moved.
				for (const move of results.flatMap((r) => r.moved ?? [])) {
					await followMoveRef.current?.(move.graphsFrom, move.graphsTo);
					await followMoveRef.current?.(move.from, move.to);
				}
				await refreshTree();
				const moved = results.flatMap((r) => r.moved ?? []);
				if (moved.length > 0) {
					const kept = moved.reduce((n, m) => n + m.kept.length, 0);
					showToast({
						title:
							moved.length === 1
								? `Moved ${moved[0].name} to ${moved[0].to}`
								: `Moved ${moved.length} folders to their new paths`,
						detail:
							kept > 0
								? `${kept} file${kept === 1 ? "" : "s"} stayed behind: see Script analysis`
								: "With its graphs, recompiled there",
						icon: "folderOpen",
						tone: kept > 0 ? "warn" : "ok",
					});
				}
				// The new folder had files: moving into it is a decision.
				const held = results.flatMap((r) => r.held ?? []);
				if (held.length > 0 && !merge) {
					const ok = await ask({
						kind: "confirm",
						title: "Move into a folder that has files?",
						message:
							"These map entries point at folders that already hold files. Moving puts the old " +
							"folder's files beside them; a file whose name is already there stays where it was.",
						items: held.map((h) => `${h.name}: ${h.from}/ → ${h.to}/`),
						confirmLabel: "Move",
					});
					if (ok === true) {
						await runCompileMapRef.current?.(path, force, true);
						return;
					}
				}
				const one = path && results.length === 1 ? results[0] : undefined;
				if (moved.length > 0) {
					// Said by the toast above.
				} else if (one?.written) {
					const made = one.made?.length ?? 0;
					showToast({
						title: `Wrote ${one.outputPath}`,
						detail: made > 0 ? `Made ${made} folder${made === 1 ? "" : "s"} it syncs` : undefined,
						icon: "build",
						tone: "ok",
					});
				} else if (one?.skipped) {
					showToast({ title: "Not written", detail: one.skipped, tone: "warn" });
				}
			} catch (err) {
				notify("Something went wrong", errorMessage(err));
			} finally {
				setBusy(null);
			}
		},
		[refreshTree, saves, ask],
	);

	runCompileMapRef.current = runCompileMap;

	/** Opens the overwrite question for a file a compile left alone; see `overwriteWith`. */
	const overwriteRef = useRef<((outcome: CompileOutcome) => Promise<void>) | null>(null);
	/**
	 * Compiles one graph, or the project. `asked`: the developer compiled this
	 * graph themselves, so a file it would overwrite is shown and asked about
	 * at once, rather than left for the status panel. A compile on save asks
	 * nothing.
	 */
	const runCompile = useCallback(
		async (path: string | undefined, write: boolean, force = false, asked = false) => {
			setBusy(write ? "Compiling…" : "Checking…");
			setCompiling(true);
			try {
				if (!path) setWalkIsCheck(false);
				// What is on screen, not what was last saved: a compile asked for
				// straight after an edit read the file from before it, and listed the
				// error just fixed until the next one.
				await saves.flushAll();
				for (const { path: open, script } of store.unsaved()) await api.writeScript(open, script);
				const { results } = await api.compile({ path, write, force });
				setOutcomes(results);
				if (write) noteOutcomes(results, !path);
				setStatusOpen(true);
				if (write) await refreshTree();
				// One graph compiled: say what it wrote, where you are looking.
				// A project's compile has its own progress toast.
				const one = path && write && results.length === 1 ? results[0] : undefined;
				if (write && !one) warnUnformatted(results);
				if (one?.written && one.unformatted) {
					warnUnformatted([one]);
				} else if (one?.written) {
					const name = graphLabel(path ?? "");
					showToast({
						title: `Compiled ${name}`,
						detail: one.outputPath,
						icon: "build",
						tone: "ok",
					});
				} else if (one?.skipped) {
					const failed = one.diagnostics.some((d) => d.severity === "error");
					if (asked && !failed) void overwriteRef.current?.(one);
					else showToast({ title: "Not written", detail: one.skipped, tone: "warn" });
				}
			} catch (err) {
				notify("Something went wrong", errorMessage(err));
			} finally {
				setBusy(null);
				setCompiling(false);
			}
		},
		[refreshTree, warnUnformatted, noteOutcomes, saves],
	);

	/**
	 * Overwriting a file Roswaal did not write, after showing what changes.
	 *
	 * The file is somebody's own work until this point, and an imported graph
	 * is the usual way here, so what the graph would write is put beside what
	 * is there first. A file that cannot be read has nothing to show, and is
	 * still asked about.
	 */
	const overwriteWith = useCallback(
		async (outcome: CompileOutcome) => {
			let current: string | undefined;
			try {
				current = (await api.readSource(outcome.outputPath)).text;
			} catch {
				current = undefined;
			}
			const diff = current === undefined ? [] : diffLines(current, outcome.code);
			const changed = diff.filter((d) => d.kind !== "same").length;
			const ok = await ask({
				kind: "confirm",
				title: `Overwrite ${outcome.outputPath}?`,
				message:
					current === undefined
						? "Roswaal did not write this file. Compiling replaces it with the graph's output."
						: changed === 0
							? "Roswaal did not write this file, but the graph writes the same lines. Overwriting takes it over."
							: `Roswaal did not write this file. ${changed} line${changed === 1 ? "" : "s"} change:`,
				diff: shownLines(diff),
				confirmLabel: "Overwrite",
				danger: true,
			});
			if (ok === true) await runCompile(outcome.scriptPath, true, true);
		},
		[ask, runCompile],
	);
	overwriteRef.current = overwriteWith;

	/**
	 * Writes `roswaal.json` and takes the daemon's answer as the truth.
	 *
	 * A rejection used to be an unhandled promise, which was survivable while
	 * the only caller was a two-position toggle that could not really fail. The
	 * settings panel writes paths, and a path the daemon refuses has to say so —
	 * otherwise the field goes on showing the value that was not saved.
	 */
	const setConfig = useCallback(
		async (patch: Partial<RoswaalConfig>) => {
			if (!project) return;
			const config = { ...project.config, ...patch };
			try {
				const saved = await api.saveConfig(config);
				setProject({ ...project, config: saved.config });
				// Only the settings that decide what is on disk, and where. A
				// compile-mode toggle changes nothing the tree shows, and it is the
				// one of these that gets pressed repeatedly.
				const rereads = ["sourceDir", "outDir", "nodePaths", "packageSync"];
				if (rereads.some((key) => key in patch)) await refreshTree();
			} catch (err) {
				if (err instanceof ProjectChangedError) void onProjectChanged(err);
				else notify("That setting was not saved", errorMessage(err));
			}
		},
		[project, refreshTree, notify, onProjectChanged],
	);
	placeContext.current = { place: project?.place, setConfig, settle: settlePlace };

	// Ctrl+S, or Cmd, saves the place while it has the keys: see `placeHasKeys`.
	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (!saveKey(e) || !showing() || !project?.place || !placeHasKeys(e.target)) return;
			e.preventDefault();
			if (!dialogOpen.current) void savePlace();
		};
		addEventListener("keydown", onKey);
		return () => removeEventListener("keydown", onKey);
	}, [showing, project?.place, dialogOpen, savePlace]);

	// Leaving the page with the place's changes not saved: the browser asks.
	useEffect(() => {
		const leaving = (e: BeforeUnloadEvent) => {
			if (!placeSaveState().unsaved) return;
			e.preventDefault();
			e.returnValue = "";
		};
		addEventListener("beforeunload", leaving);
		return () => removeEventListener("beforeunload", leaving);
	}, []);

	/** Tabs closed from their row: the place's asks first when its changes are not saved. */
	const closeTabs = useCallback(
		async (keys: string[], keep?: string) => {
			const place = documents.some((d) => d.kind === "place" && keys.includes(d.key));
			if (place && !(await settlePlace())) return;
			if (keys.length === 1 && keep === undefined) store.closeDocument(keys[0]);
			else store.closeDocuments(keys, keep);
		},
		[documents, settlePlace],
	);
	/** The tabs as the row shows them: the place's dotted while its changes are not saved. */
	const shownDocuments = useMemo(
		() =>
			placeSave.unsaved
				? documents.map((d) => (d.kind === "place" ? { ...d, dirty: true } : d))
				: documents,
		[documents, placeSave.unsaved],
	);

	const { writeGraph, followDiskRef } = useAutosave({
		saves,
		project,
		ask,
		notify,
		onWriteFailed,
		runCompile,
		hostCompilesOnSave,
		onMapCompiled: setMapOutcomes,
		// A map row says what it writes and syncs, read with the tree.
		onMapSettled: () => void refreshTree(),
		onGraphSaved: (path) => setEditedSince((was) => new Set(was).add(path)),
	});

	// Set once useProjectActions has the menu's state; the shortcut is wired before it.
	const openExport = useRef<() => void>(() => {});
	const { locked, presets, promotePin, realign, refactor, spawn, spawnComment, splitOrRecombine } =
		useGraphCommands({
			editor,
			project,
			registry,
			prefs,
			updatePrefs,
			ask,
			dialogOpen,
			clipboard,
			setHasClip,
			pointerAt,
			menu,
			setMenu,
			setPreviewOpen,
			setDocsJump,
			openExport: () => openExport.current(),
			compiling,
			runCompile,
			runCompileMap,
			source,
			mapDoc,
		});

	const {
		createGraphIn,
		createGraphNear,
		createMapIn,
		importLuauFile,
		importLuauFiles,
		exportOpen,
		importPlace,
		importRojo,
		importZip,
		inDir,
		newProject,
		onPackageZip,
		addingPackage,
		setAddingPackage,
		addPackage,
		onPlaceOpenFile,
		onTreeDelete,
		onTreeMove,
		onTreeNewFolder,
		onTreeOpen,
		onTreeOpenFunction,
		onTreePackage,
		onTreeRename,
		onTreeReveal,
		openFolder,
		packageZipInput,
		placeGraphFor,
		reopenFolder,
		resetProject,
		setExportOpen,
		followMove,
	} = useProjectActions({
		project,
		ask,
		notify,
		saves,
		writeGraph,
		loadProject,
		refreshTree,
		openEntry,
		setIntroOpen,
		modifyDataModel: prefs.modifyDataModel,
		setModifyDataModel,
	});

	openExport.current = () => setExportOpen(true);

	/** Compile project, as its button runs it. Maps first: a folder that moves takes its
	    graphs with it, and they then compile where they are going to stay. */
	const compileProject = useCallback(async () => {
		await runCompileMap(undefined);
		await runCompile(undefined, true);
	}, [runCompileMap, runCompile]);

	followMoveRef.current = followMove;
	offerRojo.current = importRojo;

	/**
	 * Serve this map: it writes default.project.json, and the one that did
	 * writes its own under .roswaal. Open maps are saved first, so the daemon
	 * starts from what is on screen, and read back after.
	 */
	const serveMap = async (at: string) => {
		try {
			for (const one of store.unsavedMaps()) {
				await api.writeMap(one.path, one.map);
				store.markMapSaved(one.path, one.map);
			}
			const { changed } = await api.serveMap(at);
			for (const one of changed) {
				const { map } = await api.readMap(one);
				store.updateSide(`map:${one}`, (side) =>
					side.kind === "map" ? { kind: "map", doc: { ...side.doc, map, dirty: false } } : side,
				);
			}
			await refreshTree();
		} catch (err) {
			notify("The map was not served", errorMessage(err));
		}
	};

	/**
	 * Keeps a Wally realm's folder synced at `at` in the served map, or stops.
	 * Set in roswaal.json; the daemon maps the folder as the setting lands.
	 */
	const syncRealm = async (realm: "shared" | "server" | "dev", at: string | null) => {
		// Open maps first: the daemon moves the folder's mapping on disk, and an
		// older copy saved after it would put the mapping back.
		for (const one of store.unsavedMaps()) {
			await api.writeMap(one.path, one.map).catch(() => undefined);
			store.markMapSaved(one.path, one.map);
		}
		const next = { ...(project?.config.packageSync ?? {}) };
		if (at) next[realm] = at;
		else delete next[realm];
		await setConfig({ packageSync: next });
		await refreshTree();
	};

	// The open node map, shared by the tree in the centre and its three panels.
	const mapEd = useMapEditor(
		mapDoc && project
			? {
					path: mapDoc.path,
					map: mapDoc.map,
					dirty: mapDoc.dirty,
					tree: project.tree,
					outDir: project.config.outDir,
					sourceDir: project.config.sourceDir,
					onChange: (next) => store.editMap(mapDoc.path, next),
					onNewFolder: onTreeNewFolder,
					onRefreshTree: refreshTree,
					onServe: () => void serveMap(mapDoc.path),
					packageSync: project.config.packageSync,
					onPackageSync: syncRealm,
					confirmAutosyncOff: async (realm) =>
						(await ask({
							kind: "confirm",
							title: `Turn off autosync for ${{ shared: "Shared", server: "Server", dev: "Dev" }[realm]} packages?`,
							message:
								"Autosync keeps this folder here in the served map, so deleting the mapping alone would see it put back. Turning autosync off lets it go; Packages or Settings turns it on again.",
							confirmLabel: "Turn off",
						})) === true,
					onMoveFolder: async (next, from, toDir) => {
						const at = mapDoc.path;
						store.editMap(at, next);
						await onTreeMove([from], toDir);
						// The server follows a move in every map it finds, as the Project
						// panel needs. This one already says where its node went, so it is
						// written again over that, project file and all, as the move wrote it.
						try {
							await api.writeMap(at, next);
							store.markMapSaved(at, next);
							await api.compileMap({ path: at, write: true, sync: true });
							await refreshTree();
						} catch (err) {
							notify("The map was not written", errorMessage(err));
						}
					},
				}
			: null,
	);

	// -- render ------------------------------------------------------------

	if (!ready) return <StartingFrame />;
	if (!project) return <ProjectPicker onOpen={loadProject} busy={busy} />;

	// A graph is what the centre shows: not a node map, a source file or aliases.
	const graphOpen = !source && !mapDoc && !aliasDoc && editor.script !== null;
	const showInspector = graphOpen && editor.selection.size === 1;
	// What the Panels menu offers: the panels for what is in front.
	const panelChoices = panelsFor(
		placeDoc
			? "place"
			: graphOpen
				? "graph"
				: mapDoc
					? "map"
					: source || aliasDoc
						? "document"
						: "none",
		Boolean(project.place),
	);
	// Add node, from the graph's tools: the palette, at the middle of the view.
	const addNodeAtCentre = () => {
		const view = store.getView();
		setMenu({
			screen: { x: 320, y: 120 },
			world: { x: (400 - view.x) / view.zoom, y: (240 - view.y) / view.zoom },
		});
	};
	return (
		<div className={cx("app", arriving && "arriving")}>
			{/* Above everything, including the toolbar: a build that may be
			    halfway through an idea says so before you start working in it. */}
			<SiteBanner />
			{/* One list, at the root, because a `<datalist>` has to be in the
			    document for every field that names it — and the fields that do
			    are in two panels and on the canvas. */}
			<SpecifierHints />

			{/* Rendered here rather than in the overlay stack: it is about the
			    project, not about the graph, and Overlays takes the script. It
			    is `position: fixed`, so where it sits in the tree is invisible. */}
			{introOpen && (
				<IntroPanel
					surface="editor"
					current={project.root}
					onOpen={(root) => switchProject(root, true)}
					folders={rememberedFolders}
					onOpenFolder={reopenFolder}
					onForget={forget}
					onHome={() => {
						if (IS_STATIC_HOST) void openHome();
						else setProject(null);
					}}
					onClose={() => setIntroOpen(false)}
					actions={
						<>
							{/* One button for what can be done to the project, so the
						    footer is Home, Project, and the other two windows. */}
							<MenuButton
								label="Project"
								title="Make, open, export or start again"
								side="above"
								sections={[
									{
										entries: [
											{ label: "New project…", icon: "newFile", run: () => void newProject() },
											hostCanBrowse && {
												label: "Browse…",
												icon: "folderOpen",
												run: () => void browseForProject(),
											},
											hostCanOpenFolder && {
												label: "Open folder…",
												icon: "folder",
												run: () => void openFolder(),
											},
											hostCanImportZip && {
												label: "Open .zip…",
												icon: "folderOpen",
												run: () => zipInput.current?.click(),
											},
											hostCanImportPlace && {
												label: "Open place…",
												icon: "folderOpen",
												run: () => placeInput.current?.click(),
											},
										],
									},
									{
										// Into the project, and out of it.
										entries: [
											// A Roblox project with no place can start one, as a new project does.
											project.config.target === "roblox" &&
												!project.place && {
													label: "Add a place",
													icon: "build",
													run: () => void addPlace(),
												},
											{ label: "Import Rojo project…", icon: "map", run: () => void importRojo() },
											{ label: "Export…", icon: "copy", run: () => setExportOpen(true) },
										],
									},
									{
										entries: [
											hostCanReset && {
												label: "Start again",
												icon: "refresh",
												run: () => void resetProject(),
											},
										],
									},
								]}
							/>
							{/* Outside the menu, which closes on the tap that opens
						    the picker; the input has to outlast it. */}
							{hostCanImportPlace && (
								<input
									ref={placeInput}
									type="file"
									accept=".rbxl,.rbxlx,application/octet-stream"
									hidden
									onChange={(event) => {
										const file = event.target.files?.[0];
										event.target.value = "";
										if (file) void importPlace(file);
									}}
								/>
							)}
							{hostCanImportZip && (
								<input
									ref={zipInput}
									type="file"
									accept=".zip,application/zip"
									hidden
									onChange={(event) => {
										const file = event.target.files?.[0];
										// Cleared, so picking the same zip again is a change.
										event.target.value = "";
										if (file) void importZip(file);
									}}
								/>
							)}
						</>
					}
				/>
			)}

			<Workspace
				layout={layout}
				collapsed={statusOpen ? undefined : STATUS_FOLDED}
				onCollapse={(panel) => {
					if (STATUS_FOLDED.has(panel)) setStatusOpen((open) => !open);
				}}
				chrome={
					<ProjectBar
						config={project.config}
						busy={busy}
						place={placeDoc !== null}
						panels={panelChoices}
						panelButtons={prefs.barPanelButtons}
						document={
							<>
								{/* The open documents: the active one's name, the others
								    beside it while there is room, and a list of all of them.
								    Graphs, functions, node maps, Luau and .luaurc alike. */}
								<GraphTabs
									documents={shownDocuments}
									functionTabs={prefs.functionTabs}
									onActivate={(key) => store.activate(key)}
									onClose={(key) => void closeTabs([key])}
									onCloseMany={(keys, keep) => void closeTabs(keys, keep)}
									onReorder={(key, before) => store.reorder(key, before)}
								/>
								{mapDoc ? (
									mapEd ? (
										<MapTools ed={mapEd} />
									) : null
								) : graphOpen ? (
									<DocumentBar
										kind="graph"
										locked={locked}
										selected={editor.selection.size}
										inFunction={editor.graph !== null}
										onAddNode={addNodeAtCentre}
										onRealign={realign}
										onRefactor={toggleRefactor}
										refactorOpen={refactorShown && layout.panels.refactor.open}
										onPreview={() => setPreviewOpen(true)}
									/>
								) : null}
							</>
						}
						action={
							placeDoc ? (
								<DocumentAction
									kind="place"
									busy={placeSaving ? "save" : null}
									hasPath={placeSave.unsaved}
									onCompile={() => void savePlace()}
								/>
							) : mapDoc ? (
								<DocumentAction
									kind="map"
									busy={busy}
									hasPath
									onCompile={() => void runCompileMap(mapDoc.path)}
								/>
							) : graphOpen ? (
								<DocumentAction
									kind="graph"
									busy={busy}
									hasPath={editor.path !== null}
									onCompile={() => {
										if (editor.path) void runCompile(editor.path, true, false, true);
									}}
								/>
							) : undefined
						}
						phoneMenu={
							graphOpen
								? graphMenuEntries({
										locked,
										onAddNode: addNodeAtCentre,
										onRealign: realign,
										onPreview: () => setPreviewOpen(true),
									})
								: undefined
						}
						onRefresh={() => void refreshTree()}
						onNewGraph={() => void createGraphIn(inDir(targetDir))}
						onNewMap={() => void createMapIn(inDir(targetDir))}
						onCompileMode={(mode) => void setConfig({ compileMode: mode })}
						onCompileProject={() => void compileProject()}
						onExport={() => setExportOpen(true)}
						onOpenDocs={() => void switchMode("docs")}
						onOpenDesigner={() => void switchMode("designer")}
						onOpenSettings={() => setSettingsOpen(true)}
						onOpenIntro={() => setIntroOpen(true)}
					/>
				}
				strip={
					placeDoc ? (
						viewer && viewport ? (
							<viewer.ViewportBar controller={viewport} />
						) : null
					) : mapEd && mapEd.layout === "graph" ? (
						<MapStrip ed={mapEd} />
					) : graphOpen && editor.script ? (
						<CanvasStrip
							script={editor.script}
							graph={editor.graph}
							registry={registry}
							wide={prefs.wideNodes}
						/>
					) : undefined
				}
				drawerKey={`${editor.path}|${editor.graph}|${source?.path}|${mapDoc?.path}|${aliasDoc ? "alias" : ""}`}
				showDrawer={showDrawer}
				touchBar={
					editor.script && !source && !mapDoc && !aliasDoc ? (
						<TouchBar
							selected={liveSelection(editor.script, editor.selection)}
							canPaste={hasClip}
							locked={locked}
							labels={prefs.actionLabels}
							style={prefs.actionRow}
						/>
					) : undefined
				}
				onResize={onDockResize}
				onResizeEnd={onDockResizeEnd}
				onToggle={onDockToggle}
				onLayout={onLayout}
				onFramePanel={onFramePanel}
				onFramePanelEnd={onFramePanelEnd}
				fullFoot={codeFull && codeShown}
				contents={{
					tree: (
						<>
							{/* The project's name beside the card's title, the switch at the
							    header's end, so the tree keeps its height on a phone. */}
							<PanelHead sub={project.root.split(/[\\/]/).pop()}>
								{project.place && (
									<span className="segmented project-views">
										<button
											className={projectView === "files" ? "on" : ""}
											onClick={() => setProjectView("files")}
										>
											Files
										</button>
										<button
											className={projectView === "datamodel" ? "on" : ""}
											title={`The instances in ${project.place}`}
											onClick={() => {
												setProjectView("datamodel");
												setPlaceSeen(true);
											}}
										>
											DataModel
										</button>
									</span>
								)}
							</PanelHead>
							{project.place && placeSeen && (
								<div className="project-view" hidden={projectView !== "datamodel"}>
									<PlaceBrowser
										file={project.place}
										refreshKey={project.tree}
										onInspect={onPlaceInspect}
										inspecting={placeInspect?.index ?? null}
										reveal={placeReveal}
										onSelect={onPlaceSelect}
										onOpenPlace={() =>
											project.place &&
											store.openSide({ kind: "place", doc: { path: project.place } })
										}
										placeOpen={placeDoc !== null}
										written={placeWritten}
										editable={prefs.modifyDataModel}
										confirmEdit={confirmTreeEdit}
										ask={ask}
										onChanged={setPlaceWritten}
									/>
								</div>
							)}
							<div
								className="project-view"
								hidden={Boolean(project.place) && projectView === "datamodel"}
							>
								<ProjectTree
									tree={project.tree}
									outDir={project.config.outDir}
									stale={orphans}
									packageSync={project.config.packageSync}
									onPackageSync={(realm, at) => void syncRealm(realm, at)}
									openPath={editor.path ?? source?.path ?? null}
									openGraph={source || mapDoc ? null : editor.graph}
									outline={outline}
									onOpenFunction={onTreeOpenFunction}
									sourceDir={project.config.sourceDir}
									nodePaths={project.config.nodePaths}
									targetDir={targetDir}
									onOpen={onTreeOpen}
									onMove={onTreeMove}
									onReveal={onTreeReveal}
									onImport={importLuauFile}
									onImportMany={importLuauFiles}
									onTargetDir={setTargetDir}
									onNewGraph={createGraphIn}
									onNewGraphNear={(graph) => void createGraphNear(graph)}
									onNewMap={createMapIn}
									onServeMap={(at) => void serveMap(at)}
									onNewFolder={onTreeNewFolder}
									onRename={onTreeRename}
									onDelete={onTreeDelete}
									onPackage={onTreePackage}
									onNodePacks={openNodePacks}
									onAddPlace={
										project.config.target === "roblox"
											? (how) => {
													if (how === "copy") void copyPlace();
													else if (how === "new") void addPlace();
													else addPlaceInput.current?.click();
												}
											: undefined
									}
								/>
								<input
									ref={addPlaceInput}
									type="file"
									accept=".rbxl,.rbxlx,application/octet-stream"
									hidden
									onChange={(event) => {
										const file = event.target.files?.[0];
										event.target.value = "";
										if (file) void addPlaceFile(file);
									}}
								/>
								{addingPackage && (
									<AddPackageDialog
										initial={addingPackage}
										canGithub={hostCanGithub}
										notHere={NOT_HERE}
										landing={(realm) =>
											realmLanding(project.tree, project.config.packageSync, realm)
										}
										onClose={() => setAddingPackage(null)}
										onAdd={(answer) => void addPackage(answer)}
									/>
								)}
								<input
									ref={packageZipInput}
									type="file"
									accept=".zip,application/zip"
									hidden
									onChange={(event) => {
										const file = event.target.files?.[0];
										event.target.value = "";
										if (file) void onPackageZip(file);
									}}
								/>
							</div>
						</>
					),
					variables:
						editor.script && !source && !mapDoc ? (
							<VariablesPanel
								locked={locked}
								script={editor.script}
								graph={editor.graph}
								selection={editor.selection}
								registry={registry}
								confirm={async (title, message, confirmLabel) =>
									(await ask({ kind: "confirm", title, message, confirmLabel, danger: true })) ===
									true
								}
								confirmMove={async (title, message, diff) =>
									(await ask({ kind: "confirm", title, message, diff, confirmLabel: "Move" })) ===
									true
								}
								confirmChange={async ({ title, message, checklist, diff, confirmLabel }) =>
									(await ask({
										kind: "confirm",
										title,
										message,
										checklist,
										diff,
										confirmLabel,
									})) === true
								}
								onModuleFile={async (dropped) => {
									// Where the file lands, from the node maps, as a canvas drop asks.
									const name = dropped.split("/").pop() ?? dropped;
									try {
										const { location } = await api.resolve(dropped);
										if (!location) {
											notify(
												"Nowhere to require it from",
												`No node map says where ${name} ends up in the DataModel. Add one, ` +
													"or point an existing map at the folder it is in.",
											);
											return;
										}
										if (!location.isModule) {
											notify(
												"Not a module",
												`${name} ends up as a script, not a ModuleScript, so there is nothing to require.`,
											);
											return;
										}
										const path = [location.root, ...location.path.split(".").filter(Boolean)];
										store.edit(
											(s) =>
												declareModule(s, path.at(-1) ?? "module", instanceSpecifier(path)).script,
										);
									} catch (err) {
										notify("Could not resolve that file", errorMessage(err));
									}
								}}
							/>
						) : undefined,
					inspector:
						showInspector && editor.script ? (
							<Inspector
								locked={locked}
								script={editor.script}
								registry={registry}
								selection={editor.selection}
							/>
						) : graphOpen && editor.script ? (
							<GraphSettings
								name={editor.script.name}
								scriptClass={editor.script.scriptClass}
								target={editor.script.target}
								typecheck={editor.script.typecheck}
								locked={locked}
								nodes={editor.script.nodes.length}
								functions={editor.script.nodes.filter((n) => FUNCTION_NODES.has(n.def)).length}
								onScriptClass={(value) => store.edit((s) => ({ ...s, scriptClass: value }))}
								onTarget={async (value) => {
									// Nodes written only for the other target would all become
									// errors, so say how many and ask before switching. The same
									// test `validate` reports them with.
									const off = offTargetNodes(editor.script!, registry, value);
									if (off.length > 0) {
										const name = value === "lune" ? "Lune" : "Roblox";
										const ok = await ask({
											kind: "confirm",
											title: `Compile this graph for ${name}?`,
											message:
												`${off.length === 1 ? "This node is" : `These ${off.length} nodes are`} ` +
												`not available for ${name}, and will show as errors until removed:`,
											items: offTargetNames(editor.script!, registry, value),
											confirmLabel: `Switch to ${name}`,
										});
										if (ok !== true) return;
									}
									store.edit((s) => ({ ...s, target: value }));
								}}
								onTypecheck={(value) => store.edit((s) => ({ ...s, typecheck: value }))}
							/>
						) : undefined,
					refactor:
						refactorShown && graphOpen && editor.script ? (
							<RefactorPanel
								script={editor.script}
								graph={editor.graph}
								selection={editor.selection}
								locked={locked}
								realignAfter={prefs.realignAfterRefactor}
								onRealign={realign}
								onChange={refactor}
								onRealignAfter={(value) => updatePrefs({ realignAfterRefactor: value })}
							/>
						) : undefined,
					properties: withDockedPins(
						project.place && placeInspect ? (
							<PlaceProperties
								target={placeInspect}
								onPick={onPlacePick}
								onOpenFile={onPlaceOpenFile}
								graphFor={placeGraphFor}
								onClose={onPlaceClose}
								editable={prefs.modifyDataModel}
								confirmEdit={confirmPlaceEdit}
								onWritten={onPlaceWritten}
								ask={ask}
								onPin={pinProperties}
							/>
						) : project.place && placeDoc && viewer && viewport ? (
							<viewer.PlaceSummary
								controller={viewport}
								file={project.place}
								renderer={sceneView.renderer}
								onRenderer={(renderer) => placeEditor.set("renderer", renderer)}
								frameRate={sceneView.frameRate}
								onFrameRate={(frameRate) => placeEditor.set("frameRate", frameRate)}
							/>
						) : undefined,
					),
					code:
						codeShown && editor.path ? (
							<CodePanel
								script={editor.script}
								registry={registry}
								graphPath={editor.path}
								locked={locked}
								tabs={shownCodeTabs}
								active={codeHere?.active ?? null}
								onSelect={(key) => {
									setCodeTabs((all) => {
										const path = openPath.current;
										if (!path || !all[path]) return all;
										return { ...all, [path]: { ...all[path], active: key } };
									});
									// A tab picked from a folded panel is a tab you want to read.
									onLayout((l) => {
										const head = cardOf(l, "code");
										return l.panels[head].folded ? foldCard(l, head, false) : l;
									});
								}}
								onClose={closeCode}
								onApply={(path, tab, text) => {
									// Only into the graph it was typed for.
									if (path !== openPath.current) return;
									if (tab.field)
										store.edit((s) => setNodeConfig(s, tab.nodeId, { [tab.field!]: text }));
									// A doc comment: the Moonwave typed, read into its fields.
									else if (tab.doc) {
										const read = readDocText(text);
										store.edit((s) =>
											updateComment(s, tab.nodeId, {
												text: read.description,
												doc: tidyDoc(read.doc),
											}),
										);
									} else if (tab.pin)
										store.edit((s) => setLiteral(s, tab.nodeId, tab.pin!, { t: "raw", v: text }));
								}}
								onGoTo={(nodeId) => {
									setCodeFull(false);
									store.reveal(nodeId);
									requestAnimationFrame(() => frameNode(nodeId, registry));
								}}
								full={codeFull}
								onToggleFull={() => setCodeFull((full) => !full)}
							/>
						) : undefined,
					render:
						placeDoc && viewer && viewport ? (
							<viewer.RenderPanel controller={viewport} />
						) : undefined,
					performance:
						placeDoc && viewer && viewport ? (
							<viewer.PerformancePanel controller={viewport} />
						) : undefined,
					meshes:
						placeDoc && viewer && viewport ? (
							<viewer.MeshesPanel controller={viewport} />
						) : undefined,
					mapItem: mapEd && !placeDoc ? <MapInstancePanel ed={mapEd} /> : undefined,
					mapSettings: mapEd && !placeDoc ? <MapSettingsPanel ed={mapEd} /> : undefined,
					mapFile: mapEd && !placeDoc ? <MapFilePanel ed={mapEd} /> : undefined,
					// Script analysis is a graph's: the place in front has the bottom to itself.
					analysis: placeDoc ? undefined : (
						<StatusPanel
							open={statusOpen}
							onToggle={() => setStatusOpen((v) => !v)}
							scope={prefs.analysisScope}
							onScope={(analysisScope) => {
								updatePrefs({ analysisScope });
								setStatusOpen(true);
							}}
							size={prefs.analysisSize}
							onSize={(analysisSize, persist) => updatePrefs({ analysisSize }, persist)}
							busy={busy}
							graph={editor.path ? graphLabel(editor.path) : null}
							map={
								mapEd
									? {
											name: graphLabel(mapEd.path).replace(/\.nodemap$/, ""),
											problems: [
												...mapEd.exceptions.map(
													(x): MapProblem => ({
														severity: "warning",
														message: `${x.trail.join(" › ")} syncs ${x.path}, where the reading rule gives it ${x.expected}.`,
														node: x.node,
														fix: {
															label: "use the rule's folder",
															run: () => mapEd.updateNode(x.node, { path: x.expected }),
														},
													}),
												),
												...mapEd.compiled.diagnostics.map(
													(d): MapProblem => ({
														severity: d.severity,
														message: d.message,
														...(d.node ? { node: d.node } : {}),
													}),
												),
											],
											onPick: (node) => mapEd.setPick({ kind: "node", id: node }),
										}
									: null
							}
							graphPath={editor.path ?? null}
							diagnostics={diagnostics}
							outcome={
								editor.path
									? (outcomes.find((o) => o.scriptPath === editor.path) ??
										checked?.outcomes.find((o) => o.scriptPath === editor.path))
									: undefined
							}
							project={analyseProject({
								outcomes: checked?.outcomes ?? [],
								mapOutcomes,
								orphans,
								unsynced,
								cycles,
								packErrors: project.packErrors,
								edited: editedSince,
							})}
							checkedAt={checked?.at ?? null}
							checking={checking}
							onCheck={() => void runCheck()}
							onGoTo={(path, nodeId) => void goToProblem(path, nodeId)}
							onRemoveOrphans={async () => {
								const ok = await ask({
									kind: "confirm",
									title: "Remove stale files",
									message:
										`Delete ${orphans.length} generated file${orphans.length === 1 ? "" : "s"} ` +
										"with no graph behind them? They are output, so nothing is lost that a " +
										"compile cannot rebuild.",
									confirmLabel: "Remove",
									danger: true,
								});
								if (ok !== true) return;
								await api.removeOrphans(orphans);
								setOrphans([]);
								await refreshTree();
							}}
							onForce={(outcome) => void overwriteWith(outcome)}
						/>
					),
				}}
				floating={
					<>
						<CompileToast progress={progress} check={walkIsCheck} />
					</>
				}
				centre={
					<>
						<div className="centre-body">
							{placeDoc ? (
								viewer && viewport ? (
									<viewer.Viewport
										controller={viewport}
										refreshKey={project.tree}
										written={placeWritten}
									/>
								) : (
									<PlaceEditorOff
										loading={placeEditor.on}
										onTurnOn={() => placeEditor.setOn(true)}
									/>
								)
							) : aliasDoc ? (
								<AliasDocument
									key={aliasDoc.dir}
									dir={aliasDoc.dir}
									files={aliasDoc.files}
									target={project.config.target}
									onWrite={(dir, text) => {
										void api.writeLuaurc(dir, text).then(
											(written) => {
												const side = { kind: "luaurc", doc: aliasDoc } as const;
												store.updateSide(sideKey(side), () => ({
													kind: "luaurc",
													doc: { dir: aliasDoc.dir, files: written.files },
												}));
											},
											(err: unknown) => notify("The .luaurc was not written", errorMessage(err)),
										);
									}}
								/>
							) : mapEd ? (
								mapEd.layout === "graph" ? (
									<MapCanvas
										ed={mapEd}
										wireStyle={prefs.wireStyle}
										wheel={wheelAction(prefs.wheel)}
									/>
								) : (
									<MapTreeView ed={mapEd} />
								)
							) : source ? (
								<SourceView
									key={source.path}
									doc={source}
									onOpenGraph={(path) => void openGraphPath(path)}
									onEdit={async (path) => {
										try {
											const { editor: found } = await api.openInEditor(path);
											notify("Handed over", `Opened ${path.split("/").pop()} in ${found}.`);
										} catch (err) {
											notify("Could not open it", errorMessage(err));
										}
									}}
									onReveal={(path) => void api.reveal(path)}
								/>
							) : editor.script ? (
								<>
									<Canvas
										script={editor.script}
										graph={editor.graph}
										registry={registry}
										diagnostics={diagnostics}
										locked={locked}
										onPointerAt={(world) => {
											pointerAt.current = world;
										}}
										wireStyle={prefs.wireStyle}
										wheel={wheelAction(prefs.wheel)}
										wideNodes={prefs.wideNodes}
										onRequestMenu={(screen, world, from) => setMenu({ screen, world, from })}
										onRequestNodePicker={(world, from) => setNodePicker({ ...world, from })}
										onDropNode={(defId, config, world, member) => {
											const def = registry.get(defId);
											if (def) spawn(def, world, config, undefined, member);
											setNodePicker(null);
										}}
										onRequestNodeMenu={(screen, world, nodeId) =>
											setNodeMenu({ screen, world, nodeId })
										}
										onRequestPinMenu={(screen, nodeId, pin, side) =>
											setPinMenu({ screen, nodeId, pin, side })
										}
										onEditCode={(nodeId, pin) => openCode({ nodeId, pin: pin.id })}
										onDropFile={async (dropped, screen, world, ontoInstance) => {
											const name = dropped.split("/").pop() ?? dropped;
											try {
												const { location } = await api.resolve(dropped);
												// Onto an Instance node: it now reaches that file's instance.
												if (location && ontoInstance) {
													store.edit((s) => {
														let next = setLiteral(s, ontoInstance, "root", {
															t: "string",
															v: location.root,
														});
														next = setLiteral(next, ontoInstance, "path", {
															t: "string",
															v: location.path,
														});
														const found = placeClassAt(location.root, location.path);
														return setNodeConfig(next, ontoInstance, { className: found });
													});
													return;
												}
												if (!location) {
													notify(
														"Nothing to make from that",
														`No node map says where ${name} ends up in the DataModel, so ` +
															"there is no path to require it by. Add one, or point an " +
															"existing map at the folder it is in.",
													);
													return;
												}
												setDropMenu({ screen, world, name, location });
											} catch (err) {
												notify("Could not resolve that file", errorMessage(err));
											}
										}}
									/>
								</>
							) : (
								<div className="placeholder">
									<h1>No graph open</h1>
									<p>
										Double-click a <code>.nodescript</code> in the tree, or make a new one.
									</p>
								</div>
							)}
						</div>
					</>
				}
			/>

			{/* Ctrl and the right mouse button, on the canvas: the same question as
			    the palette, asked by looking rather than by name. */}
			{nodePicker && editor.script && (
				<NodePicker
					registry={registry}
					target={editor.script.target}
					// The same entries the node menu offers, scoped the same way --
					// a function's parameters inside its own body and nowhere else.
					// Built once above, so the two searches cannot disagree about
					// what this graph has.
					presets={presets}
					preview={nodePreview}
					onPick={(def, config, member) => {
						spawn(def, nodePicker, config, undefined, member, nodePicker.from);
						setNodePicker(null);
					}}
					onAddComment={() => {
						spawnComment(nodePicker);
						setNodePicker(null);
					}}
					onAddDocComment={() => {
						spawnComment(nodePicker, "doc");
						setNodePicker(null);
					}}
					onClose={() => setNodePicker(null)}
				/>
			)}

			{/* Ctrl+K here jumps to a documentation page, the way it searches them
			    in the docs window. Picking one opens that window on it. */}
			{docsJump && (
				<DocsSearch
					index={docsIndex}
					recent={[]}
					onPick={(slug) => {
						void openPage("docs", slug);
						setDocsJump(false);
					}}
					onClose={() => setDocsJump(false)}
				/>
			)}

			{exportOpen && project && (
				<ExportMenu
					onClose={() => setExportOpen(false)}
					onError={notify}
					config={project.config}
					onConfig={setConfig}
					onCompileProject={compileProject}
				/>
			)}

			<Toasts />

			{project?.place &&
				pins
					.filter((pin) => !pin.docked)
					.map((pin) => (
						<PinnedWindow
							key={pin.id}
							title="Properties"
							onDock={() => dockPin(pin.id, true)}
							frame={pin.frame}
							onFrame={(frame) =>
								setPins((was) => was.map((p) => (p.id === pin.id ? { ...p, frame } : p)))
							}
						>
							<PlaceProperties
								target={pin.target}
								pinned
								onPick={onPlacePick}
								onOpenFile={onPlaceOpenFile}
								graphFor={placeGraphFor}
								onClose={() => setPins((was) => was.filter((p) => p.id !== pin.id))}
								editable={prefs.modifyDataModel}
								confirmEdit={confirmPlaceEdit}
								onWritten={(stamp, now) => pinWritten(pin.id, stamp, now)}
								ask={ask}
							/>
						</PinnedWindow>
					))}

			<Overlays
				registry={registry}
				script={editor.script}
				selection={editor.selection}
				previewSelection={previewScope.selection}
				previewFunction={previewScope.functionName}
				drop={dropMenu}
				onDropPick={(defId, config) => {
					const def = registry.get(defId);
					if (def && dropMenu) spawn(def, dropMenu.world, config);
					setDropMenu(null);
				}}
				onDropClose={() => setDropMenu(null)}
				menu={menu}
				presets={presets}
				onMenuPick={(def, config, literals, member) =>
					menu && spawn(def, menu.world, config, literals, member)
				}
				onAddComment={() => menu && spawnComment(menu.world)}
				onAddDocComment={() => menu && spawnComment(menu.world, "doc")}
				onMenuClose={() => setMenu(null)}
				pinMenu={pinMenu}
				onPromote={() => pinMenu && promotePin(pinMenu)}
				onBreakLinks={() =>
					pinMenu &&
					store.edit((s) =>
						disconnectPin(s, pinMenu.nodeId, pinMenu.pin.id, pinMenu.side, registry),
					)
				}
				onSplit={(mode) => pinMenu && void splitOrRecombine(pinMenu, undefined, mode)}
				onRecombine={(parent) => pinMenu && void splitOrRecombine(pinMenu, parent, undefined)}
				onPinMenuClose={() => setPinMenu(null)}
				nodeMenu={nodeMenu}
				onNodeMenuAddNode={() =>
					nodeMenu && setMenu({ screen: nodeMenu.screen, world: nodeMenu.world })
				}
				onNodeMenuClose={() => setNodeMenu(null)}
				preview={previewOpen && compiled ? compiled : null}
				onPreviewClose={() => setPreviewOpen(false)}
				settings={settingsOpen ? { root: project.root, config: project.config, prefs } : null}
				onConfig={(patch) => void setConfig(patch)}
				onPrefs={updatePrefs}
				onSettingsClose={() => setSettingsOpen(false)}
				dialog={dialog}
			/>
		</div>
	);
}

// ---------------------------------------------------------------------------

/**
 * The editor before it knows its project: the canvas, empty, with the mark
 * and the mode strip where the top row puts them, so a crossfade from another
 * mode keeps them still and shows nothing the editor is not about to be.
 */
function StartingFrame() {
	return (
		<div className="app starting" aria-busy="true">
			<SiteBanner />
			<div className="workspace">
				<div className="centre" />
				<div className="workspace-chrome">
					<FloatingTools label="Editor">
						<ToolGroup className="mark-group">
							<WindowMark window="editor" onOpen={() => {}} />
						</ToolGroup>
						<ModeStrip current="editor" />
					</FloatingTools>
				</div>
			</div>
		</div>
	);
}
