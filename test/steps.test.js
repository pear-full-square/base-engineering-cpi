// lib/steps.js: a stand-in list (numbered lines and unnumbered commit lines,
// N/A lines, a side change) parsed, logs walked with it (the position and
// the next line at several points), entries of the log's shape checked, the
// log appended to only; this task's own list and log in today's format read
// as they are (only numbered lines, every entry a step); the headline log's
// entries (with, checkpoint, signedOff, the researcher) accepted where
// allowed, refused elsewhere. Brought over from CPI's
// scripts/test/steps.test.js, what still applies: commits and routes lines
// in the list like any other, a commit line's signedOff checked.
import test from 'brittle'
import { readFileSync, writeFileSync, rmSync } from 'bare-fs'
import { join } from 'bare-path'
import { parseList, readList, checkEvent, readLog, append, walk, closing, named, signs, evaluationLine, isEvaluation, EVENTS, ACTORS, OUTCOMES, CHECKPOINTS } from '../index.js'
import { page, ev, at, point, scratch } from './stand-in.js'

const LINES = [
  '- 0. [C cloud] Clear: the context (the collaborator)',
  '- 4. [C cloud] Plan: the plan (the task leader with the collaborator)',
  '- [A cloud] Commit: 4\'s point, the layer committed and pushed (`commit.js`)',
  '- 5. [C cloud] Plan review: in cycles; route: 4, commit, 5 (the reviewer)',
  '- [A cloud] Commit: 5\'s point, the layer committed and pushed (`commit.js`)',
  '- 7. [N/A cloud] Module update: none (`update.js`)',
  '- 9.1. [C cloud] The log: lib/steps.js; route: 9.1 (the implementer, then the reviewer)',
  '- [A cloud] Commit: 9.1\'s point, the layer committed and pushed (`commit.js`)',
  '- 9.2. [A cloud] The dispatcher: next (the implementer, then the reviewer)',
  '- [A cloud] Commit: 9.2\'s point, the layer committed and pushed (`commit.js`)',
  '- 10. [N/A cloud] Package testing: the pre-release (`test.js`)',
  '- 11. [C cloud] Closing review: the change whole; route: commit, 9.n, 10, 11 (the reviewer)',
  '- [A cloud] Commit: 11\'s point, the layer committed and pushed (`commit.js`)',
  '- 12. [A local] Push: `--dry-run` first (`push.js`)',
  '- 13. [A local] Integration tests: `--dry-run` first (`integrate.js`)',
  '- 17. [A local] Closure: the layer deleted (the task leader)',
  '- [A local] Commit: 17\'s point, the layer committed and pushed (`commit.js`)',
  '- 18. [C cloud] Clear: the context (the collaborator)'
]
const LIST = page(LINES)
const list = parseList(LIST)
const pos = id => list.find(l => l.id === id).position
const commitAfter = id => pos(id) + 1

test('the list: numbered and unnumbered lines, each its position, the notes not the list\'s', (t) => {
  t.alike(list.map(named), ['0', '4', 'line 3', '5', 'line 5', '7', '9.1', 'line 8', '9.2', 'line 10', '10', '11', 'line 13', '12', '13', '17', 'line 17', '18'])
  t.alike(list.map(l => l.position), list.map((l, k) => k + 1))
  const { text, ...nine } = list[6]
  t.alike(nine, { position: 7, id: '9.1', directive: 'C', side: 'cloud', title: 'The log', what: 'lib/steps.js; route: 9.1', action: 'the implementer, then the reviewer' })
  t.is(text, LINES[6], 'its text as it is')
  t.alike([list[2].id, list[2].title, list[2].action], [null, 'Commit', '`commit.js`'], 'a commit line, unnumbered')
  t.alike([list[12].side, list[13].side], ['cloud', 'local'], 'the side change')
  t.alike(list.filter(signs).map(named), ['5', '9.1', '9.2', '11'], 'the lines signed off: 5, 11, each 9.n; an unnumbered never')
})

