# test/

The tests of base-engineering-cpi, a section per file, each test by its name.

The protocol `cpi`'s handlers and the shared reads on stand-in layers and a stand-in main; the scripts' library on fixtures: temporary checkouts, bare repositories in scratch folders their remotes, a stand-in CPI with organisations of its own and its `sources/` (`stand-in.js`); never CPI's own nor GitHub; what is left out and why, "Left out".

## `list.test.js`

- route --evaluate: a failure's evaluation printed, to add directly after the failed line, its side; nothing written
- route: after a failure, no evaluation in, the route printed to add directly after the failed line; a label the list's last line with it, as is
- route: the route the failed line carries, after its evaluation not yet logged
- route: again, the route's lines there already, said, warned, nothing written
- route: an item its own label; the evaluation logged, after it
- route: closing-review a plan reset, a commit, item n drafted from plan.md, package-test, closing-review
- route: a reset's item, added from a route, failed: routed by the route it carries, its own label
- route: one given, --route; the lines given
- route: a halt lifted by a new evaluation added after it, the route then after that
- check: well formed, its lines and its log's entries
- check: every malformed line named by its position; a route not of the notation; a log entry not of its shape
- check: the format only, the list's validity not judged: commit lines anywhere, a log out of the list's order, a line above the position changed

## `measure.test.js`

- runs: a run its answered entry, its outcome and exit, its ms the run's own, there; task_step null kept
- runs: a run cut short on one step carries nothing into the next run of its action, on another step
- measure: per step its time from the step log, its runs, its failures; a step with no runs; the runs between steps apart
- measure: a step carrying runs but not yet logged, after the logged ones in the list's order; one the list does not have, last
- the tool log: each entry of its shape, a bad one refused, named by its line
- cpi/measure: a stand-in layer measured, its logs as they were; nothing written
- cpi/measure: a run on a step the list does not have, said
- cpi/measure: no log.jsonl, no tool runs, each step its span only, said
- cpi/measure: not a layer, or an entry naming no line at or below the position, thrown; a log once refused measured

## `next.test.js`

- a layer: the next line not yet logged, by its label, its action said, nothing written
- a layer: a commit line next, by its label
- a layer: a sign-off line done, its sign-off awaited
- a layer: the next line on the other side, said as any other
- a layer: the headline log's entries, a checkpoint or the researcher's run the last, the next line as before, the last named by its own line
- a layer: a failure the log's last entry, its evaluation to add, not the next line
- a layer: the evaluation in, next, by its label and pointer; its outcome to log
- a layer: resume, on to the next line; route, the route's lines next
- a layer: halt, halted at the line failed, nothing to run; lifted by a new evaluation after it
- a layer: the list's end
- a layer: a log once refused answered, each entry placed where it names its line; one naming no line at or below the position thrown
- neither a layer nor main: thrown, said
- main: the tasks in progress, each its next line from its layer's remote branch, its commit as fetched named; one not read, said
- main: nothing in progress, the backlog's first; the backlog empty, said

## `wip.test.js`

- pullsIn: the closing clause's labels, in order; none, []; pulls in: anywhere else, malformed or twice refused
- itemsOf: a page's lines, those beneath a task marked
- take: the task's line and each it pulls in moved to wip/, the pulled-in beneath it in the clause's order, each as it is
- take: into an empty wip/; a task pulling in nothing; the backlog emptied
- take: again, in wip/ already, nothing written
- take: a label not in the backlog, the task's or one it pulls in, refused, nothing written
- take, pull: a label in the backlog twice refused, nothing written
- take, pull, close: text after the list, one blank line kept where lines left
- take: not a CPI checkout, thrown
- pull: a backlog line moved beneath a task in progress, after the lines there, as it is; again, nothing
- pull: refused, nothing written: the task not in wip/, the item not in the backlog, a line pulled in elsewhere
- close: the task's block removed, its line and every line beneath it; the others kept; again, nothing
- close: the last task, wip/ its page alone; a line beneath a task refused
- take, pull, close: a task's round trip, the backlog as it was but the lines taken

## `backlog.test.js`

- checkPages: valid pages, their lines, each with the labels it pulls in; the backlog's its top-level lines
- checkPages: a label twice, across the two pages; a line pulling itself in; a pulled-in label missing; a clause not of the form: each said, by page and line, all at once
- readPages: a checkout's two pages read through the validator; a page not there thrown
- takenFrom, pulledFrom: taken's and pulled's, on pages validated
- takenFrom, pulledFrom: the arguments' own checks kept: a label's form, where it is
- takenFrom, pulledFrom: a line another backlog line pulls in refused, that line named; the pages left valid
- added: the line at the backlog's top, or before a backlog line; into an empty backlog; again, nothing
- added: refused: a label not of the form, a text not one line, its clause not of the form, pulling itself in, a label it pulls in not a backlog line, before not a backlog line

## `orgs.test.js`

- orgsWith: each role's organisations, in the list's order; readOrgs: the list as written
- readOrgs: a list not there, not JSON, or not of the form refused, said

## `steps.test.js`

