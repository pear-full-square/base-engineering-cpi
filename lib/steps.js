// A task's step list and its step log, read and walked together (the
// step logic in CPI's docs/execution/, a known issue). The list: a task's
// steps.md (or the template's), a line a step, the lines before the page's
// first `## ` section: `- [<n>. ][<directive> <side>] <label>[ <pointer>]: <what>
// (<action>)`, its number optional, `<n>` or `<n>.<m>`, for order and
// groups only; its label a word (LABEL), its pointer, where it has one,
// another line's label (`evaluate push`); labels not unique, none checked.
// A line's place its position among the list's lines, counted from 1; a
// line named by its label alone.
// The words read for meaning: the labels commit and evaluate, and the
// action's `the reviewer`; nothing else of a line. The log: steps.jsonl, a
// JSON line an entry, append only: { time, event, step, by, note }, step
// the line's label with its pointer where it has one, every line's, a
// commit line's commit; no line named by its position; the headline fields
// beside them: with, outcome; an old entry's signedOff, no longer written,
// accepted on read and ignored. The format checked at each read and at
// append (parseLog, readLog: the scripts'); cpi/task's reads not checking
// again (parseEntries, readEntries); a failure throws, the why its message.
//   LABEL, STEP  a label's form, [a-z0-9][a-z0-9-]*, a line's and a task's
//     (wip.js's the same); a log entry's step's, a label with its pointer
//     where it has one
//   parseLine(text, position) -> { position, number, directive, side,
//     label, pointer, what, action, text }, number a string or null,
//     pointer a label or null
//   parseList(text) -> [line, ...]
//   readList(file) -> parseList of the file
//   named(line) -> how the log names it: its label with its pointer
//   signs(line) -> whether it ends on the reviewer's sign-off: its action
//     names `the reviewer`
//   checkEvent(event) -> the event, as it is; throws unless of the log's
//     shape: its events (EVENTS), actors (ACTORS), fields (FIELDS, OPTIONAL);
//     step a label with its pointer where it has one (STEP), on every
//     entry; with on any entry, one of WITH; a failed with its note; a
//     checkpoint with its outcome, one of CHECKPOINTS (approved, decided);
//     an outcome on a done (one of OUTCOMES) or a checkpoint only; an old
//     entry's signedOff (FORMER) accepted, a boolean on a done, read by
//     nothing
//   parseLog(text, name = 'steps.jsonl') -> [event, ...], each checked; []
//     for an empty text
//   readLog(file) -> parseLog of the file; [] when there is no file
//   parseEntries(text, name = 'steps.jsonl') -> [entry, ...], each a JSON
//     line as written, its shape not checked again (checked once, at
//     append; cpi/task/check its own); [] for an empty text; a line not
//     JSON, or the last unended, thrown
//   readEntries(file) -> parseEntries of the file; [] when there is no file
//   append(file, event) -> the line appended; the event checked first, one
//     with signedOff refused (never written), time now when not given;
//     nothing before it rewritten
//   walk(list, events) -> { position, index, open, failed, halted, last,
//     next, underway, ended, placed }: where the list stands, placing every
//     entry, judging none, refusing none (the list and its validity the
//     task leader's). An entry placed down first: at the first line naming
//     it from the position down (labels repeat; execution goes only down
//     the list), from the line below it when the position is halted (a
//     halt ends its line until a new evaluation is added after it); then,
//     none there, at the nearest line naming it above the position, the
//     position not moved; then, none above either (a label that is no
//     line, a profile's sign-off), with the step under way, its line's
//     state not changed. A checkpoint placed by its label as any entry, on
//     the C line it closes, neither moving the position nor changing a
//     line's state. The researcher's run the one entry not placed. position
//     the line last moved to (null before any), index its place in the
//     list (-1 before any), ended each line's ending entry, the last
//     placed on it changing its state, by its index (a Map); the
//     position's own state: open, a sign-off line with no signed-off
//     placed on it, its ending entry a done (its sign-off awaited; a done
//     before or after its signed-off never reopening it), failed, a
//     failed, halted, an evaluation's halt; last the log's last entry; next
//     the line to run next: the open one, else the list's line after the
//     position (null past the end); underway the step under way: the
//     position, or the next once it has ended (on a failure or a halt, its
//     evaluation once added after it), null before any; placed, by the
//     entry's place in the log, { index, how } (how down, above or under
//     way), null for the researcher's run or with no step under way
//   EVALUATE, isEvaluation(line)  a failure's evaluation line, labelled
//     evaluate, its pointer the failed line's label: `- [C <side>] evaluate
//     <label>: <label>'s failure; resume, route or halt (the task leader
//     with the collaborator)`; its entry a done with its outcome, one of
//     OUTCOMES (resume, route, halt)
//   evaluationLine(failed)  that line's text for a failed line
//   failedOf(list, index)  the line an evaluation at index stands for: the
//     nearest line above it with its pointer's label (null if none); the
//     line at index itself when not an evaluation
//   COMMIT, isCommit(line)  a commit line: labelled commit
//   closedBy(list, index)  the lines a commit line at index closes: each
//     line before it, back to the commit line above (or the list's start)
//     -> [line, ...]
//   closing(list, w)  the walk w's line after the position a commit line:
//     { line, closed, ending }, the lines it closes and the last one's
//     ending entry (its note the commit's when none is given), whatever
//     they hold, a sign-off awaited included; else null (another line, a
//     failure or a halt the position's, the list's end)
//   CASES, report(list, events, { tool, lines })  the cases detected in the
//     list and the log, the one report cpi/task/check and the commit share,
//     refusing nothing, writing nothing: [{ case, step, position, said }],
//     a line each, on the lines at or above the position (lines given, as
//     closedBy's, those alone): unsigned, a line with a review (signs) and
//     no signed-off; unchecked, a C line, an evaluation aside, with no
//     checkpoint (the collaborator's); unevaluated, a line with a failed
//     and no evaluation after it naming it; late, an evaluation's done
//     with its outcome route logged after an entry on a line below it, its
//     route's (placed above the position); unrouted, an evaluation done
//     with its outcome route, an item of the route its failed line carries
//     (routeOf, lib/list.js; none, the line itself again; a clause it
//     cannot read not read, never thrown) with no line after the evaluation
//     (closing-review's route back without package-test among them): a
//     label its line, commit a commit line, an item <n> not read (plan.md's,
//     a number never naming a line); handover, the tool log's (tool,
//     its entries as parseToolLog gives them) lines after a handover to
//     local (a commit line on cloud, the line after it on local, its done)
//     before the next back, whose task_step names cloud lines alone, on
//     that commit line
// Kept open for more: an entry's fields (OPTIONAL), its events (EVENTS), its
// actors (ACTORS), each outcome set (OUTCOMES, CHECKPOINTS) and the report's
// cases (CASES) a list here.
import { readFileSync, existsSync, appendFileSync } from 'bare-fs'
import { routeOf } from './list.js'