test('the list: a malformed line refused, named', (t) => {
  t.exception(() => parseList('- 3. Sources: no brackets (`sources.sh`)'), /not a step line/)
  t.exception(() => parseList('- [x] 3. [A cloud] Sources: up to date (`sources.sh`)'), /not a step line/, 'a bare tick')
  t.exception(() => parseList('- 3. [B cloud] Sources: up to date (`sources.sh`)'), /3: directive B/)
  t.exception(() => parseList('- [A moon] Sources: up to date (`sources.sh`)'), /line 1: side moon/, 'an unnumbered line named by its position')
  t.exception(() => parseList('- 8.1. [A cloud] Sources: up to date (`sources.sh`)'), /not a step line/, 'a number not the list\'s')
})

// A walk at a point: its position and its next line, and more.
function walked (t, what, events, l, position, next, more = {}) {
  const w = walk(l, events)
  t.is(w.position && named(w.position), position, `${what}: the position`)
  t.is(w.next && named(w.next), next, `${what}: the next`)
  for (const [k, v] of Object.entries(more)) t.alike(w[k], v, `${what}: ${k}`)
  return w
}

// The whole list logged up to 13, as it runs.
const upTo = []
test('the walk: numbered lines by their number, commit lines by their position', (t) => {
  const log = upTo
  walked(t, 'the log empty', log, list, null, '0', { index: -1, open: false, failed: false, last: null })
  log.push(ev('done', '0', 'task-leader', 'done already, the last task\'s 18'), ev('done', '4'))
  walked(t, '4 done', log, list, '4', 'line 3')
  log.push(point(commitAfter('4'), false))
  walked(t, '4\'s commit done', log, list, 'line 3', '5')
  log.push(ev('done', '5'))
  walked(t, '5 done, not yet signed off', log, list, '5', '5', { open: true })
  log.push(ev('signed-off', '5', 'reviewer'), point(commitAfter('5'), true), ev('skipped', '7', 'task-leader', 'N/A: no package\'s code'))
  walked(t, '7 skipped', log, list, '7', '9.1')
  log.push(ev('done', '9.1', 'implementer'), ev('done', '9.1', 'implementer', 'a review\'s points applied'))
  walked(t, '9.1 done again', log, list, '9.1', '9.1', { open: true })
  log.push(ev('signed-off', '9.1', 'reviewer'))
  walked(t, '9.1 signed off', log, list, '9.1', 'line 8', { open: false })
  log.push(point(commitAfter('9.1'), true), ev('done', '9.2', 'implementer'), ev('signed-off', '9.2', 'reviewer'), point(commitAfter('9.2'), true), ev('skipped', '10'))
  walked(t, '10 skipped', log, list, '10', '11')
  log.push(ev('signed-off', '11', 'reviewer'), point(commitAfter('11'), true))
  const side = walked(t, '11\'s commit done', log, list, 'line 13', '12')
  t.alike([side.position.side, side.next.side], ['cloud', 'local'], 'the side change, the next line\'s side')
  log.push(ev('done', '12'), { ...ev('done', '13'), line: pos('13') })
  walked(t, '13 done, a numbered line named by its position too', log, list, '13', '17')
  log.push(ev('done', '17'), point(commitAfter('17'), false))
  walked(t, 'the log\'s end, 18 never logged', log, list, 'line 17', '18')
})

