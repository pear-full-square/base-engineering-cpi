// base-engineering-cpi: CPI's functionality, a function each entry of the
// package haiccing/base-engineering-cpi (README.md beside it; lib/README.md,
// a line a file).
//   ENTRIES     the entries implemented here, the package's records
//   external/   the protocol cpi's handlers, fn(exec, form): next
//               (cpi/next), commits, route, check (cpi/list/commits,
//               /route, /check), measure (cpi/measure), take, pull,
//               close (cpi/wip/take, /pull, /close)
//   lib/steps.js  a task's list and log, read and walked
//   lib/list.js   the list's maintenance: commit lines, routes, lines put in
//   lib/layer.js  where the actions read: a layer, or CPI's main
//   lib/next.js   the next line, said
//   lib/measure.js  a task's steps measured: time, tool runs, failures
//   lib/wip.js    wip/ and the backlog edited: a task and the lines it
//                 pulls in taken, a line pulled in, a task's block closed
export const ENTRIES = ['cpi/next', 'cpi/list/commits', 'cpi/list/route', 'cpi/list/check', 'cpi/measure', 'cpi/wip/take', 'cpi/wip/pull', 'cpi/wip/close']
export { next } from './external/next/index.js'
export { commits } from './external/commits/index.js'
export { route } from './external/route/index.js'
export { check } from './external/check/index.js'
export { measure } from './external/measure/index.js'
export { take } from './external/take/index.js'
export { pull } from './external/pull/index.js'
export { close } from './external/close/index.js'
export { DIRECTIVES, SIDES, EVENTS, ACTORS, FIELDS, OPTIONAL, OUTCOMES, CHECKPOINTS, WITH, COMMIT, isCommit, closedBy, closing, EVALUATE, isEvaluation, evaluationLine, failedOf, named, signs, parseLine, listLines, parseList, readList, checkEvent, parseLog, readLog, append, walk } from './lib/steps.js'
export { commitLine, commitsDue, parseRoute, routeOf, routeLines, planItem, insert, insertAll, anchorOf } from './lib/list.js'
export { LIST, LOG, PLAN, TOOL_LOG, whereOf, readLayer, readFrom, shown, commitOf, wipTasks, backlogFirst, pagesOf } from './lib/layer.js'
export { nextOf, taskOf, EVALUATE_COMMAND } from './lib/next.js'
export { LEVELS, checkEntry, parseToolLog, runsOf, measureOf } from './lib/measure.js'
export { BACKLOG, WIP, LABEL, itemsOf, pullsIn, blockOf, taken, pulled, closed } from './lib/wip.js'
