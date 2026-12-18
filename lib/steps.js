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
// beside them:
// with, outcome, signedOff. The format checked at each read and at append
// (parseLog, readLog: the scripts'); cpi/task's reads not
// checking again (parseEntries, readEntries); a failure throws, the why its
// message.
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
//     entry; with on a
//     signed-off only, one of WITH; a failed with its note; a checkpoint
//     with its outcome, one of CHECKPOINTS (approved, decided); an outcome
//     on a done (one of OUTCOMES) or a checkpoint only; signedOff a
//     boolean, on a done only
//   parseLog(text, name = 'steps.jsonl') -> [event, ...], each checked; []
//     for an empty text
//   readLog(file) -> parseLog of the file; [] when there is no file
//   parseEntries(text, name = 'steps.jsonl') -> [entry, ...], each a JSON
//     line as written, its shape not checked again (checked once, at
//     append; cpi/task/check its own); [] for an empty text; a line not
//     JSON, or the last unended, thrown
//   readEntries(file) -> parseEntries of the file; [] when there is no file
//   append(file, event) -> the line appended; the event checked first, time
//     now when not given; nothing before it rewritten
//   walk(list, events) -> { position, index, open, failed, halted, last,
//     next, ended }: where the list stands, placing each entry, judging
//     none (the list and its validity the task leader's). An entry placed
//     at the first line naming it from the position down (labels repeat;
//     execution goes only down the list), from the line below it when the
//     position is halted (a halt ends its line until a new evaluation is
//     added after it); one naming no line at or below the position not
//     placed, thrown, the one throw. Placing nothing: a
//     checkpoint, the researcher's run. position the line last placed (null
//     before any), index its place in the list (-1 before any), ended each
//     line's ending entry, the last placed on it, by its index (a Map); the
//     position's own state: open, a sign-off line whose ending entry is a
//     done (its signed-off awaited), failed, a failed, halted, an
//     evaluation's halt; last the log's last entry; next the line to run
//     next: the open one, else the list's line after the position (null
//     past the end)
//   walkOver(list, events) -> walk's, and unplaced: [{ n, entry }, ...], the
//     entries naming no line at or below the position, kept, not thrown (n
//     the entry's line in the log, from 1), the walk going on over them;
//     last the log's last entry not unplaced (a checkpoint's or the
//     researcher's run's still);
//     an out-of-order log an exception path apart (cpi/task's)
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
//   closing(list, w)  the walk w's next line a commit line: { line, closed,
//     ending, signedOff }, the lines it closes, the last one's ending entry
//     (its note the commit's when none is given), and whether it is signed
//     off: at least one closed line signs off and each that does ended on
//     its signed-off (the commit line's done's signedOff, written by its
//     writer, commit.js); else null (a sign-off awaited, a failure or a
//     halt the position's state included)
// Kept open for more: an entry's fields (OPTIONAL), its events (EVENTS), its
// actors (ACTORS) and each outcome set (OUTCOMES, CHECKPOINTS) a list here.
import { readFileSync, existsSync, appendFileSync } from 'bare-fs'

export const DIRECTIVES = ['C', 'A', 'N/A']
export const SIDES = ['cloud', 'local']
export const EVENTS = ['done', 'skipped', 'signed-off', 'failed', 'checkpoint']
export const ACTORS = ['task-leader', 'implementer', 'reviewer', 'digester', 'researcher']
// An entry's fields: those every entry has, step naming its line; those
// it may have.
export const FIELDS = ['time', 'event', 'step', 'by', 'note']
export const OPTIONAL = ['with', 'outcome', 'signedOff']
// Each outcome set its own: an evaluation's done (OUTCOMES), a checkpoint's
// (CHECKPOINTS).
export const OUTCOMES = ['resume', 'route', 'halt']
export const CHECKPOINTS = ['approved', 'decided']
// Who a signed-off is settled with, beside the task leader logging it.
export const WITH = ['collaborator']
const ORDER = ['time', 'event', 'step', 'by', 'with', 'outcome', 'signedOff', 'note']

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
  for (const k of keys) if (!FIELDS.includes(k) && !OPTIONAL.includes(k)) bad(`${k} not of the shape`)
  for (const k of FIELDS) if (typeof e[k] !== 'string') bad(`${k} not a string`)
  if (!STEP.test(e.step)) bad('step not a label with its pointer where it has one, <label>[ <pointer>]')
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
  // a sign-off awaited, or a failure's evaluation next: no commit line
  const line = w.open || w.failed || w.halted ? null : list[w.index + 1]
  if (!line || !isCommit(line)) return null
  const closed = closedBy(list, w.index + 1)
  const endingOf = l => w.ended.get(l.position - 1) ?? null
  const signing = closed.filter(signs)
  const signedOff = signing.length > 0 && signing.every(l => endingOf(l)?.event === 'signed-off')
  return { line, closed, ending: closed.length ? endingOf(closed.at(-1)) : null, signedOff }
}

export const walk = (list, events) => walking(list, events, (k, e, index) => {
  throw new Error(`entry ${k + 1} (${e.event} ${e.step}): names no line at or below the position, ${index >= 0 ? named(list[index]) : 'none yet'}; not placed`)
})

export function walkOver (list, events) {
  const unplaced = []
  const w = walking(list, events, (k, entry) => { unplaced.push({ n: k + 1, entry }) })
  // the last entry the log's last not unplaced: an entry out of order never
  // standing for where the list stands
  const out = new Set(unplaced.map(u => u.n - 1))
  return { ...w, last: events.findLast((e, k) => !out.has(k)) ?? null, unplaced }
}

// The walk itself; an entry it cannot place handed to notPlaced(k, entry,
// index), walk's throw, walkOver's kept.
function walking (list, events, notPlaced) {
  let index = -1
  // each line's ending entry, by its index (done, signed-off, failed,
  // skipped)
  const ended = new Map()
  for (const [k, e] of events.entries()) {
    // a checkpoint and the researcher's run place nothing
    if (e.event === 'checkpoint' || e.by === 'researcher') continue
    // placed at the first line naming it from the position down (labels
    // repeat; execution goes only down the list); a halt ends its line, the
    // search from the line below it
    const from = index < 0 ? 0 : ended.get(index).outcome === 'halt' ? index + 1 : index
    const found = list.findIndex((l, j) => j >= from && names(l, e))
    if (found < 0) { notPlaced(k, e, index); continue }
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