- the list: its lines by label, numbered or not, each its position, the notes not the list's; the sign-off lines from their action
- the list: a malformed line refused, named by its position
- the walk: lines by their label, commit lines too
- the walk: a failure's route, after its evaluation, walked as any other
- the walk: after a failure, or a halt, the next entry placed as any, the state the position's
- the walk: each entry placed at the first line naming it from the position down; one naming no line at or below the position thrown
- the walk: its limit, a line repeated directly below the position not reached, each entry naming it on the position
- walkOver: an entry naming no line at or below the position kept, not thrown, the walk going on over it; an in-order log walk's
- the entries read as written: parseEntries, readEntries, their shape not checked again; a line not JSON, or unended, thrown
- the log's entries: each of the shape, its step a label with its pointer, a bad one refused
- the evaluation: evaluate and its pointer, the failed line's label; the line it names the nearest above it with that label
- the walk: a failure's evaluation, its done with its outcome; one without, or an outcome on another line, placed as any
- the log: appended to only, an existing line never rewritten
- forward only: the former format refused, its titles not labels, its numbers not steps
- the headline log's entries: with, checkpoint, signedOff, researcher of the shape accepted, malformed refused; who signs off, who checkpoints and the researcher's step not judged
- the walk: a signed-off with the collaborator placed as any, on any line
- the walk: a checkpoint places nothing, wherever it is
- closedBy: a commit line closes each line before it, back to the commit line above, or the list's start
- the walk: a commit line's signedOff placed as written, not checked; closing says the walk's
- closing: the commit line next, the lines it closes, the last one's ending entry and signedOff from the walk
- the walk: the researcher's run places nothing, wherever it is

## `cpi.test.js`

- cpiOf: its checkout, from its root, a folder in it, a layer's worktree; a link resolved; no checkout thrown
- originOf: its repository from its origin's URL, each form; none, or another ending, thrown
- readJson, entriesOf: a JSON file; an organisation's manifest entries, none without one

## `run.test.js`

- read: 3 MiB read whole, byte for byte; run whole
- read: env given; stderr piped, ignored, inherited; a failure returned
- run: trimmed; a failure thrown, its command and stderr said; each folder removed
- inLayer: a task layer's root passes; another branch, or no steps.md, thrown
- commitFiles, pushTo: the files given alone committed, the message given, and pushed; unpushed none after
- pushTo: a refused push stopped, said, nothing forced, nothing merged; pushAgain the push alone once it goes
- commitLeft: the files given that differ from HEAD committed, the message given; none differing, null
- commitAll: every change committed, new, changed and deleted files, the message given; what is ignored left out; nothing new, null

## `modules.test.js`

- differing, same: a copy the same; what is not the repository's left out; each difference told

## `packages.test.js`

- orgsOf: the folders holding packages; listOf, isActive
- packagesHere, platformsOf, listedPackages

## `workspace.test.js`

- bases, setBase: none without the file; set, sorted, kept
- isSetUp: a package of the task set up, its folder and its base, with or without its package.json; not one absent, without a base, a module or an additional repository
- packages: the task's, the modules organisations' folder (orgs.json), the build, the tombstones, also left out
- carried, additional: the working tree's and a commit's, one result

## `info.test.js`

- changesAgainst, codeAgainst: at its base none; info and code told, the working tree and a commit
- codeOf: pages, a LICENSE and package.json's info keys info; the rest code
- ownThirdParty, carriesCode: the list's GitHub entries; CPI by its origin, its list not read
- additionalCode: CPI's and the own third-party ones' allowed, no base asked; no base thrown; the base the clone's
- baseRepo: the clone in sources/code/, a missing commit fetched; CPI its own checkout; one not cloned thrown

## `repos.test.js`

- isLocal, root: CPI at <tree>/<its repository>; elsewhere not, root thrown
- copyOf: synced with origin/main; local changes, another branch, commits not on GitHub thrown, nothing reset
- pushCopy: the push; a refused push apart, merged and pushed again, never forced; resetCopy back
- an empty repository: its copy an empty clone, the empty tree; a run that stops, the copy back; one ending, its commit kept

## `signoff.test.js`

- writeSignoff: a key written, the layout kept; null; no signoff or no key thrown
- pushSignoff: a dry run committed, the copy back; pushed; again, nothing

## `third-party.test.js`

- thirdPartyList, githubOf
- readList: the dependencies; a name twice, a spec of another form thrown, named
- packedCopy: as npm packs it, then stripped
- thirdParty: an empty list, the root's node_modules/ replaced whole, the stage removed

## `prerelease.test.js`

- builderOf: the modules organisation holding it in sources/code/; none thrown
- workspaceRoot: no layer copy, node_modules a link; mod-x the package's copy, the builder the task's
- workspaceRoot: the layer's copy of the own third-party repository placed packed
- workspaceRoot: base-b, its own builder copy, mod-x the clone; tombstones
- workspaceRoot: a module of another organisation, a list naming an entry twice, thrown
- seedBuild: the packages' bundles, entries, addons, base-boot-boot added; one not released thrown
- preRelease: the builder's line parsed, its output logged at debug; no line thrown, its output said

## Left out

- **GitHub**: `copyOf`'s clone of a copy not there (`https://github.com/<repo>`), `thirdParty`'s npm install and GitHub entries (npm's registry, GitHub's default branches): local's runs and the planning list's sources update.
- **The builder's own build**: `preRelease`'s `package-test.js` a stand-in, the builder's assemble over the root its own tests'.