test('the walk: a failure\'s route, after its evaluation, walked as any other', (t) => {
  const evaluationOf = id => evaluationLine(list.find(l => l.id === id))
  const routed = (e, note) => ({ ...at('done', e, 'task-leader', note), outcome: 'route' })
  // 13 failed; its evaluation, then the route the collaborator's: 13 again
  const failed = [...upTo.slice(0, upTo.findIndex(e => e.step === '13')), ev('failed', '13', 'task-leader', 'integration: a deployed set failed')]
  walked(t, '13 failed', failed, list, '13', '17', { failed: true })
  const rerun = parseList(page(LINES.flatMap(l => l.startsWith('- 13.') ? [l, evaluationOf('13'), l] : [l])))
  walked(t, '13 failed, its evaluation and rerun in', failed, rerun, '13', 'line 16', { failed: true })
  walked(t, '13 again done', [...failed, routed(16, 'a rerun'), ev('done', '13')], rerun, '13', '17', { failed: false, index: 16 })
  // 11 failed; its evaluation, then its route: a commit, 9.3, 10, 11
  const reset = parseList(page(LINES.flatMap(l => l.startsWith('- 11.') ? [l, evaluationOf('11'), '- [A cloud] Commit: 11\'s point, the layer committed and pushed (`commit.js`)', '- 9.3. [C cloud] The fix: plan.md\'s item 3 (the implementer, then the reviewer)', LINES[10], l] : [l])))
  const eleven = [...upTo.slice(0, upTo.findIndex(e => e.step === '11')), ev('done', '11'), ev('failed', '11', 'task-leader', 'the closing review: a change in the package')]
  walked(t, '11 done, failed', eleven, reset, '11', 'line 13', { open: false, failed: true })
  eleven.push(routed(13, 'a plan reset'), point(14, false), ev('done', '9.3', 'implementer'), ev('signed-off', '9.3', 'reviewer'), ev('skipped', '10'), ev('signed-off', '11', 'reviewer'))
  walked(t, 'the reset at 11 walked', eleven, reset, '11', 'line 18', { open: false, failed: false })
})

test('the walk: after a failure, or a halt, an evaluation the next entry, else refused', (t) => {
  const two = parseList(page(['- 4. [C cloud] Plan: the plan (the task leader with the collaborator)', '- 9.1. [C cloud] The log: lib/steps.js (the implementer, then the reviewer)', '- 9.2. [C cloud] The dispatcher: next (the implementer, then the reviewer)', '- 10. [A cloud] Package testing: the pre-release (`test.js`)', '- 11. [C cloud] Closing review: the change whole (the reviewer)']))
  t.exception(() => walk(two, [ev('done', '4'), ev('failed', '9.1', 'task-leader', 'its tests failed'), ev('done', '9.2', 'implementer')]), /entry 3 \(done 9\.2\): 9\.1 failed: its evaluation next/, 'failed 9.1, then 9.2')
  t.exception(() => walk(two, [ev('done', '4'), ev('done', '9.1', 'implementer'), ev('failed', '9.1', 'task-leader', 'its review failed'), ev('done', '9.2', 'implementer')]), /9\.1 failed: its evaluation next/, 'a sign-off step failing, then the next')
  const sign = [ev('done', '4'), ev('done', '9.1', 'implementer'), ev('signed-off', '9.1', 'reviewer'), ev('done', '9.2', 'implementer'), ev('signed-off', '9.2', 'reviewer')]
  t.exception(() => walk(two, [...sign, ev('failed', '10', 'task-leader', 'the pre-release failed'), ev('done', '11')]), /10 failed: its evaluation next/, 'failed 10, then 11')
  const halting = parseList(page(['- 4. [C cloud] Plan: the plan (the task leader with the collaborator)', '- 9.1. [C cloud] The log: lib/steps.js (the implementer, then the reviewer)', evaluationLine({ id: '9.1', side: 'cloud' }), '- 9.2. [C cloud] The dispatcher: next (the implementer, then the reviewer)']))
  const halted = [ev('done', '4'), ev('failed', '9.1', 'task-leader', 'its tests failed'), { ...at('done', 3, 'task-leader', 'halted'), outcome: 'halt' }]
  walked(t, 'halted', halted, halting, 'line 3', '9.2', { halted: true })
  t.exception(() => walk(halting, [...halted, ev('done', '9.2', 'implementer')]), /9\.1 halted: its evaluation next/, 'halted, then 9.2')
  const lifted = parseList(page([...halting.slice(0, 3).map(l => l.text), halting[2].text, halting[3].text]))
  walked(t, 'halted, a new evaluation in, then resumed', [...halted, { ...at('done', 4, 'task-leader', 'resumed'), outcome: 'resume' }, ev('done', '9.2', 'implementer')], lifted, '9.2', '9.2', { open: true })
})

