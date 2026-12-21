// base-engineering-cpi: CPI's shared code, every function the protocol
// modules base-engineering-cpi-task (cpi/task) and base-engineering-cpi-plan
// (cpi/plan) share, imported by this module's name (README.md beside it;
// lib/README.md, a line a file).
//   lib/steps.js  a task's list and log, read and walked, every entry
//                 placed (cpi/task's reads not checking the shape again);
//                 the report, the cases detected in them
//   lib/list.js   the list's maintenance: a route's lines, by label
//   lib/layer.js  where the actions read: a layer, or from CPI's main its
//                 tasks' layers
//   lib/next.js   the next line, said
//   lib/measure.js  a task's steps measured: time, tool runs, failures
//   lib/wip.js    wip/ and the backlog edited, for cpi/plan, on pages
//                 validated: a task and the lines it pulls in taken, a line
//                 pulled in, a line added; a task's block closed
//   lib/backlog.js  the backlog and wip/ read through one validator, for
//                 cpi/plan's handlers
//   lib/orgs.js   the organisations by role, from CPI's orgs.json
//   lib/cpi.js    CPI from the working directory: its checkout, sources/,
//                 its repository from origin; the sources list's path
//   the scripts' library, CPI's scripts/lib/ as module code: lib/run.js
//                 (commands run; an action's own commit and push; a
//                 layer's commit), lib/info.js (info and code against a
//                 base), lib/repos.js (local's copies), lib/modules.js
//                 (folders compared), lib/packages.js (a root's packages),
//                 lib/prerelease.js (a package's pre-release),
//                 lib/signoff.js (a sign-off written), lib/third-party.js
//                 (the root's third-party code; its readList exported as
//                 readThirdPartyList), lib/workspace.js (a layer's
//                 workspace, the scripts' lib/layer.js)
export { DIRECTIVES, SIDES, EVENTS, ACTORS, FIELDS, OPTIONAL, FORMER, OUTCOMES, CHECKPOINTS, WITH, COMMIT, isCommit, closedBy, closing, EVALUATE, isEvaluation, evaluationLine, failedOf, named, signs, parseLine, listLines, parseList, readList, checkEvent, LABEL, STEP, parseLog, readLog, append, walk, parseEntries, readEntries, CASES, report } from './lib/steps.js'
export { parseRoute, routeOf, routeLines, planItems, anchorOf } from './lib/list.js'
export { LIST, LOG, PLAN, TOOL_LOG, readLayerOver, readFromOver, shown, commitOf } from './lib/layer.js'
export { nextIn, taskOver } from './lib/next.js'
export { LEVELS, checkEntry, parseToolLog, runsOf, measureOf } from './lib/measure.js'
export { BACKLOG, WIP, itemsOf, pullsIn, blockOf, closed, takenFrom, pulledFrom, added } from './lib/wip.js'
export { checkPages, readPages } from './lib/backlog.js'
export { ORGS, ROLES, readOrgs, orgsWith } from './lib/orgs.js'
export { cpiOf, sourcesOf, originOf, SOURCES_JSON, readJson, entriesOf } from './lib/cpi.js'
export { read, run, git, inLayer, commitFiles, unpushed, pushTo, pushAgain, commitLeft, commitAll } from './lib/run.js'
export { ownThirdParty, carriesCode, codeAllowed, codeOf, baseRepo, changesAgainst, codeAgainst, additionalCode } from './lib/info.js'
export { isLocal, root, EMPTY_TREE, mainOf, copyOf, pushCopy, resetCopy } from './lib/repos.js'
export { differing, same } from './lib/modules.js'
export { isPackage, orgsOf, listOf, listedPackages, isActive, packagesHere, platformsOf } from './lib/packages.js'
export { builderOf, seedBuild, workspaceRoot, preRelease } from './lib/prerelease.js'
export { writeSignoff, pushSignoff } from './lib/signoff.js'
export { thirdPartyList, readList as readThirdPartyList, githubOf, packedCopy, thirdParty } from './lib/third-party.js'
export { ALSO, bases, setBase, packages, isSetUp, carried, additional } from './lib/workspace.js'
