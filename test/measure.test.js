// lib/measure.js and external/measure, cpi/measure: a stand-in layer's list
// (lines of the template's, stand-in.js), step log and tool log (log.jsonl,
// action.js's entries, task_step a label) measured per step, by its label,
// its pointer aside, its group its number's first part:
// the time spent from the step log's times, the tool runs (count, ms) from
// their answered entries, the failures (failed entries, runs not ok); a step
// with no runs; the runs with no step (task_step null) apart; a run cut
// short carrying nothing into the next; a layer with no log.jsonl; a tool
// log entry not of its shape refused. Removed after.
import test, { hook } from 'brittle'
import { readFileSync, rmSync } from 'bare-fs'
import { join } from 'bare-path'
import { measure, checkEntry, parseToolLog, runsOf, measureOf, parseList } from '../index.js'
import { layer, page, logText, standInExec, COPY } from './stand-in.js'

const line = label => COPY.find(l => l.includes(`] ${label}: `))
const LINES = [
  line('plan'),
  COPY[2],
  line('baseline'),
  '- [C cloud] evaluate baseline: baseline\'s failure; resume, route or halt (the task leader with the collaborator)',
  line('baseline'),
  line('module'),
  COPY[9]
]
// The step log: plan at 10:00, its commit 10:05, baseline failed 10:20, its
// evaluation 10:22 (route: baseline again), baseline done 10:30, module done
// 11:30 and signed off 11:40, its commit 11:45.
const T = m => new Date(Date.parse('2026-12-10T10:00:00.000Z') + m * 60000).toISOString()
const EVENTS = [
  { time: T(0), event: 'done', step: 'plan', by: 'task-leader', note: 'plan done' },
  { time: T(5), event: 'done', step: 'commit', by: 'task-leader', note: 'committed', signedOff: false },
  { time: T(20), event: 'failed', step: 'baseline', by: 'task-leader', note: 'its tests failed' },
  { time: T(22), event: 'done', step: 'evaluate baseline', by: 'task-leader', outcome: 'route', note: 'route: baseline again' },
  { time: T(30), event: 'done', step: 'baseline', by: 'task-leader', note: 'baseline done' },
  { time: T(90), event: 'done', step: 'module', by: 'implementer', note: 'module done' },
  { time: T(100), event: 'signed-off', step: 'module', by: 'reviewer', note: 'signed off' },
  { time: T(105), event: 'done', step: 'commit', by: 'task-leader', note: 'committed', signedOff: true }
]
// The tool log, as action.js writes it: a run's entries, a step's with its
// ms, then its one answered entry, its ms the run's own time.
const entry = (m, step, level, event, line, ms) => ({ time: T(m), task_step: step, level, event, line, ...(ms === undefined ? {} : { ms }) })
const RUNS = [
  entry(1, null, 'info', 'cpi.next.said', 'Next: line 2.'),
  entry(1, null, 'info', 'cpi.next.answered', 'cpi/next: ok, exit 0; Next: line 2.', 40),
  entry(10, 'baseline', 'info', 'bundle.test.full', 'The full set run.', 4000),
  entry(10, 'baseline', 'info', 'bundle.test.compare', 'Compared.', 500),
  entry(10, 'baseline', 'info', 'bundle.test.answered', 'bundle/test --full: not ok, exit 1; 2 units failed.', 5000),
  entry(25, 'baseline', 'info', 'bundle.test.full', 'The full set run.', 3000),
  entry(25, 'baseline', 'info', 'bundle.test.answered', 'bundle/test --full: ok, exit 0; every unit passed.', 3200),
  entry(26, 'baseline', 'info', 'bundle.nope.answered', 'bundle/nope: refused, exit 2; Refused: no such record, bundle/nope.', 30),
  entry(60, 'module', 'info', 'cpi.list/check.walk', 'The log walked.', 12),
  entry(60, 'module', 'info', 'cpi.list/check.answered', 'cpi/list/check: ok, exit 0; Well formed.', 50),
  entry(95, null, 'info', 'cpi.next.answered', 'cpi/next: not ok, exit 1; a log that does not walk.', 60)
]

const dirs = []