test('the walk: a log out of the list\'s order refused', (t) => {
  const refused = (events, part, l = list) => t.exception(() => walk(l, events), part, String(part))
  refused([ev('done', '0'), ev('done', '5')], /the list's next line is 4/)
  refused([ev('done', '0'), ev('done', '4'), ev('done', '5')], /the list's next line is line 3, an entry naming it by its position/) // a commit line passed over
  refused([ev('done', '0'), ev('done', '4'), at('done', 4)], /the list's next line is line 3/) // a commit line named by another position
  refused([ev('done', '0'), { ...ev('done', '4'), line: 3 }], /the list's next line is 4/) // a numbered line named by another position
  refused([ev('done', '0'), ev('done', '4'), point(3, false), ev('signed-off', '5', 'reviewer'), point(5, true), ev('done', '7')], /an N\/A line is skipped/)
  refused([ev('skipped', '0')], /an N\/A line is skipped/)
  refused([ev('done', '0'), ev('done', '4'), point(3, false), ev('signed-off', '5', 'reviewer'), point(5, true), ev('skipped', '7'), ev('signed-off', '9.1', 'reviewer')], /9.1 signed off before it is done/)
  refused([ev('signed-off', '0', 'reviewer')], /0 not a step signed off/)
  refused([ev('done', '0'), ev('done', '4'), point(3, false), ev('done', '5'), at('done', 5)], /5 awaits its sign-off/)
  refused([...upTo, ev('done', '18')], /18, the clear, is not logged/)
  refused(upTo, /past the list's end/, list.slice(0, -3))
})

test('the log\'s entries: each of the shape, a bad one refused', (t) => {
  for (const event of EVENTS) {
    const e = { ...ev(event, '9.2', { 'signed-off': 'reviewer', checkpoint: 'task-leader' }[event] ?? 'implementer'), ...(event === 'checkpoint' ? { outcome: 'approved' } : {}) }
    t.alike(checkEvent(e), e, `${event}, checked`)
  }
  for (const by of ACTORS) t.ok(checkEvent(ev('done', by === 'researcher' ? '4' : '16', by)), `by ${by}`)
  t.ok(checkEvent(at('done', 3)), 'an unnumbered line by its position')
  for (const o of OUTCOMES) t.ok(checkEvent({ ...at('done', 3), outcome: o }), `an evaluation's done, outcome ${o}`)
  t.ok(checkEvent({ ...ev('done', '3'), line: 4 }), 'a numbered line by its number and its position')
  const good = ev('done', '3')
  const bad = (e, part) => t.exception(() => checkEvent(e), part)
  bad(null, /not an object/)
  bad({ time: good.time, event: 'done', step: '3', by: 'task-leader' }, /no note/)
  bad({ ...good, signed: true }, /signed not of the shape/)
  bad({ time: good.time, event: 'done', by: 'task-leader', note: '' }, /no step nor line/)
  bad({ ...good, step: 3 }, /step not a string/)
  bad({ ...good, step: '8.1' }, /step not <n> or 9.<n>/)
  bad({ ...at('done', 0) }, /line not a position/)
  bad({ ...at('done', '3') }, /line not a position/)
  bad({ ...good, event: 'started' }, /event not/)
  bad({ ...good, by: 'session' }, /by not/)
  bad({ ...good, time: '10 December' }, /time not an ISO time/)
  bad({ ...good, event: 'signed-off', by: 'implementer' }, /signed off by the reviewer, or by the task leader with the collaborator/)
  bad({ ...good, event: 'failed', note: ' ' }, /without its note/)
  bad({ ...at('done', 3), outcome: 'later' }, /a done's outcome not resume, route, halt/)
  bad({ ...at('skipped', 3), outcome: 'halt' }, /an outcome on a done, an evaluation's, or a checkpoint only/)
})

test('the walk: a failure\'s evaluation, its done with its outcome; an outcome on no other line', (t) => {
  const failed = [...upTo.slice(0, upTo.findIndex(e => e.step === '13')), ev('failed', '13', 'task-leader', 'integration: a deployed set failed')]
  const thirteen = list.find(l => l.id === '13')
  t.is(evaluationLine(thirteen), '- [C local] Evaluate failure: 13\'s failure; resume, route or halt (the task leader with the collaborator)')
  const evaluated = parseList(page(LINES.flatMap(l => l.startsWith('- 13.') ? [l, evaluationLine(thirteen)] : [l])))
  const e = evaluated.find(l => l.title === 'Evaluate failure')
  walked(t, 'its evaluation in', failed, evaluated, '13', `line ${e.position}`, { failed: true })
  for (const o of OUTCOMES) walked(t, `its outcome ${o}`, [...failed, { ...at('done', e.position), outcome: o }], evaluated, `line ${e.position}`, '17', { failed: false, halted: o === 'halt' })
  t.exception(() => walk(evaluated, [...failed, at('done', e.position)]), /a failure's evaluation, its done with its outcome/)
  t.exception(() => walk(list, [ev('done', '0'), { ...ev('done', '4'), outcome: 'resume' }]), /4 not a failure's evaluation, no outcome/)
})

test('the log: appended to only, an existing line never rewritten', (t) => {
  const dir = scratch('cpi-log-')
  const file = join(dir, 'steps.jsonl')
  t.alike(readLog(file), [], 'no log yet')
  writeFileSync(file, '')
  t.alike(readLog(file), [], 'a log opened empty')
  const first = append(file, { event: 'done', step: '0', by: 'task-leader', note: 'done already' })
  const before = readFileSync(file, 'utf8')
  t.is(before, first + '\n', 'the first line')
  t.ok(JSON.parse(first).time, 'its time set')
  const second = append(file, ev('done', '4'))
  const third = append(file, { event: 'done', line: 3, by: 'task-leader', note: 'the plan committed', signedOff: false })
  const after = readFileSync(file, 'utf8')
  t.ok(after.startsWith(before), 'nothing rewritten')
  t.is(after.slice(before.length), second + '\n' + third + '\n', 'the lines after it')
  t.alike(Object.keys(JSON.parse(second)), ['time', 'event', 'step', 'by', 'note'], 'the fields in order')
  t.alike(Object.keys(JSON.parse(third)), ['time', 'event', 'line', 'by', 'signedOff', 'note'], 'a commit line\'s, line in step\'s place, signedOff before its note')
  const sc = join(dir, 'outcome.jsonl')
  t.alike(Object.keys(JSON.parse(append(sc, { event: 'done', line: 4, by: 'task-leader', note: 'resumed', outcome: 'resume' }))), ['time', 'event', 'line', 'by', 'outcome', 'note'], 'an evaluation\'s, its outcome before its note')
  t.exception(() => append(file, { event: 'done', step: 4, by: 'task-leader', note: '' }), /step not a string/)
  t.is(readFileSync(file, 'utf8'), after, 'nothing written for a bad one')
  writeFileSync(join(dir, 'steps.md'), LIST)
  walked(t, 'walked from its files', readLog(file), readList(join(dir, 'steps.md')), 'line 3', '5')
  writeFileSync(file, after + JSON.stringify({ ...ev('done', '5'), by: 'session' }) + '\n')
  t.exception(() => readLog(file), /steps\.jsonl:4/, 'a bad line read, named')
  writeFileSync(file, after.slice(0, -1))
  t.exception(() => readLog(file), /unended/)
  t.exception(() => append(file, ev('done', '5')), /unended/)
  t.is(readFileSync(file, 'utf8'), after.slice(0, -1), 'nothing written to an unended line')
  rmSync(dir, { recursive: true, force: true })
})

test('today\'s format: a list of numbered lines only, every entry a step, read as it is', (t) => {
  const today = parseList(page([
    '- 0. [C cloud] Clear: the context (the collaborator)',
    '- 4. [C cloud] Plan: the plan (the task leader with the collaborator)',
    '- 5. [C cloud] Plan review: in cycles (the reviewer)',
    '- 9.1. [C cloud] The log: lib/steps.js (the implementer, then the reviewer)',
    '- 9.2. [C cloud] The dispatcher: next (the implementer, then the reviewer)'
  ]))
  const log = [ev('done', '0'), ev('done', '4'), ev('signed-off', '5', 'reviewer'), ev('done', '9.1', 'implementer'), ev('signed-off', '9.1', 'reviewer'), ev('done', '9.2', 'implementer')]
  walked(t, 'today\'s', log, today, '9.2', '9.2', { open: true })
})

// The headline log: what a digest would otherwise reconstruct, said.
// the log as it runs, up to 9.1 (upTo, filled by the first walk's test)
const headOf = () => upTo.slice(0, upTo.findIndex(e => e.step === '9.1'))

test('the headline log\'s entries: with, checkpoint, signedOff, researcher accepted where allowed, refused elsewhere and malformed', (t) => {
  const good = ev('done', '3')
  const ok = (e, what) => t.alike(checkEvent(e), e, what)
  const bad = (e, part) => t.exception(() => checkEvent(e), part, String(part))
  ok({ ...ev('signed-off', '9.2', 'task-leader'), with: 'collaborator' }, 'signed off with the collaborator, by the task leader')
  for (const o of CHECKPOINTS) ok({ ...ev('checkpoint', '4'), outcome: o }, `a checkpoint, outcome ${o}`)
  ok({ ...at('done', 3), signedOff: true }, 'a done, signedOff true')
  ok({ ...at('done', 3), signedOff: false }, 'a done, signedOff false')
  ok(ev('done', '4', 'researcher'), 'the researcher\'s run at 4')
  bad({ ...ev('signed-off', '9.2', 'reviewer'), with: 'collaborator' }, /with the collaborator by the task leader only/)
  bad({ ...ev('signed-off', '9.2', 'task-leader') }, /signed off by the reviewer, or by the task leader with the collaborator/)
  bad({ ...ev('signed-off', '9.2', 'task-leader'), with: 'human' }, /with not collaborator/)
  bad({ ...good, with: 'collaborator' }, /with on a signed-off only/)
  bad({ ...ev('checkpoint', '4') }, /a checkpoint without its outcome \(approved, decided\)/)
  bad({ ...ev('checkpoint', '4'), outcome: 'resume' }, /a checkpoint's outcome not approved, decided/)
  bad({ ...ev('checkpoint', '4', 'reviewer'), outcome: 'approved' }, /a checkpoint by the task leader only/)
  bad({ ...good, outcome: 'approved' }, /a done's outcome not resume, route, halt/)
  bad({ ...ev('failed', '4'), outcome: 'decided' }, /an outcome on a done, an evaluation's, or a checkpoint only/)
  bad({ ...at('done', 3), signedOff: 'yes' }, /signedOff not true or false/)
  bad({ ...ev('signed-off', '9.2', 'reviewer'), signedOff: true }, /signedOff on a done only/)
  bad(ev('done', '5', 'researcher'), /the researcher's a done at 4 only/)
  bad(ev('failed', '4', 'researcher'), /the researcher's a done at 4 only/)
  t.alike(Object.keys(JSON.parse(append(join(scratch('cpi-log-'), 'steps.jsonl'), { event: 'signed-off', step: '9.1', by: 'task-leader', note: 'settled', with: 'collaborator' }))), ['time', 'event', 'step', 'by', 'with', 'note'], 'with after by')
})

test('the walk: a signed-off with the collaborator, on a C line only', (t) => {
  const head = headOf()
  const settled = { ...ev('signed-off', '9.1', 'task-leader', 'settled with the collaborator'), with: 'collaborator' }
  walked(t, '9.1 settled with the collaborator', [...head, ev('done', '9.1', 'implementer'), settled], list, '9.1', 'line 8', { open: false })
  walked(t, '5 settled with the collaborator', [...head.slice(0, head.findIndex(e => e.step === '5')), { ...ev('signed-off', '5', 'task-leader'), with: 'collaborator' }], list, '5', 'line 5')
  const a = list // its 9.2 an A line
  const toNine2 = [...head, ev('done', '9.1', 'implementer'), ev('signed-off', '9.1', 'reviewer'), point(commitAfter('9.1'), true), ev('done', '9.2', 'implementer')]
  t.exception(() => walk(a, [...toNine2, { ...ev('signed-off', '9.2', 'task-leader'), with: 'collaborator' }]), /9\.2 is A; signed off with the collaborator on a C line only/)
  walked(t, '9.2, an A line, by the reviewer', [...toNine2, ev('signed-off', '9.2', 'reviewer')], a, '9.2', 'line 10')
})

test('the walk: a C line\'s checkpoint, after its done or its sign-off, once, before the next line', (t) => {
  const head = headOf()
  const cp = (step, outcome = 'approved') => ({ ...ev('checkpoint', step), outcome })
  const four = [ev('done', '0'), ev('done', '4')]
  walked(t, '4 done, its checkpoint', [...four, cp('4')], list, '4', 'line 3', { index: 1 })
  walked(t, 'then its commit', [...four, cp('4', 'decided'), point(commitAfter('4'), false)], list, 'line 3', '5')
  const nine = [...head, ev('done', '9.1', 'implementer'), ev('signed-off', '9.1', 'reviewer')]
  walked(t, '9.1 signed off, its checkpoint', [...nine, cp('9.1')], list, '9.1', 'line 8', { open: false })
  walked(t, 'the commit still saying the sign-off', [...nine, cp('9.1'), point(commitAfter('9.1'), true)], list, 'line 8', '9.2')
  const refused = (events, part) => t.exception(() => walk(list, events), part, String(part))
  refused([cp('0')], /a checkpoint on the line in hand only, none yet/)
  refused([...four, cp('5')], /a checkpoint on the line in hand only, 4/)
  refused([...four, cp('4'), cp('4')], /4 has its checkpoint already/)
  refused([...four, point(commitAfter('4'), false), cp('4')], /a checkpoint on the line in hand only, line 3/)
  refused([...head, ev('done', '9.1', 'implementer'), cp('9.1')], /9\.1 awaits its sign-off; its checkpoint after it/)
  refused([...head.slice(0, head.findIndex(e => e.step === '7') + 1), cp('7')], /7 is N\/A; a checkpoint on a C line only/)
  refused([...four, point(commitAfter('4'), false), ev('done', '5'), ev('failed', '5', 'task-leader', 'back to 4'), cp('5')], /5 ended on its failed; a checkpoint after its done or its sign-off/)
  const thirteen = list.find(l => l.id === '13')
  const evaluated = parseList(page(LINES.flatMap(l => l.startsWith('- 13.') ? [l, evaluationLine(thirteen)] : [l])))
  const e = evaluated.find(isEvaluation)
  const failed = [...upTo.slice(0, upTo.findIndex(x => x.step === '13')), ev('failed', '13', 'task-leader', 'integration failed'), { ...at('done', e.position), outcome: 'resume' }]
  t.exception(() => walk(evaluated, [...failed, { ...at('checkpoint', e.position), outcome: 'approved' }]), /a failure's evaluation, its outcome its done's; no checkpoint/)
})

test('the walk: a commit line\'s signedOff checked against the log', (t) => {
  const refused = (events, part, l = list) => t.exception(() => walk(l, events), part, String(part))
  refused([ev('done', '0'), ev('done', '4'), at('done', commitAfter('4'))], /line 3 a commit line, its done saying signedOff \(4 not signed off\)/)
  refused([ev('done', '0'), ev('done', '4'), point(commitAfter('4'), true)], /line 3 signedOff true, but 4 did not end on a sign-off/)
  const five = [ev('done', '0'), ev('done', '4'), point(commitAfter('4'), false), ev('done', '5'), ev('signed-off', '5', 'reviewer')]
  refused([...five, point(commitAfter('5'), false)], /line 5 signedOff false, but 5 ended on its sign-off/)
  walked(t, '5 signed off, its commit saying so', [...five, point(commitAfter('5'), true)], list, 'line 5', '7')
  refused([ev('done', '0'), { ...ev('done', '4'), signedOff: false }], /4 not a commit line, no signedOff/)
  // a sign-off step committed without its sign-off, said, not refused:
  // after a failure's evaluation, the commit closes the line failed
  const reset = list.findIndex(l => l.id === '11')
  const routed = parseList(page(LINES.flatMap(l => l.startsWith('- 11.') ? [l, evaluationLine(list[reset]), '- [A cloud] Commit: 11\'s point, the layer committed and pushed (`commit.js`)'] : [l])))
  const eleven = [...upTo.slice(0, upTo.findIndex(e => e.step === '11')), ev('done', '11'), ev('failed', '11', 'task-leader', 'the closing review: a change'), { ...at('done', reset + 2, 'task-leader', 'a plan reset'), outcome: 'route' }]
  walked(t, 'the commit after 11\'s evaluation, 11 failed: false', [...eleven, point(reset + 3, false)], routed, `line ${reset + 3}`, `line ${reset + 4}`)
  refused([...eleven, point(reset + 3, true)], /signedOff true, but 11 did not end on a sign-off/, routed)
  const nameless = parseList(page(['- 4. [C cloud] Plan: the plan (the task leader with the collaborator)', '- [A cloud] Commit: the layer committed and pushed (`commit.js`)']))
  refused([ev('done', '4'), point(2, false)], /line 2 a commit line naming no line above it/, nameless)
})

test('closing: the commit line next, the line it closes, its ending entry and signedOff from the walk', (t) => {
  const four = [ev('done', '0'), ev('done', '4', 'task-leader', 'the plan made')]
  const c = closing(list, walk(list, four))
  t.alike([c.line.position, c.closed.id, c.ending.note, c.signedOff], [commitAfter('4'), '4', 'the plan made', false], '4 done: its commit line next, not signed off')
  const five = [...four, point(commitAfter('4'), false), ev('done', '5'), ev('signed-off', '5', 'reviewer', 'the plan signed off')]
  const s = closing(list, walk(list, five))
  t.alike([s.closed.id, s.ending.note, s.signedOff], ['5', 'the plan signed off', true], '5 signed off: its commit line next, signed off')
  t.is(closing(list, walk(list, [ev('done', '0')])), null, 'a numbered line next: none')
  t.is(closing(list, walk(list, [...five.slice(0, -1)])), null, '5 done, its sign-off awaited: none')
  t.is(closing(list, walk(list, [...four, point(commitAfter('4'), false), ev('done', '5'), ev('failed', '5', 'task-leader', 'the plan review failed')])), null, '5 failed, its commit line after it: none, its evaluation next')
  t.alike(walk(list, five).ended.get(pos('5') - 1).event, 'signed-off', 'ended: each line\'s ending entry by its index')
})

test('the walk: the researcher\'s run at 4, before 4\'s own entry', (t) => {
  const run = ev('done', '4', 'researcher', 'the legwork: research/')
  walked(t, 'the researcher\'s run, 4 not yet reached', [ev('done', '0'), run], list, '0', '4', { index: 0 })
  walked(t, 'then 4 done', [ev('done', '0'), run, ev('done', '4')], list, '4', 'line 3')
  const refused = (events, part, l = list) => t.exception(() => walk(l, events), part, String(part))
  refused([run], /the researcher's run on 4, the list's next line, only/)
  refused([ev('done', '0'), ev('done', '4'), run], /the researcher's run on 4, the list's next line, only/)
  const skipped = parseList(page(['- 4. [N/A cloud] Plan: none (the task leader with the collaborator)']))
  refused([run], /4 is N\/A; no researcher's run/, skipped)
})
