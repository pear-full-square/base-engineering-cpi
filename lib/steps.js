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
// with, outcome, signedOff. A failure throws, the why its message.
//   parseLine(text, position) -> { position, id, directive, side, title,
//     what, action, text }, id the line's number (a string) or null
//   parseList(text) -> [line, ...]
//   readList(file) -> parseList of the file
//   named(line) -> its number, or line <position>
//   signs(line) -> whether it ends on the reviewer's sign-off (5, 11, a 9.n)
//   checkEvent(event) -> the event, as it is; throws unless of the log's
//     shape: its events (EVENTS), actors (ACTORS), fields (FIELDS, OPTIONAL);
//     signed-off by the reviewer, or by the task leader with the
//     collaborator (with, WITH; a C line, the walk's); checkpoint by the task
//     leader, its outcome one of CHECKPOINTS (approved, decided); a done's
//     outcome one of OUTCOMES (an evaluation's, the walk's); signedOff a
//     boolean on a done (a commit line's, the walk's); the researcher's a
//     done at 4 only
//   parseLog(text, name = 'steps.jsonl') -> [event, ...], each checked; []
//     for an empty text
//   readLog(file) -> parseLog of the file; [] when there is no file
//   append(file, event) -> the line appended; the event checked first, time
//     now when not given; nothing before it rewritten
//   walk(list, events) -> { position, index, open, failed, halted, last,
//     next, ended }:
//     each entry consuming the list's next line, naming it; position the
//     last line consumed (null before any), index its place in the list (-1
//     before any), open a sign-off step done, not yet signed off (failing
//     ends it), failed the last entry a failure, last the last entry, next
//     the line to run next: the open one, else the line after the position
//     (null past the end), halted the last entry a halt (an evaluation's
//     done, outcome halt), ended each line's ending entry by its index (its
//     done, signed-off, failed or skipped, a Map). After a failed, or a
//     halt, the next entry an evaluation's, else thrown: <line> failed
//     (halted): its evaluation next. Commits and routes lines like any other, a commit line's done
//     its signedOff, checked: true only if the line it closes (its text's
//     `<line>'s point`) ended on its signed-off. Consuming no line: a
//     checkpoint, on the position, a C line not an evaluation, after the
//     entry that ended it (its done, a sign-off step's signed-off), once,
//     before the next line; the researcher's done, on 4 not yet reached,
//     before 4's own. A signed-off with the collaborator on a C line only.
//   EVALUATE, isEvaluation(line)  a failure's evaluation line, unnumbered,
//     titled Evaluate failure: `- [C <side>] Evaluate failure: <line>'s
//     failure; resume, route or halt (the task leader with the
//     collaborator)`; its entry done with its outcome, one of OUTCOMES
//     (resume, route, halt), on no other line's done
//   evaluationLine(failed)  that line's text for a failed line
//   failedOf(list, index)  the line an evaluation at index stands for:
//     back past the evaluation lines, the line failed
//   COMMIT, isCommit(line)  a commit line: unnumbered, titled Commit
//   closedBy(list, index)  the line a commit line at index closes, named by
//     its text's `<line>'s point`, the nearest such line above it; or null
//   closing(list, w)  the walk w's next line a commit line: { line, closed,
//     ending, signedOff }, the line it closes, that line's ending entry, and
//     whether it was its signed-off (its done's signedOff); else null (a
//     sign-off awaited, a failure or a halt the last entry included)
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

// The steps that end on the reviewer's sign-off: the plan review, the
// closing review, each plan item; an unnumbered line never.
export const EVALUATE = 'Evaluate failure'
export const isEvaluation = line => !line.id && line.title === EVALUATE
export const evaluationLine = failed => `- [C ${failed.side}] ${EVALUATE}: ${named(failed)}'s failure; resume, route or halt (the task leader with the collaborator)`

export const COMMIT = 'Commit'
export const isCommit = line => !line.id && line.title === COMMIT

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