test('runs: a run its answered entry, its outcome and exit, its ms the run\'s own, there; task_step null kept', (t) => {
  const runs = runsOf(RUNS.map(checkEntry))
  t.is(runs.length, 6, 'six answered entries, six runs')
  t.alike(runs.map(r => [r.step, r.target, r.outcome, r.exit, r.ok, r.ms]), [
    [null, 'cpi/next', 'ok', 0, true, 40],
    ['baseline', 'bundle/test --full', 'not ok', 1, false, 5000],
    ['baseline', 'bundle/test --full', 'ok', 0, true, 3200],
    ['baseline', 'bundle/nope', 'refused', 2, false, 30],
    ['module', 'cpi/list/check', 'ok', 0, true, 50],
    [null, 'cpi/next', 'not ok', 1, false, 60]
  ], 'the step entries\' ms not read')
  t.is(runsOf([entry(1, 'baseline', 'info', 'bundle.test.answered', 'bundle/test: ok, exit 0; written before action.js gave ms.')])[0].ms, 0, 'an answered entry without ms, its run\'s 0')
  t.is(runsOf([entry(1, 'baseline', 'info', 'bundle.test.full', 'cut short', 99)]).length, 0, 'entries with no answered after them: no run')
})

test('runs: a run cut short on one step carries nothing into the next run of its action, on another step', (t) => {
  const runs = runsOf([
    entry(1, 'baseline', 'info', 'bundle.test.full', 'The full set run.', 9000),
    entry(50, 'module', 'info', 'bundle.test.full', 'The full set run.', 700),
    entry(50, 'module', 'info', 'bundle.test.answered', 'bundle/test --full: ok, exit 0; every unit passed.', 800)
  ])
  t.alike(runs.map(r => [r.step, r.ms]), [['module', 800]], 'one run, module\'s, its own ms; baseline\'s cut-short entries in none')
  const m = measureOf(parseList(page(LINES)), EVENTS, runs)
  t.alike([m.steps.find(s => s.step === 'baseline').runsMs, m.steps.find(s => s.step === 'module').runsMs], [0, 800])
})

test('measure: per step its time from the step log, its runs, its failures; a step with no runs; the runs between steps apart', (t) => {
  const m = measureOf(parseList(page(LINES)), EVENTS, runsOf(RUNS))
  t.alike(m.steps.map(s => s.step), ['plan', 'commit', 'baseline', 'evaluate', 'module'], 'the list\'s order, a step by its first line, by its label, its pointer aside')
  const of = step => m.steps.find(s => s.step === step)
  t.alike(of('plan'), { step: 'plan', group: '4', directive: 'C', timeMs: 0, runs: 0, runsMs: 0, failed: 0, runsNotOk: 0 }, 'the log\'s first entry: no time before it; no runs')
  t.alike(of('commit'), { step: 'commit', group: null, directive: 'A', timeMs: 10 * 60000, runs: 0, runsMs: 0, failed: 0, runsNotOk: 0 }, 'the commit lines, one step: no runs, their spans only, 5 and 5 min; unnumbered, no group')
  t.alike(of('baseline'), { step: 'baseline', group: '8', directive: 'A', timeMs: 23 * 60000, runs: 3, runsMs: 8230, failed: 1, runsNotOk: 2 }, 'its two lines, its failed and its done: 15 and 8 min; three runs, one not ok and one refused')
  t.alike(of('evaluate'), { step: 'evaluate', group: null, directive: 'C', timeMs: 2 * 60000, runs: 0, runsMs: 0, failed: 0, runsNotOk: 0 }, 'the failure\'s evaluation, a step of its own, by its label, its pointer aside')
  t.alike(of('module'), { step: 'module', group: '9', directive: 'C', timeMs: 70 * 60000, runs: 1, runsMs: 50, failed: 0, runsNotOk: 0 }, 'done then signed off: 60 and 10 min; a plan\'s item, 9.1, under 9')
  t.alike(m.between, { runs: 2, runsMs: 100, runsNotOk: 1 }, 'the dispatcher\'s runs, task_step null, in no step')
  t.alike(m.total, { from: T(0), to: T(105), timeMs: 105 * 60000, runs: 6, runsMs: 8380, failed: 1, runsNotOk: 3 })
})

test('measure: a step carrying runs but not yet logged, after the logged ones in the list\'s order; one the list does not have, last', (t) => {
  const m = measureOf(parseList(page(LINES)), EVENTS.slice(0, 2), [{ step: 'module', ok: true, ms: 3 }, { step: 'nowhere', ok: false, ms: 1 }])
  t.alike(m.steps.map(s => [s.step, s.timeMs, s.runs, s.runsNotOk]), [['plan', 0, 0, 0], ['commit', 300000, 0, 0], ['module', 0, 1, 0], ['nowhere', 0, 1, 1]], 'the time only at a logged entry')
  t.alike([m.steps.at(-1).group, m.steps.at(-1).directive], [null, null], 'not in the list: no group, no directive')
  t.alike(measureOf(parseList(page(LINES)), [], []).total, { from: null, to: null, timeMs: 0, runs: 0, runsMs: 0, failed: 0, runsNotOk: 0 }, 'an empty log')
})

