// A task's steps measured, from its layer's logs while the layer is there
// (lib/README.md): per step, the time spent,
// from the step log's times (steps.jsonl); its tool runs, from the tool log
// (log.jsonl, action.js's), their count and ms; its failures, the step
// log's failed entries and the runs not ok. Only action.js writes
// log.jsonl: a step run by another script has no runs here, its time only
// its span. A failure throws, the why its message.
//   LEVELS               the tool log's levels
//   checkEntry(entry)    a tool log entry, as it is; throws unless of its
//                        shape: { time, task_step, level, event, line }, ms
//                        beside them on a step's and on an answered entry;
//                        task_step a step, a line's label with its pointer
//                        where it has one (the step log's step), or null
//   parseToolLog(text, name = 'log.jsonl') -> [entry, ...], each checked; []
//                        for an empty text
//   runsOf(entries)      the tool runs: [{ step, target, outcome, exit, ok,
//                        ms, time }, ...], a run its one answered entry
//                        (<protocol>.<action>.answered, the boundary's,
//                        written whatever the level kept: its target and
//                        arguments, its outcome, ok, not ok or refused, its
//                        exit code, and its ms, the run's own time, from
//                        action.js's start to its answer; an answered entry
//                        without ms, a log written before action.js gave
//                        it, its run's ms 0); the other entries not read;
//                        step its task_step, null for a run with no step
//                        (cpi/task/next, the dispatcher's, run between steps, and
//                        action.js's own refusals before a step was taken);
//                        ok the outcome ok, a refusal not
//   measureOf(list, events, runs) -> { steps, between, total }: steps an
//                        entry for every step logged (steps.jsonl) or
//                        carrying a run, in the list's order (one the list
//                        does not have after, as given), an entry counted
//                        for the line the walk places it on (walk's
//                        placed), one whose label is no line for the step
//                        under way, one not placed (the researcher's run,
//                        or no step under way yet) for its own label: { step, group,
//                        directive, timeMs, runs, runsMs, failed, runsNotOk
//                        }, step the line's label, its pointer aside (an
//                        evaluation's evaluate, a commit line's commit),
//                        group its first line's number's first part where
//                        it has one (a plan's item, 9.<m>, under 9), else
//                        null, timeMs the time from the entry before each
//                        of its entries to that entry, summed (its first
//                        entry's from the one before it, the log's first
//                        none), failed its failed entries, runsNotOk its
//                        runs not ok; between the runs with no step
//                        (task_step null), { runs, runsMs, runsNotOk }; total over the log, {
//                        from, to, timeMs, runs, runsMs, failed, runsNotOk }
import { STEP, walk } from './steps.js'

export const LEVELS = ['error', 'warn', 'info', 'verbose', 'debug']
const FIELDS = ['time', 'task_step', 'level', 'event', 'line']
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/
// An answered entry's line: <target> [args]: <outcome>, exit <code>; <message>
const ANSWERED = /^(.*?): (ok|not ok|refused), exit (\d+);/
const SUFFIX = '.answered'

export function checkEntry (e) {
  const bad = why => { throw new Error(`not a tool log entry (${why}): ${JSON.stringify(e)}`) }
  if (!e || typeof e !== 'object' || Array.isArray(e)) bad('not an object')
  const keys = Object.keys(e)
  for (const k of FIELDS) if (!keys.includes(k)) bad(`no ${k}`)
  for (const k of keys) if (!FIELDS.includes(k) && k !== 'ms') bad(`${k} not of the shape`)
  for (const k of ['time', 'level', 'event', 'line']) if (typeof e[k] !== 'string') bad(`${k} not a string`)
  if (!ISO.test(e.time) || Number.isNaN(Date.parse(e.time))) bad('time not an ISO time')
  if (e.task_step !== null && !(typeof e.task_step === 'string' && STEP.test(e.task_step))) bad('task_step not a label with its pointer where it has one, a string, nor null')
  if (!LEVELS.includes(e.level)) bad(`level not ${LEVELS.join(', ')}`)
  if (keys.includes('ms') && !(Number.isInteger(e.ms) && e.ms >= 0)) bad('ms not a whole number, 0 or more')
  return e
}

export function parseToolLog (text, name = 'log.jsonl') {
  if (!text) return []
  if (!text.endsWith('\n')) throw new Error(`${name}: its last line unended`)
  return text.slice(0, -1).split('\n').map((l, k) => {
    try { return checkEntry(JSON.parse(l)) } catch (err) { throw new Error(`${name}:${k + 1}: ${err.message}`, { cause: err }) }
  })
}

// A run its answered entry alone, its ms there: a run cut short, no
// answered entry, no run, its entries counting in none.
export function runsOf (entries) {
  const runs = []
  for (const [k, e] of entries.entries()) {
    if (!e.event.endsWith(SUFFIX) && e.event !== SUFFIX.slice(1)) continue
    const m = ANSWERED.exec(e.line)
    if (!m) throw new Error(`entry ${k + 1}: an answered entry not of the boundary's line (<target>: <outcome>, exit <code>; ...): ${e.line}`)
    runs.push({ step: e.task_step, target: m[1], outcome: m[2], exit: Number(m[3]), ok: m[2] === 'ok', ms: e.ms ?? 0, time: e.time })
  }
  return runs
}

// A step by its label, its pointer aside.
const labelOf = step => step.split(' ')[0]
const blank = (step, line) => ({ step, group: line?.number?.split('.')[0] ?? null, directive: line?.directive ?? null, timeMs: 0, runs: 0, runsMs: 0, failed: 0, runsNotOk: 0 })

export function measureOf (list, events, runs = []) {
  const by = new Map()
  const entryOf = step => {
    if (!by.has(step)) by.set(step, blank(step, list.find(l => l.label === step)))
    return by.get(step)
  }
  // each entry's line, as the walk places it; one not placed, its own label
  const { placed } = walk(list, events)
  for (const [k, e] of events.entries()) {
    const s = entryOf(placed[k] ? list[placed[k].index].label : labelOf(e.step))
    if (k > 0) s.timeMs += Date.parse(e.time) - Date.parse(events[k - 1].time)
    if (e.event === 'failed') s.failed++
  }
  const between = { runs: 0, runsMs: 0, runsNotOk: 0 }
  for (const r of runs) {
    const s = r.step === null ? between : entryOf(labelOf(r.step))
    s.runs++
    s.runsMs += r.ms
    if (!r.ok) s.runsNotOk++
  }
  // the list's order, a step by its first line; one it does not have after
  const order = s => { const k = list.findIndex(l => l.label === s.step); return k < 0 ? list.length : k }
  const steps = [...by.values()].map((s, k) => ({ s, k })).sort((a, b) => order(a.s) - order(b.s) || a.k - b.k).map(({ s }) => s)
  const sum = f => steps.reduce((n, s) => n + s[f], 0) + (between[f] ?? 0)
  const from = events[0]?.time ?? null
  const to = events.at(-1)?.time ?? null
  return {
    steps,
    between,
    total: { from, to, timeMs: from ? Date.parse(to) - Date.parse(from) : 0, runs: sum('runs'), runsMs: sum('runsMs'), failed: sum('failed'), runsNotOk: sum('runsNotOk') }
  }
}
