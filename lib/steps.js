// A task's step list and its step log, read and walked together (the
// module's README.md, "List and log"). The list: a task's steps.md (or the
// template's), a line a step, the lines before the page's first `## `
// section: `- [<directive> <side>] <title>: <what> (<action>)`, numbered
// where the number means something, `- <n>. [...] ...` or `- 9.<n>. [...]
// ...`. A line's identity its position among the list's lines, counted
// from 1; its number where it has one. The log: steps.jsonl, a JSON line an
// entry, append only: { time, event, step, by, note }, an unnumbered line's
// entry naming it by its position, line, in place of step (line may be given
// beside a step too, then its line's); the headline fields beside them:
// with, outcome, signedOff. The format checked at each read and at append;
// a failure throws, the why its message.
//   parseLine(text, position) -> { position, id, directive, side, title,
//     what, action, text }, id the line's number (a string) or null
//   parseList(text) -> [line, ...]
//   readList(file) -> parseList of the file
//   named(line) -> its number, or line <position>
//   signs(line) -> whether it ends on the reviewer's sign-off (5, 11, a 9.n)
//   checkEvent(event) -> the event, as it is; throws unless of the log's
//     shape: its events (EVENTS), actors (ACTORS), fields (FIELDS, OPTIONAL);
//     with on a signed-off only, one of WITH; a failed with its note; a
//     checkpoint with its outcome, one of CHECKPOINTS (approved, decided);
//     an outcome on a done (one of OUTCOMES) or a checkpoint only;
//     signedOff a boolean, on a done only
//   parseLog(text, name = 'steps.jsonl') -> [event, ...], each checked; []
//     for an empty text
//   readLog(file) -> parseLog of the file; [] when there is no file
//   append(file, event) -> the line appended; the event checked first, time
//     now when not given; nothing before it rewritten
//   walk(list, events) -> { position, index, open, failed, halted, last,
//     next, ended }: where the list stands, placing each entry, judging
//     none (the list and its validity the task leader's). An entry placed
//     at the first line naming it from the position down (a route repeats
//     numbers; execution goes only down the list); one naming no line at or
//     below the position not placed, thrown, the one throw. Placing
//     nothing: a checkpoint, the researcher's run. position the line last
//     placed (null before any), index its place in the list (-1 before
//     any), ended each line's ending entry, the last placed on it, by its
//     index (a Map); the position's own state: open, a sign-off step whose
//     ending entry is a done (its signed-off awaited), failed, a failed,
//     halted, an evaluation's halt; last the log's last entry; next the
//     line to run next: the open one, else the list's line after the
//     position (null past the end)
//   EVALUATE, isEvaluation(line)  a failure's evaluation line, unnumbered,
//     titled Evaluate failure: `- [C <side>] Evaluate failure: <line>'s
//     failure; resume, route or halt (the task leader with the
//     collaborator)`; its entry a done with its outcome, one of OUTCOMES
//     (resume, route, halt)
//   evaluationLine(failed)  that line's text for a failed line
//   failedOf(list, index)  the line an evaluation at index stands for:
//     back past the evaluation lines, the line failed
//   COMMIT, isCommit(line)  a commit line: unnumbered, titled Commit
//   closedBy(list, index)  the line a commit line at index closes, named by
//     its text's `<line>'s point`, the nearest such line above it; or null
//   closing(list, w)  the walk w's next line a commit line: { line, closed,
//     ending, signedOff }, the line it closes, that line's ending entry, and
//     whether it was its signed-off (the commit line's done's signedOff,
//     written by its writer, commit.js); else null (a sign-off awaited, a
//     failure or a halt the position's state included)
// Kept open for more: an entry's fields (OPTIONAL), its events (EVENTS), its
// actors (ACTORS) and each outcome set (OUTCOMES, CHECKPOINTS) a list here.
import { readFileSync, existsSync, appendFileSync } from 'bare-fs'