const nameOf = e => e.step ?? (e.line !== undefined ? `line ${e.line}` : '?')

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
  if (e.event === 'signed-off' && !keys.includes('with') && e.by !== 'reviewer') bad('signed off by the reviewer, or by the task leader with the collaborator')
  if (e.event === 'signed-off' && keys.includes('with') && e.by !== 'task-leader') bad('signed off with the collaborator by the task leader only')
  if (e.event === 'failed' && !e.note.trim()) bad('a failure without its note')
  if (e.event === 'checkpoint' && e.by !== 'task-leader') bad('a checkpoint by the task leader only')
  if (e.event === 'checkpoint' && !keys.includes('outcome')) bad(`a checkpoint without its outcome (${CHECKPOINTS.join(', ')})`)
  if (keys.includes('outcome') && !['done', 'checkpoint'].includes(e.event)) bad('an outcome on a done, an evaluation\'s, or a checkpoint only')
  if (keys.includes('outcome') && e.event === 'done' && !OUTCOMES.includes(e.outcome)) bad(`a done's outcome not ${OUTCOMES.join(', ')}`)
  if (keys.includes('outcome') && e.event === 'checkpoint' && !CHECKPOINTS.includes(e.outcome)) bad(`a checkpoint's outcome not ${CHECKPOINTS.join(', ')}`)
  if (keys.includes('signedOff') && typeof e.signedOff !== 'boolean') bad('signedOff not true or false')
  if (keys.includes('signedOff') && e.event !== 'done') bad('signedOff on a done only, a commit line\'s')
  if (e.by === 'researcher' && !(e.event === 'done' && e.step === '4')) bad('the researcher\'s a done at 4 only, its run')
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
  let open = false
  // the last entry a failure, or an evaluation's halt: an evaluation next
  let held = null
  // each line's ending entry, by its index (done, signed-off, failed,
  // skipped); whether the position has its checkpoint
  const ended = new Map()
  let checked = false
  for (const [k, e] of events.entries()) {
    const at = `entry ${k + 1} (${e.event} ${nameOf(e)})`
    if (e.event === 'checkpoint') {
      // a C line's checkpoint: on the position, after its ending entry
      // (not a failure), once, before the next line; it consumes no line
      const line = list[index]
      if (!line || !names(line, e)) throw new Error(`${at}: a checkpoint on the line in hand only${line ? `, ${named(line)}` : ', none yet'}`)
      if (open) throw new Error(`${at}: ${named(line)} awaits its sign-off; its checkpoint after it`)
      if (line.directive !== 'C') throw new Error(`${at}: ${named(line)} is ${line.directive}; a checkpoint on a C line only`)
      if (isEvaluation(line)) throw new Error(`${at}: ${named(line)} a failure's evaluation, its outcome its done's; no checkpoint`)
      if (!['done', 'signed-off'].includes(ended.get(index)?.event)) throw new Error(`${at}: ${named(line)} ended on its ${ended.get(index)?.event}; a checkpoint after its done or its sign-off`)
      if (checked) throw new Error(`${at}: ${named(line)} has its checkpoint already`)
      checked = true
      continue
    }
    if (e.by === 'researcher') {
      // the researcher's run at 4, before 4's own entry; it consumes no line
      const line = list[index + 1]
      if (open || held || !line || line.id !== '4' || !names(line, e)) throw new Error(`${at}: the researcher's run on 4, the list's next line, only`)
      if (line.directive === 'N/A') throw new Error(`${at}: 4 is N/A; no researcher's run`)
      continue
    }
    if (open) {
      // A sign-off step done: done again (a review cycle's fix), signed
      // off, closing it, or failed, ending it.
      if (!names(list[index], e) || !['done', 'signed-off', 'failed'].includes(e.event)) throw new Error(`${at}: ${named(list[index])} awaits its sign-off`)
      if (e.with !== undefined && list[index].directive !== 'C') throw new Error(`${at}: ${named(list[index])} is ${list[index].directive}; signed off with the collaborator on a C line only`)
      ended.set(index, e)
      if (e.event !== 'done') open = false
      held = e.event === 'failed' ? 'failed' : null
      continue
    }
    if (e.step === '18') throw new Error(`${at}: 18, the clear, is not logged`)
    const line = list[index + 1]
    if (!line) throw new Error(`${at}: past the list's end`)
    // after a failure, or a halt, an evaluation the only way on
    if (held && !isEvaluation(line)) throw new Error(`${at}: ${named(failedOf(list, index))} ${held}: its evaluation next`)
    if (!names(line, e)) throw new Error(`${at}: the list's next line is ${named(line)}${line.id ? '' : ', an entry naming it by its position, line'}`)
    if ((line.directive === 'N/A') !== (e.event === 'skipped')) throw new Error(`${at}: ${named(line)} is ${line.directive}; an N/A line is skipped, only it`)
    if (e.outcome !== undefined && !isEvaluation(line)) throw new Error(`${at}: ${named(line)} not a failure's evaluation, no outcome`)
    if (isEvaluation(line) && e.event === 'done' && e.outcome === undefined) throw new Error(`${at}: ${named(line)} a failure's evaluation, its done with its outcome (${OUTCOMES.join(', ')})`)
    if (e.event === 'signed-off' && !(line.id === '5' || line.id === '11')) throw new Error(`${at}: ${signs(line) ? `${named(line)} signed off before it is done` : `${named(line)} not a step signed off`}`)
    if (e.with !== undefined && line.directive !== 'C') throw new Error(`${at}: ${named(line)} is ${line.directive}; signed off with the collaborator on a C line only`)
    // a commit line's done says whether the line it closes ended on its
    // sign-off; signedOff on no other line
    if (e.signedOff !== undefined && !isCommit(line)) throw new Error(`${at}: ${named(line)} not a commit line, no signedOff`)
    if (isCommit(line) && e.event === 'done') {
      const c = closing(list, { index, ended })
      if (!c) throw new Error(`${at}: ${named(line)} a commit line naming no line above it (\`<line>'s point\`)`)
      const { closed, signedOff } = c
      if (e.signedOff === undefined) throw new Error(`${at}: ${named(line)} a commit line, its done saying signedOff (${named(closed)} ${signedOff ? 'signed off' : 'not signed off'})`)
      if (e.signedOff !== signedOff) throw new Error(`${at}: ${named(line)} signedOff ${e.signedOff}, but ${named(closed)} ${signedOff ? 'ended on its sign-off' : 'did not end on a sign-off'}`)
    }
    index++
    ended.set(index, e)
    checked = false
    if (e.event === 'done' && signs(line)) open = true
    held = e.event === 'failed' ? 'failed' : e.outcome === 'halt' ? 'halted' : null
  }
  const last = events.at(-1) ?? null
  return {
    position: index >= 0 ? list[index] : null,
    index,
    open,
    failed: last?.event === 'failed',
    halted: last?.outcome === 'halt',
    last,
    next: open ? list[index] : list[index + 1] ?? null,
    ended
  }
}