export const DIRECTIVES = ['C', 'A', 'N/A']
export const SIDES = ['cloud', 'local']
export const EVENTS = ['done', 'skipped', 'signed-off', 'failed', 'checkpoint']
export const ACTORS = ['task-leader', 'implementer', 'reviewer', 'digester', 'researcher']
// An entry's fields: those every entry has, step naming its line; those
// it may have.
export const FIELDS = ['time', 'event', 'step', 'by', 'note']
export const OPTIONAL = ['with', 'outcome']
// An old entry's field, accepted on read, read by nothing, never written.
export const FORMER = ['signedOff']
// Each outcome set its own: an evaluation's done (OUTCOMES), a checkpoint's
// (CHECKPOINTS).
export const OUTCOMES = ['resume', 'route', 'halt']
export const CHECKPOINTS = ['approved', 'decided']
// Who took part in an entry, beside its writer.
export const WITH = ['collaborator']
const ORDER = ['time', 'event', 'step', 'by', 'with', 'outcome', 'note']

// A label a word; a log entry's step a label with its pointer where it has
// one.
const WORD = '[a-z0-9][a-z0-9-]*'
export const LABEL = new RegExp(`^${WORD}$`)
export const STEP = new RegExp(`^${WORD}(?: ${WORD})?$`)
const LINE = new RegExp(`^- (?:(\\d+(?:\\.\\d+)?)\\. )?\\[([^\\s\\]]+) ([^\\s\\]]+)\\] (${WORD})(?: (${WORD}))?: (.+) \\(([^()]+)\\)$`)
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/