export const DIRECTIVES = ['C', 'A', 'N/A']
export const SIDES = ['cloud', 'local']
export const EVENTS = ['done', 'skipped', 'signed-off', 'failed', 'checkpoint']
export const ACTORS = ['task-leader', 'implementer', 'reviewer', 'digester', 'researcher']
// An entry's fields: those every entry has, in the order written, and how
// it names its line (step, line: one at least).
export const FIELDS = ['time', 'event', 'by', 'note']
export const OPTIONAL = ['step', 'line', 'with', 'outcome', 'signedOff']
// Each outcome set its own: an evaluation's done (OUTCOMES), a checkpoint's
// (CHECKPOINTS).
export const OUTCOMES = ['resume', 'route', 'halt']
export const CHECKPOINTS = ['approved', 'decided']
// Who a signed-off is settled with, beside the task leader logging it.
export const WITH = ['collaborator']
const ORDER = ['time', 'event', 'step', 'line', 'by', 'with', 'outcome', 'signedOff', 'note']

const ID = /^(?:\d+|9\.\d+)$/
const LINE = /^- (?:(\d+|9\.\d+)\. )?\[([^\s\]]+) ([^\s\]]+)\] ([^:]+): (.+) \(([^()]+)\)$/
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/

export const named = line => line.id ?? `line ${line.position}`

export const EVALUATE = 'Evaluate failure'
export const isEvaluation = line => !line.id && line.title === EVALUATE
export const evaluationLine = failed => `- [C ${failed.side}] ${EVALUATE}: ${named(failed)}'s failure; resume, route or halt (the task leader with the collaborator)`

export const COMMIT = 'Commit'
export const isCommit = line => !line.id && line.title === COMMIT

// The steps that end on the reviewer's sign-off: the plan review, the
// closing review, each plan item; an unnumbered line never.
export const signs = line => line.id === '5' || line.id === '11' || /^9\.\d+$/.test(line.id ?? '')

export function parseLine (text, position) {
  const m = LINE.exec(text)
  if (!m) throw new Error(`line ${position}: not a step line: ${text}`)
  const [, id = null, directive, side, title, what, action] = m
  const name = id ?? `line ${position}`
  if (!DIRECTIVES.includes(directive)) throw new Error(`${name}: directive ${directive}, not ${DIRECTIVES.join(', ')}`)
  if (!SIDES.includes(side)) throw new Error(`${name}: side ${side}, not ${SIDES.join(', ')}`)
  return { position, id, directive, side, title: title.trim(), what: what.trim(), action: action.trim(), text }
}