test('the tool log: each entry of its shape, a bad one refused, named by its line', (t) => {
  t.is(parseToolLog(logText(RUNS)).length, RUNS.length)
  t.alike(parseToolLog(''), [])
  for (const [bad, why] of [
    [{ ...RUNS[2], task_step: 8 }, 'task_step a number'],
    [{ ...RUNS[2], task_step: '9.1' }, 'task_step a number, not a label'],
    [{ ...RUNS[2], task_step: 'Baseline' }, 'task_step not a label'],
    [{ ...RUNS[2], level: 'loud' }, 'an unknown level'],
    [{ ...RUNS[2], ms: -1 }, 'ms below 0'],
    [{ ...RUNS[2], extra: 1 }, 'a field not of the shape'],
    [{ ...RUNS[2], time: 'today' }, 'time not ISO']
  ]) t.exception(() => checkEntry(bad), /not a tool log entry/, why)
  t.exception(() => parseToolLog(logText(RUNS) + '{"time":1}\n'), /log\.jsonl:12: not a tool log entry/, 'named by its line')
  t.exception(() => parseToolLog('{}'), /last line unended/)
  t.exception(() => runsOf([entry(1, null, 'info', 'cpi.next.answered', 'no outcome here')]), /not of the boundary's line/, 'an answered entry not of its line')
})

test('cpi/measure: a stand-in layer measured, its logs as they were; nothing written', async (t) => {
  const dir = layer(LINES, EVENTS, { 'log.jsonl': logText(RUNS) })
  dirs.push(dir)
  const before = ['steps.md', 'steps.jsonl', 'log.jsonl'].map(f => readFileSync(join(dir, f), 'utf8')).join('')
  const exec = standInExec()
  const a = await measure(exec, { protocol: 'cpi', action: 'measure', uri: ['.'], args: [], flags: { at: dir } })
  t.is(a.message, `Measured: 5 steps, 105 min logged (${T(0)} to ${T(105)}); 6 tool runs, 8380 ms, 3 not ok; 1 failed entries. With no step (task_step null): 2 runs, 100 ms, 1 not ok.`)
  t.is(a.attachments[0].name, 'measure')
  t.is(a.attachments[0].value.toolLog, true)
  t.is(a.attachments[0].value.steps.find(s => s.step === 'baseline').runsNotOk, 2)
  t.is(['steps.md', 'steps.jsonl', 'log.jsonl'].map(f => readFileSync(join(dir, f), 'utf8')).join(''), before, 'its files as they were')
  t.alike(exec.entries.map(e => [e.level, e.event]), [['verbose', 'read'], ['verbose', 'runs'], ['info', 'measured']])
})

test('cpi/measure: a run on a step the list does not have, said', async (t) => {
  const dir = layer(LINES, EVENTS, { 'log.jsonl': logText([entry(50, 'nowhere', 'info', 'cpi.list/check.answered', 'cpi/list/check: ok, exit 0; Well formed.', 5)]) })
  dirs.push(dir)
  const a = await measure(standInExec(), { flags: { at: dir } })
  t.ok(a.message.endsWith(' Runs on steps the list does not have: nowhere.'), a.message)
  t.is(a.attachments[0].value.steps.at(-1).group, null)
})

test('cpi/measure: no log.jsonl, no tool runs, each step its span only, said', async (t) => {
  const dir = layer(LINES, EVENTS)
  dirs.push(dir)
  const a = await measure(standInExec(), { flags: { at: dir } })
  t.is(a.message, `Measured: 5 steps, 105 min logged (${T(0)} to ${T(105)}); 0 tool runs, 0 ms, 0 not ok; 1 failed entries. No log.jsonl in the layer: no tool runs recorded; each step's time its span only.`)
  t.is(a.attachments[0].value.toolLog, false)
  t.alike(a.attachments[0].value.steps.map(s => s.runs), [0, 0, 0, 0, 0])
})

test('cpi/measure: not a layer, or an entry naming no line at or below the position, thrown; a log once refused measured', async (t) => {
  const dir = layer(LINES, [EVENTS[2], EVENTS[0]])
  dirs.push(dir)
  await t.exception(measure(standInExec(), { flags: { at: dir } }), /entry 2 \(done plan\): names no line at or below the position, baseline/, 'an entry above the position')
  const once = layer(LINES, [EVENTS[2], EVENTS[5]])
  dirs.push(once)
  t.ok((await measure(standInExec(), { flags: { at: once } })).message.startsWith('Measured: 2 steps'), 'out of the list\'s order, placed: measured')
  await t.exception(measure(standInExec(), { flags: { at: join(dir, 'nowhere') } }), /neither a task's layer/)
})

hook('removed after', () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }) })