export const COMMIT = 'commit'
export const isCommit = line => line.label === COMMIT

export const named = line => line.pointer ? `${line.label} ${line.pointer}` : line.label

export const EVALUATE = 'evaluate'
export const isEvaluation = line => line.label === EVALUATE
export const evaluationLine = failed => `- [C ${failed.side}] ${EVALUATE} ${failed.label}: ${failed.label}'s failure; resume, route or halt (the task leader with the collaborator)`

// The lines that end on the reviewer's sign-off: their action names the
// reviewer.
export const signs = line => line.action.includes('the reviewer')

export function parseLine (text, position) {
  const m = LINE.exec(text)
  if (!m) throw new Error(`line ${position}: not a step line (\`- [<n>. ][<directive> <side>] <label>[ <pointer>]: <what> (<action>)\`, a label [a-z0-9][a-z0-9-]*): ${text}`)
  const [, number = null, directive, side, label, pointer = null, what, action] = m
  if (!DIRECTIVES.includes(directive)) throw new Error(`line ${position}: directive ${directive}, not ${DIRECTIVES.join(', ')}`)
  if (!SIDES.includes(side)) throw new Error(`line ${position}: side ${side}, not ${SIDES.join(', ')}`)
  return { position, number, directive, side, label, pointer, what: what.trim(), action: action.trim(), text }
}