// The list's lines: those beginning `- ` before the page's first `## `.
export const listLines = text => text.split(/\n## /)[0].split('\n').filter(l => l.startsWith('- '))

export const parseList = text => listLines(text).map((l, k) => parseLine(l, k + 1))

export const readList = file => parseList(readFileSync(file, 'utf8'))

const nameOf = e => e.step ?? `line ${e.line}`

export function checkEvent (e) {
  const bad = why => { throw new Error(`not a step log entry (${why}): ${JSON.stringify(e)}`) }
  if (!e || typeof e !== 'object' || Array.isArray(e)) bad('not an object')
  const keys = Object.keys(e)
  for (const k of FIELDS) if (!keys.includes(k)) bad(`no ${k}`)
  for (const k of keys) if (!FIELDS.includes(k) && !OPTIONAL.includes(k)) bad(`${k} not of the shape`)
  for (const k of FIELDS) if (typeof e[k] !== 'string') bad(`${k} not a string`)
  if (!keys.includes('step') && !keys.includes('line')) bad('no step nor line: the line it names')
  if (keys.includes('step') && typeof e.step !== 'string') bad('step not a string')
  if (keys.includes('step') && !ID.test(e.step)) bad('step not <n> or 9.<n>')
  if (keys.includes('line') && !(Number.isInteger(e.line) && e.line > 0)) bad('line not a position, 1 or more')
  if (!ISO.test(e.time) || Number.isNaN(Date.parse(e.time))) bad('time not an ISO time')
  if (!EVENTS.includes(e.event)) bad(`event not ${EVENTS.join(', ')}`)
  if (!ACTORS.includes(e.by)) bad(`by not ${ACTORS.join(', ')}`)
  if (keys.includes('with') && e.event !== 'signed-off') bad('with on a signed-off only')
  if (keys.includes('with') && !WITH.includes(e.with)) bad(`with not ${WITH.join(', ')}`)
  if (e.event === 'failed' && !e.note.trim()) bad('a failure without its note')
  if (e.event === 'checkpoint' && !keys.includes('outcome')) bad(`a checkpoint without its outcome (${CHECKPOINTS.join(', ')})`)
  if (keys.includes('outcome') && !['done', 'checkpoint'].includes(e.event)) bad('an outcome on a done, an evaluation\'s, or a checkpoint only')
  if (keys.includes('outcome') && e.event === 'done' && !OUTCOMES.includes(e.outcome)) bad(`a done's outcome not ${OUTCOMES.join(', ')}`)
  if (keys.includes('outcome') && e.event === 'checkpoint' && !CHECKPOINTS.includes(e.outcome)) bad(`a checkpoint's outcome not ${CHECKPOINTS.join(', ')}`)
  if (keys.includes('signedOff') && typeof e.signedOff !== 'boolean') bad('signedOff not true or false')
  if (keys.includes('signedOff') && e.event !== 'done') bad('signedOff on a done only, a commit line\'s')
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

export function append (file, event) {
  const e = checkEvent({ time: new Date().toISOString(), ...event })
  if (existsSync(file)) {
    const text = readFileSync(file, 'utf8')
    if (text && !text.endsWith('\n')) throw new Error(`${file}: its last line unended`)
  }
  const line = JSON.stringify(Object.fromEntries(ORDER.filter(k => e[k] !== undefined).map(k => [k, e[k]])))
  appendFileSync(file, line + '\n')
  return line
}

// An entry naming a line: a numbered line by its number (its position too,
// if given), an unnumbered one by its position alone.
const names = (line, e) => line.id ? e.step === line.id && (e.line === undefined || e.line === line.position) : e.step === undefined && e.line === line.position

// The line a failure's evaluation at index stands for: back past the
// evaluation lines; the line at index itself when not an evaluation.
export function failedOf (list, index) {
  let k = index
  while (k > 0 && list[k] && isEvaluation(list[k])) k--
  return list[k] ?? null
}

// The line a commit line at index closes: the one its text names, `<line>'s
// point`, the nearest such line above it; null if none.
export function closedBy (list, index) {
  const m = /^(\d+|9\.\d+|line \d+)'s point\b/.exec(list[index]?.what ?? '')
  if (!m) return null
  return list.slice(0, index).findLast(l => named(l) === m[1]) ?? null
}

export function closing (list, w) {
  // a sign-off awaited, or a failure's evaluation next: no commit line
  const line = w.open || w.failed || w.halted ? null : list[w.index + 1]
  if (!line || !isCommit(line)) return null
  const closed = closedBy(list, w.index + 1)
  if (!closed) return null
  const ending = w.ended.get(closed.position - 1) ?? null
  return { line, closed, ending, signedOff: ending?.event === 'signed-off' }
}

export function walk (list, events) {
  let index = -1
  // each line's ending entry, by its index (done, signed-off, failed,
  // skipped)
  const ended = new Map()
  for (const [k, e] of events.entries()) {
    // a checkpoint and the researcher's run place nothing
    if (e.event === 'checkpoint' || e.by === 'researcher') continue
    // placed at the first line naming it from the position down (a route
    // repeats numbers; execution goes only down the list)
    const found = list.findIndex((l, j) => j >= Math.max(index, 0) && names(l, e))
    if (found < 0) throw new Error(`entry ${k + 1} (${e.event} ${nameOf(e)}): names no line at or below the position, ${index >= 0 ? named(list[index]) : 'none yet'}; not placed`)
    index = found
    ended.set(index, e)
  }
  // the position's own state: its ending entry, the last placed
  const ending = index >= 0 ? ended.get(index) : null
  const open = index >= 0 && signs(list[index]) && ending.event === 'done'
  return {
    position: index >= 0 ? list[index] : null,
    index,
    open,
    failed: ending?.event === 'failed',
    halted: ending?.outcome === 'halt',
    last: events.at(-1) ?? null,
    next: open ? list[index] : list[index + 1] ?? null,
    ended
  }
}
