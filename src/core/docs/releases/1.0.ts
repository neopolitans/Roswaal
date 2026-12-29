/**
 * Release notes for 1.0: 1.0.0, its patches, and the canary builds leading to
 * each, newest first.
 *
 * One of the files `../releases.ts` puts together, a minor version each.
 */

import type { Release } from "../releases.js";

export const RELEASES_1_0: Release[] = [
	// A patch: saves that waited, or came from a graph left open, went into the
	// project opened next.
	{
		version: "1.0.4",
		date: "2026-12-29",
		headline: "A change no longer goes into the project opened after it.",
		fixed: [
			"**With two tabs open on an installed Roswaal, a change made in one just before the other opens another project is not written into that project.** It went over a graph or node map of the same name there. The notice now says when a change came too late to be saved.",
			"**Opening another project closes the graphs of the one before it, and saves them first.** After New project, or a .zip, a place or a folder, they stayed open and were saved into the project just opened, over a graph of the same name.",
		],
		affects: ["editor"],
	},
	// A patch: reports move to Roswaal's own issues, and the repository's
	// community files, brought back from 1.1.0's canary (canary.70).
	{
		version: "1.0.3",
		date: "2026-11-25",
		headline: "Reports go to Roswaal's own issues.",
		changed: [
			"**Report this, Report something and every docs page's edit button open an issue on Roswaal**, where they opened one on the separate feedback repository, which is archived.",
		],
		added: [
			"**A Code of Conduct and a security policy**, linked from Contributing: security problems are reported privately through GitHub.",
		],
		affects: ["editor", "docs"],
	},
	// A patch: the Privacy Policy's Cloudflare correction and the start-up
	// check's fix, both brought back from 1.1.0's canary (canary.49, canary.46).
	{
		version: "1.0.2",
		date: "2026-11-24",
		headline: "The Privacy Policy is right about Cloudflare, and no false start-up failure.",
		fixed: [
			"**The Privacy Policy says Cloudflare passes roswaal.app's traffic on**, adding its security headers, and so receives each visit's IP address and request, as GitHub does. It said Cloudflare only answered the domain's DNS.",
			'**Opening the editor from the docs no longer flashes "Roswaal stopped while starting".** The browser sometimes gives up on the crossfade between the pages and says so, which the start-up check took for a failure while the editor was still opening.',
		],
		affects: ["editor", "designer", "docs"],
	},
	// A patch: the three 1.0.1 canary builds, and two fixes for the web
	// editor brought back from 1.1.0's canary (canary.30 and canary.31).
	{
		version: "1.0.1",
		date: "2026-11-23",
		headline: "The web editor starts in Edge 158 again, and a page that fails to start says so.",
		fixed: [
			"**The web editor no longer waits on a remembered folder the browser does not answer for.** Edge 158 stopped answering for a folder kept from an earlier session, and try.html and the designer stayed blank. After two seconds the editor starts, and the folder is offered by name to open with a click.",
			"**The editor, the designer and the docs show what went wrong when they fail to start**: an error, a file that did not load, or a start that has not finished 10 seconds after the page loaded. The screen gives the details to copy, a reload and, for a stuck start, a way to forget the folders remembered from earlier visits.",
		],
		affects: ["editor", "designer", "docs"],
	},
	{
		version: "1.0.1-canary.3",
		date: "2026-11-21",
		headline: "Using another place leaves the tab you are on in front.",
		fixed: [
			"**Use** on a place keeps the graph or file you are on in front, and the Project panel on Files. A tab open on the old place shows the new one.",
		],
		affects: ["editor"],
	},
	{
		version: "1.0.1-canary.2",
		date: "2026-11-21",
		headline: "Node maps have Serve and Serving on their rows, and any second place can be used.",
		changed: [
			"**Node maps** show Serving on the map rojo serve reads, and Serve on the others, as places show in use and Use. A map's name keeps its room beside the file it writes.",
		],
		fixed: [
			"**A second place** beside the one in use, not only one waiting in .roswaal/places, has Use on its row, and using it moves the other to .roswaal/places. Its row read Open and only renamed the place in roswaal.json, leaving the Project panel unchanged.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.1-canary.1",
		date: "2026-11-21",
		headline:
			"Script analysis finds modules that require each other, and seven fixes found while writing the 1.0 post.",
		added: [
			'**Modules that require each other as they load** are listed in Script analysis under Project, as a cycle, hand-written modules included. Roblox stops one of them with "Requested module was required recursively".',
		],
		fixed: [
			"**A table type a script declares**, such as `type RoundState = { round: number }`, goes into a Table pin without a warning, and the canvas makes that wire.",
			"**An imported variable** set to a number, a string or a boolean is typed as one, not `any`. Its Luau is unchanged.",
			"**This map and Instance** in the right column put each name and its help above its field when the column is narrow, instead of a word to a line.",
			'**Searching nodes** puts a node named with the word first: "tween" lists Create Tween and Play Tween before Cast to Tween, and no longer finds nodes whose description has "between".',
			"**Leaving Node Design** no longer leaves a \"logic\" tab in the editor, and closing a node's logic no longer closes the editor's tabs.",
			'**A node\'s docs page** says "part of the language itself" for a node that works in Roblox and in Lune.',
			"**A graph Roswaal will not save under a name Windows reserves** is named in the refusal, rather than its temporary copy.",
		],
		affects: ["editor", "designer", "docs"],
	},
	// The stable release. The release notes fold its canary builds under it and
	// read their lines and tags as its own, so it says only what it changed itself.
	{
		version: "1.0.0",
		date: "2026-11-20",
		headline:
			"Roswaal 1.0: graphs can have child scripts, node maps are graphs, and packages keep themselves synced.",
		changed: ["**1.0.0 is the first stable release** of 1.0, after 57 canary builds."],
		affects: ["editor", "designer", "docs"],
	},
	{
		version: "1.0.0-canary.57",
		date: "2026-11-20",
		headline: "Long dialogs fit short windows, and the node map figures end with their notes.",
		changed: [
			"**The Place Editor pages are read.** The Place Editor, Moving and picking, What it draws and Editing in 3D are Verified; the Rendering, Performance and Mesh Debug pages are Reviewed, pending changes while those panels are in progress.",
			"**Editing in 3D** says Switch Gizmos between Global and Local axes.",
		],
		fixed: [
			"**A long dialog on a short window**, such as Tidy declarations, scrolls its body and keeps its title and buttons in view.",
			"**The node map figures' notes** are no taller than the figure beside them: they scroll within it, and an entry lit from the figure comes into view.",
		],
		verified: [
			"place-in-3d",
			"place-editor-moving",
			"place-editor-drawing",
			"place-editor-editing",
		],
		reviewed: ["place-editor-rendering", "place-editor-performance", "place-editor-mesh-debug"],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.56",
		date: "2026-11-20",
		headline:
			"The Place Editor has a docs section of its own, and the map figures fit beside the contents.",
		added: [
			"**A Place Editor section in the docs**, in place of The place in 3D: what it is, moving and picking, editing, what it draws, and a page for each of the Rendering, Performance and Mesh Debug panels. It leaves the contents while the extension is off.",
		],
		changed: [
			"**Lune's standard library page is Reviewed.** A verified pass needs an experienced Lune developer to check each library against Lune.",
		],
		fixed: [
			"**The node map figures** on Rojo projects and node maps put their notes underneath, and their panels one under another, when the reading column is narrow, instead of crushing the tree.",
			"**Compile: Dynamic** on Compiling for Roblox and Compiling for Lune says plainly what it compiles.",
		],
		reviewed: ["lune-library"],
		affects: ["docs"],
	},
	{
		version: "1.0.0-canary.55",
		date: "2026-11-20",
		headline:
			"iPad keeps the column buttons hidden when asked, and Script analysis opens on a phone.",
		fixed: [
			"**Column buttons on iPad** follow Settings › Column buttons. Hidden hides them on a tablet too; the Panels menu still opens both columns.",
			"**Script analysis from the ⋯ menu on a phone** folds and unfolds the strip at the foot, as its chevron does, instead of dimming the screen over nothing.",
		],
		affects: ["editor"],
	},
	{
		version: "1.0.0-canary.54",
		date: "2026-11-20",
		headline: "Tidy declarations reads as a checklist, and constants wired in can move.",
		changed: [
			"**Tidy declarations** lists what moves and what stays under their own headings, a check or a dash beside each name and the reason after it, above the Luau's diff.",
			"**A local fed by a Number, String, Boolean or Nil node** can move to the top. The constant becomes its value, and the node goes when nothing else reads it.",
		],
		affects: ["editor"],
	},
	{
		version: "1.0.0-canary.53",
		date: "2026-11-20",
		headline: "Declarations tidy to the top on request, and globals can become locals.",
		added: [
			"**Tidy declarations…** under In script order lists what can move to the top of the file, why the rest stays, and the Luau's diff, then moves them. A plain value set once and a type that names nothing in the flow can move; requires, functions, Code Blocks and computed values stay.",
			"**To top** on a row moves that one declaration, after showing its diff.",
			"**Make local** on a global declares it local where the file first sets it. It is offered only when nothing names it above that line and the file never reaches its environment.",
			"**Comment groups in In script order.** Declarations inside a canvas comment sit under its name, with its rule down their side.",
		],
		changed: [
			"**Pin icons in the Variables panel** are the node's own pins, ring and well included, with no box behind them.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.52",
		date: "2026-11-20",
		headline: "The Variables panel marks values with their pin shapes.",
		changed: [
			"**Pin shapes in the Variables panel.** Variables, locals and results show their type's pin shape and colour, as on a node: a table is a diamond, an Instance a rounded square, a function a dot in a ring, a signal a hexagon. Types and functions show T and ƒ. By kind and In script order now look alike.",
		],
		fixed: [
			"**A service read in an Expression node** counts as a use, so it no longer shows as unused.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.51",
		date: "2026-11-20",
		headline: "In script order shows each declaration's kind and what it is.",
		changed: [
			"**In script order** marks each row's kind with a coloured letter, and its right side gives a function's signature, a type's shape or a local's type in place of the line number. A local kept as code shows the type the file gives it.",
			"**Globals** rows have the same letters and say global.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.50",
		date: "2026-11-20",
		headline: "An older file's functions import as functions, and Modern's rewrites are choices.",
		added: [
			"**Global functions import as functions.** function foo() in an imported file becomes a Declare Function that writes function foo() back unchanged, so its body becomes nodes rather than staying as code.",
			"**Modern's rewrites, each a choice.** game.Players and its kind become declared services, :connect becomes :Connect, and wait, spawn and delay become task.wait, task.spawn and task.delay. The last is off to start, because their timing differs. A name the file declares itself is never rewritten.",
		],
		changed: [
			"**The Variables panel's head** keeps one small menu for By kind or In script order, and for Script order once the headings are moved, beside Add.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.49",
		date: "2026-11-20",
		headline: "The Variables panel reads older files in their own order, globals included.",
		added: [
			"**In order.** On the top graph, the flow's declarations as one list in the order the file makes them: types, locals, functions and requires, an imported file's Code Blocks included. Chips narrow it to a kind, still in order. By kind keeps the headings.",
			"**Globals.** The names a file sets at its top level without local, by assignment or function foo(), with where each is first set.",
		],
		changed: [
			"**Script locals and Function locals.** Locals are split by where they live: the top graph's, which a function written above cannot see, and a function's own.",
			"**A graph imported from an older file** opens on In order.",
			"**Use counts** include Code Blocks that name the row, so a service an imported file's code reads is not unused.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.48",
		date: "2026-11-20",
		headline: "Variables gather into named groups, and the panel's headings rearrange.",
		added: [
			"**Groups of your own.** A variable's Group gathers it with others under a header, written into the Luau as a comment above them. Drag a variable beside a member to join; click the header to rename it; × dissolves it and leaves the variables where they are.",
			"**Rearrange the panel.** Drag a heading onto another to change the panel's order, kept in this browser. The file keeps its own order, and Script order puts the headings back.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.47",
		date: "2026-11-20",
		headline: "Declarations move by dragging, and requires sit in three bands.",
		added: [
			"**Drag to reorder.** Drag a service, a module or a variable in the Variables panel to change where it is declared, and the Luau follows. A plain value moves at once. A move that changes when something runs, such as a require, asks first and shows the Luau that changes. One that would break the file is refused with the reason, and the rows involved light up.",
			"**Locals follow the flow.** A local carries a flow mark: it is declared where the flow reaches its node, so moving the node moves it.",
		],
		changed: [
			"**Three bands of requires.** The top of a file is requires that need nothing above them, then services, then requires through a service, under it. A require by string, such as @game/ReplicatedStorage/Signal, now comes before the services. A file whose requires all go through services is written as before.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.46",
		date: "2026-11-20",
		headline: "The Variables panel reads in the order the file declares things.",
		added: [
			"**Use counts.** Each row says how often it is used. Under the pointer, or after a long press, Find uses selects what uses it, beside Delete.",
			"**Services the graph uses.** Services and modules lists the services a graph fetches where it uses them, in italics, with Declare.",
			"**Counts on each heading,** and a filter once the panel holds more than a screen.",
		],
		changed: [
			"**In script order.** Headings follow the file: Services and modules, the module's own table under Module, Types, Variables, Locals and Functions.",
			"**Modules under their service.** A module sits under the service it is required through, and one required through script under a script row.",
			"**A local's type** is what its value is, where it declares none: a string, or the type of what is wired in, not any.",
			"**A function's signature** replaces hoisted and here.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.45",
		date: "2026-11-20",
		headline: "Double-clicking a graph or file in the Project panel opens it again.",
		fixed: [
			"Since 1.0.0-canary.37, double-clicking a graph, a map or a file in the Project panel did nothing. It opens again; a package still opens only when it has a module.",
		],
		affects: ["editor"],
	},
	{
		version: "1.0.0-canary.44",
		date: "2026-11-20",
		headline: "A new Instance node starts empty, and lights up for a drop.",
		changed: [
			"**A new Instance node** starts with no path and says Pick an instance…, not Modules › Combat. One placed before, whose path was never set, keeps Modules.Combat, so its Luau is unchanged.",
			"**Dropping onto an Instance node.** An instance or a file dragged over one lights its In and Path, which the drop sets. Its path shows it can be clicked under the pointer.",
		],
		affects: ["editor"],
	},
	{
		version: "1.0.0-canary.43",
		date: "2026-11-20",
		headline: "An Instance node shows its path as steps, and browses the DataModel.",
		added: [
			"**Path as steps.** An Instance node's path runs across its Path row as steps. The last is always whole, earlier ones fold into … when they do not fit, and Long names › Widen shows them all. A step neither the project nor the place has is dashed in amber.",
			"**Named for its instance.** The title names what the path reaches: Instance (TankExit).",
			"**Instance browser.** Click a step to browse from it: the place with what your node maps put in it, each graph drawn as the script it compiles to, and what only the place has marked place. Pick, or type a path and press Enter, found or not.",
			"**Drop onto the node.** A file from the project tree, or an instance from the DataModel, dropped onto an Instance node sets its In and Path.",
		],
		changed: [
			"An Instance node's output takes the class of what it reaches from the project as well as the place, the project's where both have it.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.42",
		date: "2026-11-20",
		headline: "Roswaal makes no file or folder whose name Windows reads as something else.",
		fixed: [
			"**Names Windows reads differently.** Roswaal refuses to make a file or folder named for a device, such as con.luau, one with a colon, or one ending in a dot or a space, and on Windows one shaped like a short name. The message says which and asks for another name.",
			"**The generated files' folder** is recognised however its name is spelled, in any case and with trailing dots or spaces, so nothing is made, moved or renamed inside it.",
			"**Node packs** in a node path are found on Windows and macOS when its name is spelled in another case.",
			"**Place import** leaves in the place a script named for a device with an extension, as it already did for one without.",
		],
		security: true,
		affects: ["editor"],
	},
	{
		version: "1.0.0-canary.41",
		date: "2026-11-20",
		headline: "Editing a place and Compiling for Roblox open again on the site.",
		fixed: [
			"On the published docs, Editing a place and Compiling for Roblox sent the reader to themselves, and the old addresses were not found. Each page is whole again, and the old addresses lead to them.",
		],
		affects: ["docs"],
	},
	{
		version: "1.0.0-canary.40",
		date: "2026-11-20",
		headline: "Each Roblox docs page covers one feature.",
		changed: [
			"**Places and Rojo projects** is split. [Rojo projects and node maps](rojo-projects) has starting a project and building its map, [Editing a place](editing-a-place) has the place's instances and writing scripts into it, and [The place in 3D](place-in-3d) has the Place Editor.",
			"**Compiling and nodemaps for Roblox** is [Compiling for Roblox](compiling-for-roblox); its node maps are on Rojo projects and node maps.",
			"**Compiling for Lune** puts its node maps in one section after compiling. Declaring services is on [Services and their methods](services).",
			"Links to the old pages lead to the new ones.",
		],
		affects: ["docs"],
	},
	{
		version: "1.0.0-canary.39",
		date: "2026-11-20",
		headline: "The docs have a page on extensions.",
		added: [
			"**Extensions page.** What an extension is, the Place Editor's version, and turning it off, under The tool.",
		],
		affects: ["docs"],
	},
	{
		version: "1.0.0-canary.38",
		date: "2026-11-20",
		headline: "New graph, New map and New folder pick where they go.",
		added: [
			"**Folder list.** New graph, New map and New folder list the graphs' folders under the name, starting where you were. Go into another to make it there; New folder in the list makes one in place. A script with children can be picked, which makes the new graph its child.",
			"**Choose… for New project.** In the installed editor, the folder field has Choose…, which opens the system's folder dialog.",
		],
		changed: ["Where it will be made, and whether a map syncs it, follow the folder picked."],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.37",
		date: "2026-11-20",
		headline: "Packages show what they are, and one window adds them.",
		added: [
			"**Add a package.** One window for From Wally, Zip and GitHub, from Add on the Packages heading or a package's menu. Under Realm it says where that realm lands in Studio.",
			"**Dependencies.** A package says how many packages Wally installed with it, as +1 dependency, which opens to list them.",
			"**Vendored packages.** Code put in Packages/ from a zip or GitHub is listed and tagged vendored, and Remove package deletes it.",
			"**Install** on a package that is not installed.",
		],
		changed: [
			"A package is drawn as Studio shows it, a ModuleScript, with a package mark in the corner.",
			"Not installed is amber. A package with no version of its own says vendored, not 1.0.0.",
		],
		fixed: ["The prompt for an autosync path opens over the page, not inside the Project panel."],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.36",
		date: "2026-11-20",
		headline: "The docs say optional paths need Rojo 7.1.",
		changed: [
			"**Rojo 7.1 for optional paths.** The docs for Optional and for package autosync say optional paths need Rojo 7.1 or later.",
		],
		affects: ["docs"],
	},
	{
		version: "1.0.0-canary.35",
		date: "2026-11-20",
		headline: "Autosync maps packages wally.toml lists before they are installed.",
		fixed: [
			"**Autosync and uninstalled packages.** A realm wally.toml lists but that is not installed yet is now mapped, as optional, so its node shows on the map. It becomes a plain mapping once installed.",
			"A missing optional folder is a warning, not an error, so the project file is still written.",
			"The node autosync keeps now has its fixed Syncs from, not only its chip.",
			"The Project file panel shows an optional path as Rojo's optional object, as the file has it.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.34",
		date: "2026-11-20",
		headline: "The served map shows what autosync keeps.",
		added: [
			"**Autosync on the map.** The node autosync keeps is marked autosync, on the canvas, in the list and in Instance, and its Syncs from is fixed to the realm's folder.",
			"**Edits go through the setting.** Moving or renaming the node changes where autosync keeps the folder. Deleting it asks to turn autosync off first, and Instance has Turn off.",
		],
		fixed: [
			"A mapping added beside nodes with places of their own no longer lands on top of one.",
			"A realm row says where its folder lands as soon as the map is saved.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.33",
		date: "2026-11-20",
		headline: "Wally's packages can keep themselves synced.",
		added: [
			"**Autosync for packages.** Each Wally realm's folder can be kept synced in the served map by itself: in ReplicatedStorage, ServerStorage, ServerScriptService, or a DataModel path you give. Roswaal maps it there, or moves its mapping there, when a package is added, when the setting changes, when another map is served and as the project opens.",
			"**sync…** on each realm under Packages sets it, and **Settings › Compiling › Wally packages** sets all three. It is kept in roswaal.json as packageSync, so the whole team shares it.",
		],
		changed: ["**Add to map** on a realm is replaced by autosync."],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.32",
		date: "2026-11-20",
		headline: "Trees line up: each level's chevron under its parent's icon.",
		fixed: [
			"**Rows in the Project panel and DataModel** stepped in less than a chevron and its gap, so a child's chevron sat between its parent's chevron and icon. A level is now that width, a file keeps a chevron's room so its icon lines up with its folders', and the indent guides follow.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.31",
		date: "2026-11-20",
		headline: "Packages are listed by Wally realm, each its folder.",
		added: [
			"**Realms under Packages:** Shared, Server and Dev, each its folder, Packages/, ServerPackages/ or DevPackages/, with where a map lands it, and its packages under it.",
			"**Add to map** on an installed Shared or Server realm no map syncs, which is yellow: it maps the folder into the served map, in ReplicatedStorage or ServerScriptService.",
		],
		changed: ["**Wally's folders** are listed under Packages, not Output."],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.30",
		date: "2026-11-20",
		headline: "Output lists what needs a look, and folds the rest.",
		changed: [
			"**Output starts inside src**, as Graphs starts inside its folder, so the two headings mirror each other row for row. place/, Wally's folders and .luaurc follow.",
			"**A folder holding only generated Luau** starts folded and says how many files it holds. Generated files are quieter and no longer say generated.",
			"**What needs a look is marked:** stale, whose graph is gone, with Remove stale Luau on its menu; hand-written; imported; and place, a script only the place holds. Output's count is those, and it starts open.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.29",
		date: "2026-11-20",
		headline: "A project can keep several places, one of them in use.",
		added: [
			"**Places waiting in .roswaal/places**, listed under Place with the one in use, which is marked in use. Use on a waiting place swaps it in: the one in use moves to .roswaal/places, and roswaal.json names the new one. It is refused while Studio has either open, or while the place has edits not saved.",
			"**Copy of place**, on the Place heading's Add, keeps a copy of the place in use, as its file is, in .roswaal/places.",
		],
		changed: [
			"**Importing a place or starting from a baseplate** while a place is in use keeps the new one in .roswaal/places, where it was refused before.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.28",
		date: "2026-11-20",
		headline: "A project can have several node maps, one of them served.",
		added: [
			"**Serve this map**, on a map's menu and in This map. The served map writes default.project.json, which rojo serve reads; the one that did writes its own file under .roswaal/projects.",
			"**Maps that are not served** write their own project file under .roswaal/projects, with paths written from there, so rojo serve can still be pointed at one. A new map starts unserved while another serves.",
		],
		fixed: [
			"**A project file in a folder** was written with paths from the project's root, where Rojo reads them from the file's own folder. Paths are now written, and read on import, from the file's folder.",
			"**Deleting a map** that was not served leaves no project file of its own behind.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.27",
		date: "2026-11-20",
		headline: "Graph or List is one button, as Dynamic or Manual is.",
		changed: [
			"**Graph or List**, after a node map's tab, is one button naming how the map is drawn, with the other in its menu.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.26",
		date: "2026-11-20",
		headline: "A graph's dot means unsaved edits, and its hover names both files.",
		changed: [
			"**The dot after a graph or map** in the Project panel now means edits not saved yet, as on its tab, rather than where its Luau stands.",
			"**Hovering a graph** shows its file and the Luau it compiles to, one a line.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.25",
		date: "2026-11-20",
		headline: "A graph's dot says where its Luau stands, and its menu opens it.",
		added: [
			"**A dot after each graph** in the Project panel: green when its Luau is what the graph compiles to, amber when the graph changed since, as in Manual mode or after a pull, or the Luau is not written yet, and red when the graph does not compile.",
			"**Open Luau** and **Show Luau in file manager** on a graph's menu. Hovering a graph names the Luau it compiles to.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.24",
		date: "2026-11-20",
		headline: "Every graph and folder has New graph and New folder; what will not sync is marked.",
		added: [
			"**A yellow border** marks a graph or folder under Graphs that no node map syncs: its Luau is written, and Rojo never sees it. A folder holding a synced one, as ReplicatedStorage holds Tank, is not marked.",
			"**New folder and New graph warn** in yellow when the folder they make in is not synced.",
		],
		changed: [
			"**New folder** replaces New node map among a row's buttons under Graphs, and both buttons are on every graph and folder. On a graph, New graph asks inside or beside, and New folder goes beside it. New map stays on the Node maps heading.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.23",
		date: "2026-11-20",
		headline: "A page open across an update says so, rather than crashing.",
		fixed: [
			"**A page left open while Roswaal was updated** crashed when it opened a part loaded on demand, such as Settings › Roblox account, with Failed to fetch dynamically imported module. It now says Roswaal was updated and offers Reload, and only that page stops. The Place Editor says the same if it cannot load.",
		],
		affects: ["editor"],
	},
	{
		version: "1.0.0-canary.22",
		date: "2026-11-20",
		headline: "A node map's row says what it writes and what it syncs.",
		added: [
			"**A node map's row** in the Project panel shows the project file it writes, with a dot: green when the file is written as the map has it, amber when it differs or is not written yet.",
			"**serve** marks the map writing default.project.json, the one rojo serve reads.",
			"**Unfold a map** for what it syncs, each instance with the folder that fills it. Click one to open the map with that node picked.",
		],
		changed: [
			"**Two maps writing one project file** are marked clash on both rows, and neither writes it until one writes another file.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.21",
		date: "2026-11-20",
		headline: "The Project panel lists the place after Packages, and node packs under a heading.",
		changed: [
			"**The Project panel's headings** run Graphs, Node maps, Packages, Place, Output.",
			"**Node packs** is a heading of its own, last and folded, listing the project's packs. Double-click one to open Node Design. The button at the foot is gone.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.20",
		date: "2026-11-20",
		headline: "Syncs from reaches into the place, and a map's problems are in Script analysis.",
		added: [
			"**Syncs from's DataModel tab** lists the place's instances, starting at the node's own. **Keep from the place** has Rojo leave that instance as the place has it. **Save as a model file** copies an instance to a .rbxm at the node's folder and syncs from it; the place keeps its own.",
			"**Model files in Syncs from.** The Files tab offers .rbxm, .rbxmx and .model.json files beside folders. The project file leaves the class to the file.",
			"**This Map** in Script analysis, while a map is open: each mapping the reading rule would not give, with use the rule's folder beside it, and the map's other problems. A row picks its node.",
			"**Align on a map.** `A` lines up the selection as on a graph: the first node picked stays, and the rest follow the wires to it.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.19",
		date: "2026-11-20",
		headline: "A node map selects as a graph does.",
		added: [
			"**Selecting on a map's canvas.** Drag on empty canvas for a marquee, or hold a finger still and then drag. Shift or Ctrl adds to the selection, `Ctrl` + `A` selects everything, and Escape clears it.",
			"**The selection moves and deletes together.** Dragging any node or comment in it moves the rest, and Delete removes all of it. `C` draws a comment around it, and `Ctrl` + `Shift` + `L` realigns the map.",
		],
		changed: [
			"**Dragging empty canvas** on a map draws a marquee with a mouse, as on a graph. The middle button or Alt pans, and a finger still pans.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.18",
		date: "2026-11-20",
		headline: "A node map opens on the canvas, as a graph does.",
		added: [
			"**A node map on the canvas.** The DataModel is on the left, and a wire runs from each node to what it holds. Pan, zoom and move nodes as on a graph. Their places are kept in the `.nodemap`, and **Realign** lays the map out again.",
			"**Syncs from** on each node picks the folder Rojo fills it from, or **Pass through**. **Optional** writes Rojo's optional path, so a missing folder passes through instead of failing. Instance has it too, and importing a Rojo project reads it.",
			"**Drag a wire off a node's out pin** for a picker of the folders the reading rule puts there, classes and Comment, placed where you let go. Drop the wire on a node instead to move that node here.",
			"**Pick up a node's incoming wire** and drop it on another node to move it there. Its folder moves too, with its graphs. Moved into a node that syncs its folder, a plain folder is folded in.",
			"**Comments on a map**, with a title and a note. They are kept in the `.nodemap`, and the project file never sees them.",
		],
		changed: [
			"**Add, Realign, and Graph or List** follow the map's tab. A map opens in Graph; List keeps the rows.",
			"**A mapping the reading rule would not give** shows its warning under its node.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.17",
		date: "2026-11-20",
		headline: "The top bar gives its room to the tabs.",
		changed: [
			"**Manual or Dynamic** is one button saying which, with the other in its menu.",
			"**The Project and Inspector buttons** moved into the Panels menu, as Left column and Right column. **Column buttons** in Settings puts them back in the bar. A touch screen keeps them.",
			"**A node map** shows its tab and nothing after it. Its Rojo project's name is in This map.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.16",
		date: "2026-11-20",
		headline: "A node map's graph is drawn as graph nodes, each saying whether it syncs.",
		added: [
			"**Sync** on each node of a map, in the graph and in Instance: Syncs, where Rojo fills it from its own folder, or Passes through, where it only holds what is mapped under it. Switching to Syncs folds plain folders mapped inside it into that folder; switching to Passes through maps each folder inside it on its own.",
			"**A node that passes through** says when files directly in its folder would not sync.",
		],
		changed: [
			"**The map's graph** draws its nodes as the canvas does: a header tinted by what the node is, flow pins joined header to header, and + Add under the picked node.",
			"**Path** in Instance shows only while the node syncs.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.15",
		date: "2026-11-19",
		headline: "A node map can be drawn as a graph.",
		added: [
			"**Graph**, beside List over a node map's tree, draws it left to right with each level a column, wired from parent to child, from the DataModel or from src. The + on a node's right edge adds a service on the DataModel and a folder anywhere else, and the reading rule sits in the corner with its exceptions. Drag the empty canvas to move about it.",
		],
		fixed: ["**A node map's tree** ran under the Project file docked along the foot."],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.14",
		date: "2026-11-19",
		headline: "Node maps are a mode of their own, read from either end.",
		added: [
			"**The reading rule.** A folder named for a service lands in that service, Rojo's template folders land where its template puts them, and anything else lands inside its parent. **Service** and **Folder** fill in paths by it, renaming a row moves the folder it gave, and a mapping it would not give is counted as an exception.",
			"**The tree reads from either end:** DataModel lists instances with the folder that fills each, src lists folders with where each lands. Folders on disk under a synced instance are listed too, and **Map it** maps one where the rule puts it.",
			"**Choose…** beside a path picks a folder from the project as Save As does, with New folder.",
			"**Rojo's place settings** are fields in This map: Place IDs, Blocked place IDs, Place ID, Game ID and Port.",
		],
		changed: [
			"**The node map editor** is a mode, as the Place Editor is: the tree in the middle, Instance and This map on the right, and the Project file along the foot. Each is a panel that docks, resizes, folds and closes.",
			"**Rows** carry the Explorer's icons, the map's mark on each synced folder, and a chip saying what is at the path: files, empty, made when written, or not found. A chip shows its folder in the Project panel.",
			"**Rows drag** to move or nest, and a folder dragged in from the Project panel is mapped. Delete is on a row's menu and the Delete key.",
			"**The Project file** says whether the file on disk matches what the map writes.",
			"**A new map** starts with ServerScriptService synced from its own folder in src, rather than from the whole of src.",
		],
		fixed: ["**Starts as** in New graph drew its script icons without their colours."],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.13",
		date: "2026-11-19",
		headline: "The Project panel is headed by what you do with each part.",
		changed: [
			"**The Project panel** has five headings, each folding from its name: Graphs, Place, Node maps, Packages and Output. Graph Content and Compile Content are gone.",
			"**Graphs** start at the services. The folder graphs live in is a setting, not a row, and graphs and maps are listed without their extensions.",
			"**Place** lists the place file and models, with Open on a place. **Node maps** and **Packages** have headings of their own, with New map and Add on them.",
			"**Output** holds what Roswaal writes and code it did not write, and starts folded. **Node packs** moved to the foot, and open Node Design.",
			"**Folders named for a service or container** show its icon. A folder a node map syncs carries the map's mark in the corner, and an empty folder is faint and says so.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.12",
		date: "2026-11-19",
		headline: "Rojo project files with comments, and .project.jsonc, are read.",
		fixed: [
			"**Rojo project files** with comments or trailing commas, which Rojo 7.6.1 and later accept, were read as not JSON. **.project.jsonc** files, which Rojo 7.7 added, were not found. Both are read now, by Import Rojo project, by requires that follow a folder's own project file, and by Wally's packages.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.11",
		date: "2026-11-19",
		headline: "Every modal window shares one look.",
		changed: [
			"**Modal windows** share one shell: rounder corners, one shadow, and one backdrop with a light blur. They open with a short fade, and not at all when the system asks for less motion.",
			"**Every head** has a badge, the title and a line saying where or what, with × at the right. The pickers, Export, Selection preview and the pack and licence windows have it too.",
			"**A form's fields** are drawn as Settings rows: two or three choices side by side, more as a list, and switches for every checkbox, in Export and Selection preview included.",
			"**New graph** shows where it is and each script kind's icon. **Delete** names what goes in its title.",
			"**On a narrow screen**, a dialog rises from the bottom as a sheet.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.10",
		date: "2026-11-19",
		headline: "The Place Viewer is the Place Editor; service pickers show their services.",
		changed: [
			"**The Place Viewer is now the Place Editor.** Its switch and settings carry over.",
			"**Service pickers** on Get Service and the Instance node group services by purpose with their icons, as Add Service does; game, script, workspace and shared come first. A class picker shows its classes' icons.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.9",
		date: "2026-11-19",
		headline: "Nodes show the class they name.",
		added: [
			"**Class icons on nodes.** Get Service and Service Function show their service's icon in place of their glyph; New Instance and the Find Firsts show their class's after the tab, in the header's text colour. The docs' pictures show them too. Settings › Nodes turns them off.",
			"**Class icons in class pickers**, in Settings › Nodes, shows the class's icon in a node's class picker. It is off by default.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.8",
		date: "2026-11-19",
		headline: "Folders a node map syncs can be dragged, and the map follows.",
		changed: [
			"**Dragging a folder a node map syncs**, such as M103's Tank, moves it, and the map follows: the entry's path changes, it moves under the service it went to, and Rojo's project file is written again. Where a folder around it already syncs it, its Folder entry goes; a folder that leaves such a place gets an entry of its own. Service folders stay where they are.",
		],
		fixed: [
			"**Moving or renaming a folder** through roswaal serve on Windows failed with EPERM when the folder held folders, as the daemon watches them. Its files now move one at a time.",
		],
		affects: ["editor"],
	},
	{
		version: "1.0.0-canary.7",
		date: "2026-11-19",
		headline: "Folders of graphs can be dragged.",
		fixed: [
			"**Dragging a folder** in Graph Content moves it, a script with children included; a click still opens and closes it. Folders a node map syncs, and the graphs' own folder, stay where they are.",
		],
		affects: ["editor"],
	},
	{
		version: "1.0.0-canary.6",
		date: "2026-11-19",
		headline:
			"Scripts with children move, rename and delete as one; a child's module offers its functions.",
		added: [
			"**Moving a script with children.** Drag it in the tree to move it with its children. Its init.nodescript does not move alone.",
			"**When the last child goes**, in Settings › Compiling, moves a script's graph back out of its folder once it has no children. It is off by default.",
			"**Requires from script.** A Require Module that starts at script, such as script.Child or script.Parent.Sibling, offers that module's Script Functions and types.",
		],
		changed: [
			"**Deleting a graph** deletes the Luau Roswaal wrote for it. Deleting a script with children names them first.",
			"**Moving or renaming graphs** in Dynamic mode compiles them where they are now, and removes the Luau they wrote before, on the website too. A Rojo meta file beside a graph's Luau moves with it.",
			"**A move that would put a graph beside a folder of its name** is refused, as creating and renaming already were.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.5",
		date: "2026-11-18",
		headline: "Script icons say the script in their corner.",
		changed: [
			"**Script icons** in Graph Content, Compile Content and the tab row carry a badge in the corner: a server for a Script, a monitor for a LocalScript, a puzzle piece for a ModuleScript. The icon is drawn whole, the Luau logo included, and cut away behind the badge.",
		],
		affects: ["editor"],
	},
	{
		version: "1.0.0-canary.4",
		date: "2026-11-18",
		headline:
			"New graph asks where on a graph's menu; graphs are coloured by the script they become.",
		changed: [
			"**New graph** on a graph's menu, or a script with children's, asks where the new graph goes: inside it, as its child, which is the default, or beside it in its folder. It also asks what it starts as, a ModuleScript unless you choose otherwise. New child script is part of it now.",
			"**Graphs in Graph Content** are coloured by the script they compile to, as their Luau is: a Script white or slate, a LocalScript green, a ModuleScript blue.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.3",
		date: "2026-11-18",
		headline: "Graphs can have child scripts, as Rojo's scripts do.",
		added: [
			"**New child script.** Right-click a graph to add a ModuleScript under it. The graph becomes its folder's init.nodescript and compiles to init.luau, init.server.luau or init.client.luau there; a Rojo meta file beside its Luau goes with it.",
			"**Scripts with children in the tree.** The folder shows as the script, with its name; double-click it to open its graph.",
		],
		changed: [
			"**Names Studio could not tell apart** are refused: a graph called init, and a graph and a folder of one name side by side.",
		],
		fixed: [
			"**Instance lint** knew a script with children as a Folder when a child's file was read before the script's own.",
			"**Importing an init file** opened a graph called init until it was opened again.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.2",
		date: "2026-11-18",
		headline: "The Place Viewer is an extension, with its own page in Settings.",
		added: [
			"**Extensions in Settings.** The Place Viewer is listed under Extensions, with its version, its switch, what it adds and its release notes. Turned off, it keeps only that page, and its settings are kept for when it is back on.",
			"**Reset in Scene view.** A setting not at its default is marked, with a button that puts it back.",
		],
		changed: [
			"**Scene view and Roblox account** are under the Place Viewer in Settings. Sign in with Roblox and Downloaded assets are on Roblox account.",
			"**If local and while local** is on the Compiling page, as a switch, under Studio betas.",
			"**The Privacy Policy** names Settings › Roblox account as where a project's downloaded assets are cleared. Its Last Edited date is 18 November 2026.",
		],
		watch: [
			"**Extended Features is gone.** Its settings moved to the Place Viewer's page and to Compiling, and keep their values.",
		],
		affects: ["editor", "docs"],
	},
	{
		version: "1.0.0-canary.1",
		date: "2026-11-18",
		headline: "Canary builds are numbered as previews of the next release, starting with 1.0.0.",
		changed: [
			"**Version numbers.** A canary build is numbered after the release it leads to: 1.0.0-canary.1 is the first build towards 1.0.0. Stable releases keep plain numbers.",
			"**Release notes** fold a release's canary builds under it, and its lines carry the release they shipped in.",
		],
		affects: ["docs"],
	},
];