// The list's lines: those beginning `- ` before the page's first `## `.
export const listLines = text => text.split(/\n## /)[0].split('\n').filter(l => l.startsWith('- '))

export const parseList = text => listLines(text).map((l, k) => parseLine(l, k + 1))

export const readList = file => parseList(readFileSync(file, 'utf8'))


export function checkEvent (e) {
  const bad = why => { throw new Error(`not a step log entry (${why}): ${JSON.stringify(e)}`) }
  if (!e || typeof e !== 'object' || Array.isArray(e)) bad('not an object')
  const keys = Object.keys(e)
  for (const k of FIELDS) if (!keys.includes(k)) bad(`no ${k}`)
  for (const k of keys) if (!FIELDS.includes(k) && !OPTIONAL.includes(k) && !FORMER.includes(k)) bad(`${k} not of the shape`)
  for (const k of FIELDS) if (typeof e[k] !== 'string') bad(`${k} not a string`)
  if (!STEP.test(e.step)) bad('step not a label with its pointer where it has one, <label>[ <pointer>]')
  if (!ISO.test(e.time) || Number.isNaN(Date.parse(e.time))) bad('time not an ISO time')
  if (!EVENTS.includes(e.event)) bad(`event not ${EVENTS.join(', ')}`)
  if (!ACTORS.includes(e.by)) bad(`by not ${ACTORS.join(', ')}`)
  if (keys.includes('with') && !WITH.includes(e.with)) bad(`with not ${WITH.join(', ')}`)
  if (e.event === 'failed' && !e.note.trim()) bad('a failure without its note')
  if (e.event === 'checkpoint' && !keys.includes('outcome')) bad(`a checkpoint without its outcome (${CHECKPOINTS.join(', ')})`)
  if (keys.includes('outcome') && !['done', 'checkpoint'].includes(e.event)) bad('an outcome on a done, an evaluation\'s, or a checkpoint only')
  if (keys.includes('outcome') && e.event === 'done' && !OUTCOMES.includes(e.outcome)) bad(`a done's outcome not ${OUTCOMES.join(', ')}`)
  if (keys.includes('outcome') && e.event === 'checkpoint' && !CHECKPOINTS.includes(e.outcome)) bad(`a checkpoint's outcome not ${CHECKPOINTS.join(', ')}`)
  if (keys.includes('signedOff') && typeof e.signedOff !== 'boolean') bad('signedOff not true or false')
  if (keys.includes('signedOff') && e.event !== 'done') bad('signedOff on a done only, an old commit line\'s')
  return e
}

export function parseLog (text, name = 'steps.jsonl') {
  if (!text) return []
  if (!text.endsWith('\n')) throw new Error(`${name}: its last line unended`)
  return text.slice(0, -1).split('\n').map((l, k) => {
    try { return checkEvent(JSON.parse(l)) } catch (err) { throw new Error(`${name}:${k + 1}: ${err.message}`, { cause: err }) }
  })
}

export const readLog = file => existsSync(file) ? parseLog(readFileSync(file, 'utf8'), file) : []

// The log's entries as written, not checked again: their shape checked once,
// where they enter (append), and by cpi/task/check, its job.
export function parseEntries (text, name = 'steps.jsonl') {
  if (!text) return []
  if (!text.endsWith('\n')) throw new Error(`${name}: its last line unended`)
  return text.slice(0, -1).split('\n').map((l, k) => {
    try { return JSON.parse(l) } catch (err) { throw new Error(`${name}:${k + 1}: not a JSON line, ${err.message}`, { cause: err }) }
  })
}

export const readEntries = file => existsSync(file) ? parseEntries(readFileSync(file, 'utf8'), file) : []

export function append (file, event) {
  const e = checkEvent({ time: new Date().toISOString(), ...event })
  if (FORMER.some(k => k in e)) throw new Error(`not a step log entry to append (${FORMER.join(', ')} no longer written): ${JSON.stringify(e)}`)
  if (existsSync(file)) {
    const text = readFileSync(file, 'utf8')
    if (text && !text.endsWith('\n')) throw new Error(`${file}: its last line unended`)
  }
  const line = JSON.stringify(Object.fromEntries(ORDER.filter(k => e[k] !== undefined).map(k => [k, e[k]])))
  appendFileSync(file, line + '\n')
  return line
}

// An entry naming a line: by its label with its pointer, every line alike.
const names = (line, e) => e.step === named(line)

// The line a failure's evaluation at index stands for: the nearest line
// above it with its pointer's label, null if none; the line at index itself
// when not an evaluation.
export function failedOf (list, index) {
  const line = list[index]
  if (!line) return null
  if (!isEvaluation(line)) return line
  return list.slice(0, index).findLast(l => l.label === line.pointer) ?? null
}

// The lines a commit line at index closes: each line before it, back to the
// commit line above it, or the list's start.
export function closedBy (list, index) {
  const above = list.slice(0, index).findLastIndex(isCommit)
  return list.slice(above + 1, index)
}

export function closing (list, w) {
  // a failure, or a halt, the position's: its evaluation next, no commit
  // line; a sign-off awaited closed as it is
  const line = w.failed || w.halted ? null : list[w.index + 1]
  if (!line || !isCommit(line)) return null
  const closed = closedBy(list, w.index + 1)
  return { line, closed, ending: closed.length ? w.ended.get(closed.at(-1).position - 1) ?? null : null }
}

// The position's own state, and the step under way: the position, or the
// next once it has ended (a failure's or a halt's evaluation once added
// after it).
function stateOf (list, index, ended, signed) {
  const ending = index >= 0 ? ended.get(index) : null
  const open = index >= 0 && signs(list[index]) && !signed.has(index) && ending.event === 'done'
  const failed = ending?.event === 'failed'
  const halted = ending?.outcome === 'halt'
  const after = list[index + 1] ?? null
  const ahead = failed || halted ? after && isEvaluation(after) : !open && after
  return { open, failed, halted, next: open ? list[index] : after, underway: index < 0 ? -1 : ahead ? index + 1 : index }
}

export function walk (list, events) {
  let index = -1
  // each line's ending entry, by its index (done, signed-off, failed,
  // skipped); the lines a signed-off is placed on
  const ended = new Map()
  const signed = new Set()
  const placed = []
  for (const e of events) {
    // the researcher's run, the one entry not placed
    if (e.by === 'researcher') { placed.push(null); continue }
    // down first, from the position (from the line below a halt), then the
    // nearest above it
    const from = index < 0 ? 0 : ended.get(index).outcome === 'halt' ? index + 1 : index
    const down = list.findIndex((l, j) => j >= from && names(l, e))
    const above = down < 0 ? list.findLastIndex((l, j) => j < index && names(l, e)) : -1
    if (down < 0 && above < 0) {
      // a label that is no line: with the step under way, nothing changed
      const u = stateOf(list, index, ended, signed).underway
      placed.push(u < 0 ? null : { index: u, how: 'under way' })
      continue
    }
    const at = down >= 0 ? down : above
    placed.push({ index: at, how: down >= 0 ? 'down' : 'above' })
    // a checkpoint on its line, neither the position nor a state changed
    if (e.event === 'checkpoint') continue
    if (down >= 0) index = at
    ended.set(at, e)
    if (e.event === 'signed-off') signed.add(at)
  }
  const { underway, ...state } = stateOf(list, index, ended, signed)
  return {
    position: index >= 0 ? list[index] : null,
    index,
    ...state,
    last: events.at(-1) ?? null,
    underway: underway < 0 ? null : list[underway],
    ended,
    placed
  }
}

// The route a failed line carries, none, the line itself again; a route
// clause the report cannot read not read, the report never refusing.
function routeIn (line) {
  // catch: a clause not of the notation, cpi/task/check's to say
  try { return routeOf(line) ?? [line.label] } catch { return [] }
}

// The report's cases, each its line's (CASES; lib/README.md, "The report").
export const CASES = ['unsigned', 'unchecked', 'unevaluated', 'late', 'unrouted', 'handover']
const CLOUD = 'cloud'

export function report (list, events, { tool = [], lines = null } = {}) {
  const w = walk(list, events)
  // each line's entries, as placed, by its index
  const on = list.map(() => [])
  for (const [k, p] of w.placed.entries()) if (p) on[p.index].push({ e: events[k], how: p.how })
  const states = j => on[j].filter(x => x.how !== 'under way').map(x => x.e)
  const within = new Set((lines ?? list.slice(0, w.index + 1)).map(l => l.position - 1))
  const cases = []
  const add = (kind, j, said) => { if (within.has(j)) cases.push({ case: kind, step: named(list[j]), position: j + 1, said: `${named(list[j])}: ${said}` }) }
  for (const [j, line] of list.entries()) {
    const own = states(j)
    if (line.directive !== 'N/A' && signs(line) && !own.some(e => e.event === 'signed-off')) add('unsigned', j, 'a review, no signed-off')
    if (line.directive === 'C' && !isEvaluation(line) && !on[j].some(x => x.how !== 'under way' && x.e.event === 'checkpoint')) add('unchecked', j, 'a C line, no checkpoint with the collaborator')
    if (own.some(e => e.event === 'failed') && !list.some((l, k) => k > j && isEvaluation(l) && failedOf(list, k) === line)) add('unevaluated', j, 'failed, no evaluation after it')
    if (!isEvaluation(line)) continue
    const routed = e => e.event === 'done' && e.outcome === 'route'
    if (on[j].some(x => x.how === 'above' && routed(x.e))) add('late', j, 'its evaluation logged after an entry on a line below it, its route\'s')
    if (!own.some(routed)) continue
    const failed = failedOf(list, j)
    const route = failed ? routeIn(failed) : []
    const after = list.slice(j + 1)
    const missing = route.filter(i => !/^item /.test(i) && !after.some(l => i === COMMIT ? isCommit(l) : l.label === i))
    if (missing.length) add('unrouted', j, `its route's ${missing.join(', ')} not in the list after it`)
  }
  // the tool log's cloud lines while local is in hand, after a handover
  const handovers = list.flatMap((l, j) => isCommit(l) && list[j + 1] && list[j + 1].side !== l.side && w.ended.get(j) ? [{ j, to: list[j + 1].side, time: Date.parse(w.ended.get(j).time) }] : []).sort((a, b) => a.time - b.time)
  const cloudOnly = step => list.some(l => named(l) === step) && list.every(l => named(l) !== step || l.side === CLOUD)
  for (const [k, h] of handovers.entries()) {
    if (h.to === CLOUD) continue
    const back = handovers.slice(k + 1).find(b => b.to === CLOUD)?.time ?? Infinity
    const cloud = tool.filter(t => Date.parse(t.time) > h.time && Date.parse(t.time) < back && t.task_step !== null && cloudOnly(t.task_step))
    if (cloud.length) add('handover', h.j, `${cloud.length} cloud tool-log ${cloud.length === 1 ? 'line' : 'lines'} after its handover to local, the first ${cloud[0].event} (${cloud[0].task_step})`)
  }
  return cases
}
