// lib/steps.js: the template's list and a task's copy of it (stand-in.js,
// the lines by label, numbers for order and groups, commit lines, a side
// change) parsed; logs walked with it (the position and the next line at
// several points), each entry naming its line by its label, a commit line
// by its position; entries of the log's shape checked, the log appended to
// only; the former format refused; the headline log's entries (with on any
// entry, checkpoint, the researcher) of the shape accepted, malformed
// refused, an old signedOff read and ignored, never appended. The walk
// places, it does not judge, it refuses nothing: each entry at the first
// line naming it from the position down, a repeated label below the
// position; one naming none there at the nearest line above, the position
// kept; one naming no line with the step under way, nothing changed; a
// checkpoint on its line, nothing changed; the researcher's run the one
// entry not placed. The entries read as written, unchecked (parseEntries,
// readEntries, cpi/task's). A commit line closing each line back to the
// commit line above, never refused; an evaluation the nearest line above
// with its pointer's label. The report: each case detected, a line each.
import test from 'brittle'
import { readFileSync, writeFileSync, rmSync } from 'bare-fs'
import { join } from 'bare-path'
import { parseList, parseLine, readList, checkEvent, STEP, readLog, append, walk, parseEntries, readEntries, readLayerOver, parseLog, closing, closedBy, failedOf, named, signs, isCommit, isEvaluation, evaluationLine, report, CASES, EVENTS, ACTORS, OUTCOMES, CHECKPOINTS } from '../../index.js'
import { page, ev, point, scratch, commit, layer, TEMPLATE, COPY } from '../stand-in.js'

const LINES = COPY
const LIST = page(LINES)
const list = parseList(LIST)
const pos = label => list.find(l => l.label === label).position
const commitAfter = label => pos(label) + 1

test('the list: its lines by label, numbered or not, each its position, the notes not the list\'s; the sign-off lines from their action', (t) => {
  t.alike(list.map(named), ['open', 'plan', 'commit', 'plan-review', 'commit', 'setup', 'update', 'baseline', 'module', 'commit', 'package', 'commit', 'package-test', 'closing-review', 'commit', 'push', 'integrate', 'release', 'ripple', 'commit', 'digest', 'commit', 'close'], 'every line by its label, a commit line\'s commit')
  t.alike(list.map(l => l.position), list.map((l, k) => k + 1))
  const { text, ...nine } = list[8]
  t.alike(nine, { position: 9, number: '9.1', directive: 'C', side: 'cloud', label: 'module', pointer: null, what: 'plan.md\'s item 1; route: module', action: 'the implementer, then the reviewer' })
  t.is(text, LINES[8], 'its text as it is')
  t.alike([list[2].number, list[2].label, list[2].action, isCommit(list[2])], [null, 'commit', '`commit.js`', true], 'a commit line, labelled commit')
  t.alike([list.at(-1).number, list.at(-1).label], [null, 'close'], 'a line unnumbered, named by its label')
  t.alike([list[14].side, list[15].side], ['cloud', 'local'], 'the side change')
  t.alike(list.filter(signs).map(named), ['plan-review', 'module', 'package', 'closing-review'], 'the lines signed off: their action names the reviewer')
  t.alike(parseList(page(TEMPLATE)).filter(signs).map(named), ['plan-review', 'implementation', 'closing-review'], 'the template\'s')
  const free = parseLine('- 3.2. [A cloud] anything: a number any line\'s (the task leader)', 1)
  t.alike([free.number, free.label], ['3.2', 'anything'], 'a number <n>.<m> on any line, its meaning none')
  const e = parseLine(evaluationLine(list.find(l => l.label === 'push')), 1)
  t.alike([e.label, e.pointer, named(e), isEvaluation(e)], ['evaluate', 'push', 'evaluate push', true], 'a pointer, another line\'s label')
  t.is(parseLine('- 4. [C cloud] item: a label not reserved (the task leader)', 1).label, 'item', 'labels not checked')
})

test('the list: a malformed line refused, named by its position', (t) => {
  t.exception(() => parseList('- 3. sources: no brackets (`sources.sh`)'), /line 1: not a step line/)
  t.exception(() => parseList('- [x] 3. [A cloud] sources: up to date (`sources.sh`)'), /not a step line/, 'a bare tick')
  t.exception(() => parseList('- 3. [B cloud] sources: up to date (`sources.sh`)'), /line 1: directive B/)
  t.exception(() => parseList(`${LINES[0]}\n- [A moon] sources: up to date (\`sources.sh\`)`), /line 2: side moon/)
  t.exception(() => parseList('- 3. [A cloud] Sources: a title, not a label (`sources.sh`)'), /not a step line/, 'the former format')
  t.exception(() => parseList('- 3. [A cloud] the_sources: up to date (`sources.sh`)'), /not a step line/, 'not a label: [a-z0-9][a-z0-9-]*')
  t.exception(() => parseList('- 3. [A cloud] evaluate push now: two pointers (`sources.sh`)'), /not a step line/, 'one pointer at most')
  t.exception(() => parseList('- 8.1.2. [A cloud] sources: up to date (`sources.sh`)'), /not a step line/, 'a number not <n> nor <n>.<m>')
})

// A walk at a point: its position and its next line, and more; a line as
// named, a commit line with its place to tell which (commit@<position>).
const place = l => isCommit(l) ? `commit@${l.position}` : named(l)
function walked (t, what, events, l, position, next, more = {}) {
  const w = walk(l, events)
  t.is(w.position && place(w.position), position, `${what}: the position`)
  t.is(w.next && place(w.next), next, `${what}: the next`)
  for (const [k, v] of Object.entries(more)) t.alike(w[k], v, `${what}: ${k}`)
  return w
}

// The whole list logged up to its end, as it runs.
const upTo = []
test('the walk: lines by their label, commit lines too', (t) => {
  const log = upTo
  walked(t, 'the log empty', log, list, null, 'open', { index: -1, open: false, failed: false, last: null })
  log.push(ev('done', 'open'), ev('done', 'plan'))
  walked(t, 'plan done', log, list, 'plan', 'commit@3')
  log.push(point())
  walked(t, 'plan\'s commit done', log, list, 'commit@3', 'plan-review')
  log.push(ev('done', 'plan-review'))
  walked(t, 'plan-review done, not yet signed off', log, list, 'plan-review', 'plan-review', { open: true })
  log.push(ev('signed-off', 'plan-review', 'reviewer'), point(), ev('done', 'setup'), ev('skipped', 'update', 'task-leader', 'N/A: no module moved on'), ev('done', 'baseline'))
  walked(t, 'baseline done', log, list, 'baseline', 'module')
  log.push(ev('done', 'module', 'implementer'), ev('done', 'module', 'implementer', 'a review\'s points applied'))
  walked(t, 'module done again', log, list, 'module', 'module', { open: true })
  log.push(ev('signed-off', 'module', 'reviewer'))
  walked(t, 'module signed off', log, list, 'module', 'commit@10', { open: false })
  log.push(point(), ev('done', 'package', 'implementer'), ev('signed-off', 'package', 'reviewer'), point(), ev('done', 'package-test'))
  walked(t, 'package-test done', log, list, 'package-test', 'closing-review')
  log.push(ev('signed-off', 'closing-review', 'reviewer'), point())
  const side = walked(t, 'closing-review\'s commit done', log, list, 'commit@15', 'push')
  t.alike([side.position.side, side.next.side], ['cloud', 'local'], 'the side change, the next line\'s side')
  log.push(ev('done', 'push'), ev('done', 'integrate'))
  walked(t, 'integrate done', log, list, 'integrate', 'release')
  log.push(ev('done', 'release'), ev('done', 'ripple'), point(), ev('done', 'digest', 'digester'), point())
  walked(t, 'the log\'s end, close never logged', log, list, 'commit@22', 'close')
})

const head = label => upTo.slice(0, upTo.findIndex(e => e.step === label))

test('the walk: a failure\'s route, after its evaluation, walked as any other', (t) => {
  const evaluationOf = label => evaluationLine(list.find(l => l.label === label))
  const routed = (step, note) => ({ ...ev('done', step, 'task-leader', note), outcome: 'route' })
  // integrate failed; its evaluation, then the route the collaborator's:
  // integrate again
  const failed = [...head('integrate'), ev('failed', 'integrate', 'task-leader', 'integration: a deployed set failed')]
  walked(t, 'integrate failed', failed, list, 'integrate', 'release', { failed: true })
  const rerun = parseList(page(LINES.flatMap(l => l.includes('] integrate: ') ? [l, evaluationOf('integrate'), l] : [l])))
  walked(t, 'its evaluation and rerun in', failed, rerun, 'integrate', 'evaluate integrate', { failed: true })
  walked(t, 'integrate again done', [...failed, routed('evaluate integrate', 'a rerun'), ev('done', 'integrate')], rerun, 'integrate', 'release', { failed: false, index: pos('integrate') + 1 })
  // closing-review failed; its evaluation, then its route: a commit, item
  // 3's line, package-test, closing-review
  const fix = '- 9.3. [C cloud] fix: plan.md\'s item 3; route: fix (the implementer, then the reviewer)'
  const reset = parseList(page(LINES.flatMap((l, k) => k === pos('closing-review') - 1 ? [l, evaluationOf('closing-review'), commit(), fix, LINES[pos('package-test') - 1], l] : [l])))
  const failing = [...head('closing-review'), ev('done', 'closing-review'), ev('failed', 'closing-review', 'task-leader', 'the closing review: a change in the package')]
  walked(t, 'closing-review done, failed', failing, reset, 'closing-review', 'evaluate closing-review', { open: false, failed: true })
  failing.push(routed('evaluate closing-review', 'a plan reset'), point(), ev('done', 'fix', 'implementer'), ev('signed-off', 'fix', 'reviewer'), ev('done', 'package-test'), ev('signed-off', 'closing-review', 'reviewer'))
  walked(t, 'the reset walked', failing, reset, 'closing-review', 'commit@20', { open: false, failed: false, index: 18 })
})

test('the walk: after a failure, or a halt, the next entry placed as any, the state the position\'s', (t) => {
  const items = parseList(page([LINES[1], LINES[8], LINES[10], LINES[12], LINES[13]]))
  walked(t, 'failed module, then package', [ev('done', 'plan'), ev('failed', 'module', 'task-leader', 'its tests failed'), ev('done', 'package', 'implementer')], items, 'package', 'package', { open: true, failed: false })
  walked(t, 'a sign-off line failing, then the next', [ev('done', 'plan'), ev('done', 'module', 'implementer'), ev('failed', 'module', 'task-leader', 'its review failed'), ev('done', 'package', 'implementer')], items, 'package', 'package', { open: true, failed: false })
  walked(t, 'a sign-off line done, then failed: not open, failed', [ev('done', 'plan'), ev('done', 'module', 'implementer'), ev('failed', 'module', 'task-leader', 'its review failed')], items, 'module', 'package', { open: false, failed: true })
  const sign = [ev('done', 'plan'), ev('done', 'module', 'implementer'), ev('signed-off', 'module', 'reviewer'), ev('done', 'package', 'implementer'), ev('signed-off', 'package', 'reviewer')]
  walked(t, 'failed package-test, then closing-review', [...sign, ev('failed', 'package-test', 'task-leader', 'the pre-release failed'), ev('done', 'closing-review')], items, 'closing-review', 'closing-review', { open: true, failed: false })
  const halting = parseList(page([LINES[1], LINES[8], evaluationLine(items[1]), LINES[10]]))
  const halted = [ev('done', 'plan'), ev('failed', 'module', 'task-leader', 'its tests failed'), { ...ev('done', 'evaluate module', 'task-leader', 'halted'), outcome: 'halt' }]
  walked(t, 'halted', halted, halting, 'evaluate module', 'package', { halted: true })
  walked(t, 'halted, then package', [...halted, ev('done', 'package', 'implementer')], halting, 'package', 'package', { halted: false, open: true })
  const lifted = parseList(page([...halting.slice(0, 3).map(l => l.text), halting[2].text, halting[3].text]))
  const resumed = { ...ev('done', 'evaluate module', 'task-leader', 'resumed'), outcome: 'resume' }
  walked(t, 'halted, a new evaluation in, its label again: by its step alone, on the new one, the halted line ended', [...halted, resumed], lifted, 'evaluate module', 'package', { index: 3, halted: false })
  walked(t, 'then resumed', [...halted, resumed, ev('done', 'package', 'implementer')], lifted, 'package', 'package', { open: true, index: 4 })
  const still = walked(t, 'halted, no new evaluation after it: the halted line not named again, with the step under way, the halt kept', [...halted, resumed], halting, 'evaluate module', 'package', { halted: true, index: 2 })
  t.alike(still.placed.at(-1), { index: 2, how: 'under way' }, 'on the halted line, nothing changed')
  walked(t, 'the last entry a checkpoint: the position\'s state still', [...halted, { ...ev('checkpoint', 'plan'), outcome: 'approved' }], halting, 'evaluate module', 'package', { halted: true })
})

test('the walk: each entry placed at the first line naming it from the position down; one naming none there at the nearest line above, the position kept', (t) => {
  const placed = (what, events, position, next, more, l = list) => walked(t, what, events, l, position, next, more)
  placed('plan-review after open, plan passed over', [ev('done', 'open'), ev('done', 'plan-review')], 'plan-review', 'plan-review', { open: true })
  placed('plan-review after plan, its commit line passed over', [ev('done', 'open'), ev('done', 'plan'), ev('done', 'plan-review')], 'plan-review', 'plan-review', { index: 3 })
  placed('a line not N/A skipped', [ev('skipped', 'open')], 'open', 'plan')
  placed('an item signed off before its done', [...head('module'), ev('signed-off', 'module', 'reviewer')], 'module', 'commit@10', { open: false })
  placed('a line not signed off, signed off', [ev('signed-off', 'open', 'reviewer')], 'open', 'plan')
  placed('plan-review open, its commit line done', [ev('done', 'open'), ev('done', 'plan'), point(), ev('done', 'plan-review'), ev('done', 'commit')], 'commit@5', 'setup', { open: false })
  placed('a commit line\'s entry at the first commit line from the position down', [ev('done', 'open'), ev('done', 'commit')], 'commit@3', 'plan-review')
  placed('close logged', [...upTo, ev('done', 'close')], 'close', null)
  // labels repeat: placed below the position, execution going only down
  const routed = parseList(page(LINES.flatMap(l => l.includes('] plan-review: ') ? [l, LINES[1], LINES[2], l] : [l])))
  const five = [ev('done', 'open'), ev('done', 'plan'), point(), ev('done', 'plan-review')]
  placed('plan-review done, its route added after it, plan again below it', [...five, ev('done', 'plan', 'task-leader', 'plan again')], 'plan', 'commit@6', { index: 4 }, routed)
  placed('then plan-review again, below it, signed off on it', [...five, ev('done', 'plan'), point(), ev('done', 'plan-review'), ev('signed-off', 'plan-review', 'reviewer')], 'plan-review', 'commit@8', { index: 6, open: false }, routed)
  placed('plan-review\'s route walked through to its commit', [...five, ev('done', 'plan'), point(), ev('done', 'plan-review'), ev('signed-off', 'plan-review', 'reviewer'), point()], 'commit@8', 'setup', { index: 7 }, routed)
  placed('module open, done again: on the position', [...head('module'), ev('done', 'module', 'implementer'), ev('done', 'module', 'implementer', 'a review\'s points applied')], 'module', 'module', { index: 8, open: true })
  // none at or below the position: the nearest line above, the position
  // kept, that line's ending the entry
  const late = ev('done', 'plan', 'task-leader', 'plan again, late')
  const w = placed('a late plan, its route\'s plan passed: the nearest plan above', [...five, ev('done', 'plan'), point(), late], 'commit@6', 'plan-review', { index: 5 }, routed)
  t.alike([w.placed.at(-1), w.ended.get(4)], [{ index: 4, how: 'above' }, late], 'on the route\'s plan, its ending entry')
  const resigned = ev('signed-off', 'plan-review', 'reviewer', 'signed off again, late')
  const again = placed('a late re-sign-off: on the line above, the position kept', [...head('setup'), ev('done', 'setup'), resigned], 'setup', 'update', { open: false })
  t.alike([again.placed.at(-1), again.ended.get(pos('plan-review') - 1)], [{ index: pos('plan-review') - 1, how: 'above' }, resigned])
  const after = placed('a commit after close: the nearest commit line above', [...upTo, ev('done', 'close'), ev('done', 'commit')], 'close', null)
  t.alike(after.placed.at(-1), { index: 21, how: 'above' })
  t.alike(walk(list, [ev('done', 'open'), ev('done', 'plan'), ev('done', 'open', 'task-leader', 'open again')]).placed, [{ index: 0, how: 'down' }, { index: 1, how: 'down' }, { index: 0, how: 'above' }], 'placed, each entry\'s line and how')
  const dir = layer(LINES, [...five, ev('done', 'plan'), point(), late])
  const r = readLayerOver(dir)
  t.alike([r.list.length, r.events.length, place(r.w.position), r.w.placed.at(-1)], [list.length, 7, 'commit@5', { index: 1, how: 'above' }], 'a layer read, walked, every entry placed')
  rmSync(dir, { recursive: true, force: true })
})

test('the walk: an entry whose label is no line placed with the step under way, its state unchanged', (t) => {
  const profile = { ...ev('signed-off', 'implementer', 'task-leader', 'the profile set off with the collaborator'), with: 'collaborator' }
  const pr = [...head('module'), ev('done', 'module', 'implementer')]
  const open = walked(t, 'a profile\'s sign-off, module open: on module, still open', [...pr, profile], list, 'module', 'module', { open: true, index: 8, underway: list[8] })
  t.alike(open.placed.at(-1), { index: 8, how: 'under way' })
  const ended = walked(t, 'baseline done: the step under way the next, module, its state none', [...head('module'), profile], list, 'baseline', 'module', { underway: list[8] })
  t.alike([ended.placed.at(-1), ended.ended.has(8)], [{ index: 8, how: 'under way' }, false], 'on the next line, nothing ended there')
  const failed = [ev('done', 'open'), ev('failed', 'plan', 'task-leader', 'the plan')]
  walked(t, 'a failure the position\'s, no evaluation after it: the failed line under way', [...failed, ev('done', 'nowhere')], list, 'plan', 'commit@3', { failed: true, underway: list[1] })
  const evaluated = parseList(page(LINES.flatMap(l => l.includes('] plan: ') ? [l, evaluationLine(list[1])] : [l])))
  walked(t, 'its evaluation added: under way', [...failed, ev('done', 'nowhere')], evaluated, 'plan', 'evaluate plan', { failed: true, underway: evaluated[2] })
  walked(t, 'the list\'s end: the last line under way', [...upTo, ev('done', 'close'), ev('done', 'nowhere')], list, 'close', null, { underway: list.at(-1) })
  const none = walked(t, 'nothing placed yet: no step under way, not placed', [ev('done', 'nowhere')], list, null, 'open', { index: -1, underway: null })
  t.alike(none.placed, [null])
  t.alike(walk(list, []).underway, null, 'the log empty: none')
})

test('the walk: its limit, a line repeated directly below the position not reached, each entry naming it on the position', (t) => {
  const copied = parseList(page(LINES.flatMap(l => l.includes('] module: ') ? [l, l] : [l])))
  const open = [...head('module'), ev('done', 'module', 'implementer'), ev('done', 'module', 'implementer', 'its copy meant')]
  walked(t, 'module open, done again: on the position, the copy not reached', open, copied, 'module', 'module', { index: 8, open: true })
  walked(t, 'signed off: on the position, the copy next', [...open, ev('signed-off', 'module', 'reviewer')], copied, 'module', 'module', { index: 8, open: false })
  walked(t, 'the copy\'s done: on the position again, signed off, never reopened', [...open, ev('signed-off', 'module', 'reviewer'), ev('done', 'module', 'implementer')], copied, 'module', 'module', { index: 8, open: false })
})

test('the entries read as written: parseEntries, readEntries, their shape not checked again; a line not JSON, or unended, thrown', (t) => {
  const odd = { ...ev('done', 'plan'), by: 'session' }
  const text = JSON.stringify(ev('done', 'open')) + '\n' + JSON.stringify(odd) + '\n'
  t.alike(parseEntries(text)[1], odd, 'an entry not of the shape, as written')
  t.exception(() => parseLog(text), /steps\.jsonl:2: not a step log entry/, 'parseLog\'s check as it was')
  t.alike(parseEntries(''), [], 'empty')
  const dir = scratch('cpi-entries-')
  t.alike(readEntries(join(dir, 'steps.jsonl')), [], 'no file')
  rmSync(dir, { recursive: true, force: true })
  t.exception(() => parseEntries('{"event":\n', 'log'), /log:1: not a JSON line/)
  t.exception(() => parseEntries(text.slice(0, -1)), /steps\.jsonl: its last line unended/)
})

test('the log\'s entries: each of the shape, its step a label with its pointer, a bad one refused', (t) => {
  for (const event of EVENTS) {
    const e = { ...ev(event, 'package', { 'signed-off': 'reviewer', checkpoint: 'task-leader' }[event] ?? 'implementer'), ...(event === 'checkpoint' ? { outcome: 'approved' } : {}) }
    t.alike(checkEvent(e), e, `${event}, checked`)
  }
  for (const by of ACTORS) t.ok(checkEvent(ev('done', by === 'researcher' ? 'plan' : 'digest', by)), `by ${by}`)
  t.ok(checkEvent(ev('done', 'commit')), 'a commit line by its label')
  for (const o of OUTCOMES) t.ok(checkEvent({ ...ev('done', 'evaluate push'), outcome: o }), `an evaluation's done, its label and pointer, outcome ${o}`)
  t.exception(() => checkEvent({ ...ev('done', 'plan'), line: 2 }), /line not of the shape/, 'no line named by its position')
  const good = ev('done', 'plan')
  const bad = (e, part) => t.exception(() => checkEvent(e), part)
  bad(null, /not an object/)
  bad({ time: good.time, event: 'done', step: 'plan', by: 'task-leader' }, /no note/)
  bad({ ...good, signed: true }, /signed not of the shape/)
  bad({ time: good.time, event: 'done', by: 'task-leader', note: '' }, /no step/)
  bad({ ...good, step: 4 }, /step not a string/)
  for (const step of ['9.1', 'Plan', 'evaluate push now', 'plan ', '-plan']) bad({ ...good, step }, /step not a label with its pointer where it has one/)
  t.alike(['plan', 'evaluate push', 'commit', '9.1', 'Plan', 'evaluate push now'].map(s => STEP.test(s)), [true, true, true, false, false, false], 'STEP, exported: a step\'s form, as checkEvent checks it')
  bad({ ...good, event: 'started' }, /event not/)
  bad({ ...good, by: 'session' }, /by not/)
  bad({ ...good, time: '10 December' }, /time not an ISO time/)
  t.ok(checkEvent({ ...good, event: 'signed-off', by: 'implementer' }), 'a signed-off by any actor: who signs off not judged')
  bad({ ...good, event: 'failed', note: ' ' }, /without its note/)
  bad({ ...ev('done', 'evaluate push'), outcome: 'later' }, /a done's outcome not resume, route, halt/)
  bad({ ...ev('skipped', 'evaluate push'), outcome: 'halt' }, /an outcome on a done, an evaluation's, or a checkpoint only/)
})

test('the evaluation: evaluate and its pointer, the failed line\'s label; the line it names the nearest above it with that label', (t) => {
  const push = list.find(l => l.label === 'push')
  t.is(evaluationLine(push), '- [C local] evaluate push: push\'s failure; resume, route or halt (the task leader with the collaborator)')
  const twice = parseList(page(LINES.flatMap(l => l.includes('] push: ') ? [l, evaluationLine(push), l, evaluationLine(push), evaluationLine(push)] : [l])))
  const k = twice.findIndex(isEvaluation)
  t.is(failedOf(twice, k).position, push.position, 'the first evaluation, the push above it')
  t.is(failedOf(twice, k + 2).position, push.position + 2, 'the second, the push again, the nearest above it')
  t.is(failedOf(twice, k + 3).position, push.position + 2, 'a second evaluation of the same line, the same label again')
  t.is(failedOf(twice, push.position - 1), twice[push.position - 1], 'a line not an evaluation itself')
  t.is(failedOf(parseList(page([evaluationLine(push)])), 0), null, 'none above it: null')
})

test('the walk: a failure\'s evaluation, its done with its outcome; one without, or an outcome on another line, placed as any', (t) => {
  const failed = [...head('integrate'), ev('failed', 'integrate', 'task-leader', 'integration: a deployed set failed')]
  const integrate = list.find(l => l.label === 'integrate')
  const evaluated = parseList(page(LINES.flatMap(l => l.includes('] integrate: ') ? [l, evaluationLine(integrate)] : [l])))
  walked(t, 'its evaluation in', failed, evaluated, 'integrate', 'evaluate integrate', { failed: true })
  for (const o of OUTCOMES) walked(t, `its outcome ${o}`, [...failed, { ...ev('done', 'evaluate integrate'), outcome: o }], evaluated, 'evaluate integrate', 'release', { failed: false, halted: o === 'halt' })
  walked(t, 'its done without an outcome', [...failed, ev('done', 'evaluate integrate')], evaluated, 'evaluate integrate', 'release', { failed: false, halted: false })
  const bare = walked(t, 'its label without its pointer: not its line, with the step under way, its evaluation', [...failed, ev('done', 'evaluate')], evaluated, 'integrate', 'evaluate integrate', { failed: true })
  t.alike(bare.placed.at(-1), { index: pos('integrate'), how: 'under way' })
  walked(t, 'an outcome on another line', [ev('done', 'open'), { ...ev('done', 'plan'), outcome: 'resume' }], list, 'plan', 'commit@3')
})

test('the log: appended to only, an existing line never rewritten', (t) => {
  const dir = scratch('cpi-log-')
  const file = join(dir, 'steps.jsonl')
  t.alike(readLog(file), [], 'no log yet')
  writeFileSync(file, '')
  t.alike(readLog(file), [], 'a log opened empty')
  const first = append(file, { event: 'done', step: 'open', by: 'task-leader', note: 'opened' })
  const before = readFileSync(file, 'utf8')
  t.is(before, first + '\n', 'the first line')
  t.ok(JSON.parse(first).time, 'its time set')
  const second = append(file, ev('done', 'plan'))
  const third = append(file, { event: 'done', step: 'commit', by: 'task-leader', note: 'the plan committed' })
  const after = readFileSync(file, 'utf8')
  t.ok(after.startsWith(before), 'nothing rewritten')
  t.is(after.slice(before.length), second + '\n' + third + '\n', 'the lines after it')
  t.alike(Object.keys(JSON.parse(second)), ['time', 'event', 'step', 'by', 'note'], 'the fields in order')
  t.alike(Object.keys(JSON.parse(third)), ['time', 'event', 'step', 'by', 'note'], 'a commit line\'s, its step commit, no signedOff')
  const sc = join(dir, 'outcome.jsonl')
  t.alike(Object.keys(JSON.parse(append(sc, { event: 'done', step: 'evaluate push', by: 'task-leader', note: 'resumed', outcome: 'resume' }))), ['time', 'event', 'step', 'by', 'outcome', 'note'], 'an evaluation\'s, its outcome before its note')
  t.exception(() => append(file, { event: 'done', step: '9.2', by: 'task-leader', note: '' }), /step not a label/)
  t.is(readFileSync(file, 'utf8'), after, 'nothing written for a bad one')
  writeFileSync(join(dir, 'steps.md'), LIST)
  walked(t, 'walked from its files', readLog(file), readList(join(dir, 'steps.md')), 'commit@3', 'plan-review')
  writeFileSync(file, after + JSON.stringify({ ...ev('done', 'plan-review'), by: 'session' }) + '\n')
  t.exception(() => readLog(file), /steps\.jsonl:4/, 'a bad line read, named')
  writeFileSync(file, after.slice(0, -1))
  t.exception(() => readLog(file), /unended/)
  t.exception(() => append(file, ev('done', 'plan-review')), /unended/)
  t.is(readFileSync(file, 'utf8'), after.slice(0, -1), 'nothing written to an unended line')
  rmSync(dir, { recursive: true, force: true })
})

test('forward only: the former format refused, its titles not labels, its numbers not steps', (t) => {
  t.exception(() => parseList(page(['- 4. [C cloud] Plan: the plan (the task leader with the collaborator)'])), /line 1: not a step line/, 'a title')
  t.exception(() => parseList(page(['- [A cloud] Commit: 4\'s point, the layer committed and pushed (`commit.js`)'])), /not a step line/, 'its commit line')
  t.exception(() => checkEvent(ev('done', '9.2')), /step not a label/, 'a 9.<n> step')
  t.alike(walk(list, [ev('done', '4')]).placed, [null], 'a number, a label no line has, nothing under way: not placed')
})

test('the headline log\'s entries: with on any entry, checkpoint, researcher of the shape accepted, a malformed one refused; an old entry\'s signedOff accepted and ignored on read, one appended with it refused; who signs off, who checkpoints and the researcher\'s step not judged', (t) => {
  const good = ev('done', 'plan')
  const ok = (e, what) => t.alike(checkEvent(e), e, what)
  const bad = (e, part) => t.exception(() => checkEvent(e), part, String(part))
  ok({ ...ev('signed-off', 'package', 'task-leader'), with: 'collaborator' }, 'signed off with the collaborator, by the task leader')
  for (const o of CHECKPOINTS) ok({ ...ev('checkpoint', 'plan'), outcome: o }, `a checkpoint, outcome ${o}`)
  ok(ev('done', 'plan', 'researcher'), 'the researcher\'s run at plan')
  ok({ ...ev('signed-off', 'package', 'reviewer'), with: 'collaborator' }, 'with the collaborator by the reviewer: who signs off not judged')
  ok({ ...ev('signed-off', 'package', 'task-leader') }, 'by the task leader, no with: not judged')
  bad({ ...ev('signed-off', 'package', 'task-leader'), with: 'human' }, /with not collaborator/)
  ok({ ...good, with: 'collaborator' }, 'with on a done')
  ok({ ...ev('checkpoint', 'plan'), outcome: 'approved', with: 'collaborator' }, 'with on a checkpoint')
  ok({ ...ev('failed', 'plan', 'task-leader', 'the plan'), with: 'collaborator' }, 'with on a failed')
  bad({ ...good, with: 'human' }, /with not collaborator/)
  bad({ ...ev('checkpoint', 'plan') }, /a checkpoint without its outcome \(approved, decided\)/)
  bad({ ...ev('checkpoint', 'plan'), outcome: 'resume' }, /a checkpoint's outcome not approved, decided/)
  ok({ ...ev('checkpoint', 'plan', 'reviewer'), outcome: 'approved' }, 'a checkpoint by another actor: who wrote it not judged')
  bad({ ...good, outcome: 'approved' }, /a done's outcome not resume, route, halt/)
  bad({ ...ev('failed', 'plan'), outcome: 'decided' }, /an outcome on a done, an evaluation's, or a checkpoint only/)
  ok(ev('done', 'plan-review', 'researcher'), 'the researcher\'s entry on another line: not judged')
  ok(ev('failed', 'plan', 'researcher'), 'the researcher\'s failed: not judged')
  // an old entry's signedOff: accepted on read, read by nothing, never
  // appended
  const old = [ev('done', 'open'), ev('done', 'plan'), { ...point(), signedOff: true }]
  ok(old[2], 'an old commit line\'s done, signedOff true')
  ok({ ...point(), signedOff: false }, 'signedOff false')
  bad({ ...point(), signedOff: 'yes' }, /signedOff not true or false/)
  bad({ ...ev('signed-off', 'package', 'reviewer'), signedOff: true }, /signedOff on a done only/)
  const text = old.map(e => JSON.stringify(e) + '\n').join('')
  t.alike(parseLog(text), old, 'read as written')
  const ignored = ['position', 'index', 'open', 'next', 'underway'].map(k => walk(list, old.map(({ signedOff, ...e }) => e))[k])
  t.alike(['position', 'index', 'open', 'next', 'underway'].map(k => walk(list, parseLog(text))[k]), ignored, 'walked as without it')
  t.alike(closing(list, walk(list, parseLog(text).slice(0, 2))), closing(list, walk(list, old.slice(0, 2))), 'closing as without it')
  const dir = scratch('cpi-log-')
  try {
    const file = join(dir, 'steps.jsonl')
    t.alike(Object.keys(JSON.parse(append(file, { event: 'signed-off', step: 'module', by: 'task-leader', note: 'settled', with: 'collaborator' }))), ['time', 'event', 'step', 'by', 'with', 'note'], 'with after by')
    t.alike(Object.keys(JSON.parse(append(file, { event: 'checkpoint', step: 'module', by: 'task-leader', note: 'approved', outcome: 'approved', with: 'collaborator' }))), ['time', 'event', 'step', 'by', 'with', 'outcome', 'note'], 'with on a checkpoint, before its outcome')
    const before = readFileSync(file, 'utf8')
    t.exception(() => append(file, { event: 'done', step: 'commit', by: 'task-leader', note: 'committed', signedOff: true }), /signedOff no longer written/, 'appended with signedOff: refused')
    t.is(readFileSync(file, 'utf8'), before, 'nothing written')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('the walk: a signed-off with the collaborator placed as any, on any line', (t) => {
  const settled = { ...ev('signed-off', 'module', 'task-leader', 'settled with the collaborator'), with: 'collaborator' }
  walked(t, 'module settled with the collaborator', [...head('module'), ev('done', 'module', 'implementer'), settled], list, 'module', 'commit@10', { open: false })
  walked(t, 'plan-review settled with the collaborator', [...head('plan-review'), { ...ev('signed-off', 'plan-review', 'task-leader'), with: 'collaborator' }], list, 'plan-review', 'commit@5')
  const toPackage = [...head('package'), ev('done', 'package', 'implementer')]
  walked(t, 'package settled with the collaborator', [...toPackage, { ...ev('signed-off', 'package', 'task-leader'), with: 'collaborator' }], list, 'package', 'commit@12', { open: false })
  walked(t, 'package by the reviewer', [...toPackage, ev('signed-off', 'package', 'reviewer')], list, 'package', 'commit@12')
})

test('the walk: a checkpoint placed by its label on its line, its state unchanged', (t) => {
  const cp = (step, outcome = 'approved') => ({ ...ev('checkpoint', step), outcome })
  const four = [ev('done', 'open'), ev('done', 'plan')]
  walked(t, 'plan done, its checkpoint', [...four, cp('plan')], list, 'plan', 'commit@3', { index: 1 })
  walked(t, 'then its commit', [...four, cp('plan', 'decided'), point()], list, 'commit@3', 'plan-review')
  const nine = [...head('module'), ev('done', 'module', 'implementer'), ev('signed-off', 'module', 'reviewer')]
  walked(t, 'module signed off, its checkpoint', [...nine, cp('module')], list, 'module', 'commit@10', { open: false })
  walked(t, 'the commit, then its checkpoint, on module above', [...nine, point(), cp('module')], list, 'commit@10', 'package')
  // each where it falls: on its line, the walk's state as without it
  const integrate = list.find(l => l.label === 'integrate')
  const evaluated = parseList(page(LINES.flatMap(l => l.includes('] integrate: ') ? [l, evaluationLine(integrate)] : [l])))
  const failed = [...head('integrate'), ev('failed', 'integrate', 'task-leader', 'integration failed'), { ...ev('done', 'evaluate integrate'), outcome: 'resume' }]
  const keys = ['position', 'index', 'open', 'failed', 'halted', 'next', 'underway', 'ended']
  const on = (what, events, c, where, l = list) => {
    const [a, b] = [walk(l, events), walk(l, [...events, c])]
    t.alike(keys.map(k => b[k]), keys.map(k => a[k]), `${what}: the state unchanged`)
    t.alike(b.placed.at(-1), where, `${what}: on its line`)
    t.is(b.last, c, `${what}: the last entry`)
  }
  on('before any line', [], cp('open'), { index: 0, how: 'down' })
  on('on a line below the position', four, cp('plan-review'), { index: 3, how: 'down' })
  on('twice', [...four, cp('plan')], cp('plan'), { index: 1, how: 'down' })
  on('on a line above the position, after its commit', [...four, point()], cp('plan'), { index: 1, how: 'above' })
  on('a sign-off awaited', [...head('module'), ev('done', 'module', 'implementer')], cp('module'), { index: 8, how: 'down' })
  on('on a skipped line, the position', head('baseline'), cp('update'), { index: 6, how: 'down' })
  on('after a failure', [...four, point(), ev('done', 'plan-review'), ev('failed', 'plan-review', 'task-leader', 'back to plan')], cp('plan-review'), { index: 3, how: 'down' })
  on('on a failure\'s evaluation', failed, cp('evaluate integrate'), { index: pos('integrate'), how: 'down' }, evaluated)
  on('a label that is no line: with the step under way', four, cp('implementer', 'decided'), { index: 2, how: 'under way' })
})

test('closedBy: a commit line closes each line before it, back to the commit line above, or the list\'s start', (t) => {
  t.alike(closedBy(list, commitAfter('plan') - 1).map(named), ['open', 'plan'], 'from the list\'s start')
  t.alike(closedBy(list, commitAfter('plan-review') - 1).map(named), ['plan-review'], 'the one line')
  t.alike(closedBy(list, commitAfter('module') - 1).map(named), ['setup', 'update', 'baseline', 'module'], 'every line between')
  t.alike(closedBy(list, commitAfter('closing-review') - 1).map(named), ['package-test', 'closing-review'])
  const together = parseList(page([LINES[1], commit(), commit()]))
  t.alike(closedBy(together, 2), [], 'directly after a commit line: none')
})

test('closing: the commit line next, the lines it closes and the last one\'s ending entry from the walk, never refused', (t) => {
  const four = [ev('done', 'open'), ev('done', 'plan', 'task-leader', 'the plan made')]
  const c = closing(list, walk(list, four))
  t.alike([c.line.position, c.closed.map(named), c.ending.note], [commitAfter('plan'), ['open', 'plan'], 'the plan made'], 'plan done: its commit line next')
  t.alike(Object.keys(c), ['line', 'closed', 'ending'], 'no signedOff')
  const five = [...four, point(), ev('done', 'plan-review'), ev('signed-off', 'plan-review', 'reviewer', 'the plan signed off')]
  const s = closing(list, walk(list, five))
  t.alike([s.closed.map(named), s.ending.note], [['plan-review'], 'the plan signed off'], 'plan-review signed off: its commit line next')
  t.is(closing(list, walk(list, [ev('done', 'open')])), null, 'a line not a commit line next: none')
  const awaited = closing(list, walk(list, five.slice(0, -1)))
  t.alike([awaited.line.position, awaited.closed.map(named), awaited.ending.event], [commitAfter('plan-review'), ['plan-review'], 'done'], 'plan-review done, its sign-off awaited: closed as it is, never refused')
  t.is(closing(list, walk(list, [...four, point(), ev('done', 'plan-review'), ev('failed', 'plan-review', 'task-leader', 'the plan review failed')])), null, 'plan-review failed, its commit line after it: none, its evaluation next')
  t.alike(walk(list, five).ended.get(pos('plan-review') - 1).event, 'signed-off', 'ended: each line\'s ending entry by its index')
  // two lines signing off between two commit lines, one not signed off:
  // closed as they are
  const both = parseList(page([LINES[1], commit(), LINES[8], LINES[10], commit()]))
  const done = [ev('done', 'plan'), point(), ev('done', 'module', 'implementer'), ev('done', 'package', 'implementer'), ev('signed-off', 'package', 'reviewer')]
  const d = closing(both, walk(both, done))
  t.alike([d.closed.map(named), d.ending.event], [['module', 'package'], 'signed-off'], 'module ended on its done: closed as it is')
  const none = parseList(page([LINES[1], commit(), commit()]))
  const e = closing(none, walk(none, [ev('done', 'plan'), point()]))
  t.alike([e.closed, e.ending], [[], null], 'a commit line closing none: no ending')
  // after a failure's evaluation, the commit closes the line failed and its
  // evaluation
  const k = pos('closing-review') - 1
  const routed = parseList(page(LINES.flatMap((l, j) => j === k ? [l, evaluationLine(list[k]), commit()] : [l])))
  const eleven = [...head('closing-review'), ev('done', 'closing-review'), ev('failed', 'closing-review', 'task-leader', 'the closing review: a change'), { ...ev('done', 'evaluate closing-review', 'task-leader', 'a plan reset'), outcome: 'route' }]
  const r = closing(routed, walk(routed, eleven))
  t.alike([r.closed.map(named), r.ending.note], [['package-test', 'closing-review', 'evaluate closing-review'], 'a plan reset'], 'the commit after closing-review\'s evaluation closes it')
  walked(t, 'the commit after closing-review\'s evaluation', [...eleven, point()], routed, `commit@${k + 3}`, `commit@${k + 4}`)
})

test('the walk: a sign-off line with a done before or after its signed-off never reopened; one with no signed-off its sign-off awaited', (t) => {
  const pr = [...head('module'), ev('done', 'module', 'implementer')]
  walked(t, 'done, no signed-off: awaited', pr, list, 'module', 'module', { open: true })
  walked(t, 'a fix\'s done between rounds: awaited still', [...pr, ev('done', 'module', 'task-leader', 'round 1\'s points fixed')], list, 'module', 'module', { open: true })
  const signed = [...pr, ev('done', 'module', 'task-leader', 'a fix'), ev('signed-off', 'module', 'reviewer')]
  walked(t, 'signed off after the fixes', signed, list, 'module', 'commit@10', { open: false })
  const after = walked(t, 'a done after its signed-off: never reopened', [...signed, ev('done', 'module', 'task-leader', 'a fix after the sign-off')], list, 'module', 'commit@10', { open: false })
  t.is(after.ended.get(8).note, 'a fix after the sign-off', 'its ending the done')
  const c = closing(list, after)
  t.alike([c.line.position, c.ending.note], [commitAfter('module'), 'a fix after the sign-off'], 'its commit next, its note the done\'s')
  walked(t, 'signed off before its done', [...head('module'), ev('signed-off', 'module', 'reviewer'), ev('done', 'module', 'implementer')], list, 'module', 'commit@10', { open: false })
  walked(t, 'a sign-off line failed after its done: failed, not open', [...pr, ev('failed', 'module', 'task-leader', 'its review failed')], list, 'module', 'commit@10', { open: false, failed: true })
})

test('the report: each case of the list and the log detected, a line each; none where there is none', (t) => {
  const kinds = r => r.map(c => `${c.case} ${c.step}`)
  const cp = step => ({ ...ev('checkpoint', step), outcome: 'approved' })
  t.alike(CASES, ['unsigned', 'unchecked', 'unevaluated', 'late', 'unrouted', 'handover'])
  t.alike(report(list, []), [], 'nothing placed: none')
  // the whole list logged, every review signed off, every C line its
  // checkpoint: none
  const clean = upTo.flatMap(e => e.event === 'signed-off' || (e.event === 'done' && ['plan', 'module', 'package', 'digest'].includes(e.step)) ? [e, cp(e.step)] : [e])
  t.alike(report(list, clean), [], 'every case cleared: none')
  const r = report(list, upTo)
  t.alike(kinds(r), ['unchecked plan', 'unchecked plan-review', 'unchecked module', 'unchecked package', 'unchecked closing-review', 'unchecked digest'], 'each C line with no checkpoint, a line each')
  t.alike(r[0], { case: 'unchecked', step: 'plan', position: 2, said: 'plan: a C line, no checkpoint with the collaborator' })
  // a review with no signed-off, closed by its commit
  const unsigned = [...head('module'), ev('done', 'module', 'implementer'), cp('module'), point()]
  t.alike(kinds(report(list, unsigned)).filter(k => k.startsWith('unsigned')), ['unsigned module'], 'module closed with its review, no signed-off')
  t.alike(kinds(report(list, unsigned, { lines: closedBy(list, commitAfter('module') - 1) })), ['unsigned module'], 'the lines a commit closes alone')
  t.alike(kinds(report(list, [...head('module'), ev('signed-off', 'implementer', 'task-leader'), cp('implementer')], { lines: [list[8]] })), ['unsigned module', 'unchecked module'], 'a profile\'s sign-off under way: neither the line\'s sign-off nor its checkpoint')
  // a failure with no evaluation after it
  const failing = [ev('done', 'open'), ev('failed', 'plan', 'task-leader', 'the plan'), cp('plan')]
  t.alike(kinds(report(list, failing)), ['unevaluated plan'], 'plan failed, no evaluation after it')
  const evaluated = parseList(page(LINES.flatMap(l => l.includes('] plan: ') ? [l, evaluationLine(list[1])] : [l])))
  t.alike(kinds(report(evaluated, failing)), [], 'its evaluation added: none')
  // an evaluation logged after its route's lines; a route not in the list
  const k = pos('closing-review') - 1
  const reset = (route) => parseList(page(LINES.flatMap((l, j) => j === k ? [l, evaluationLine(list[k]), ...route] : [l])))
  const fix = '- 9.3. [C cloud] fix: plan.md\'s item 3; route: fix (the implementer, then the reviewer)'
  const whole = reset([commit(), fix, LINES[pos('package-test') - 1], LINES[k]])
  const failed = [...clean.slice(0, clean.findIndex(e => e.step === 'closing-review')), ev('done', 'closing-review'), ev('failed', 'closing-review', 'task-leader', 'a change found'), cp('closing-review')]
  const routed = { ...ev('done', 'evaluate closing-review', 'task-leader', 'a plan reset'), outcome: 'route' }
  // closing-review failed, never signed off: that case beside
  t.alike(kinds(report(whole, [...failed, routed, point()])), ['unsigned closing-review'], 'the route in the list, its evaluation before its lines: none of the route\'s')
  t.alike(kinds(report(whole, [...failed, point(), ev('done', 'fix', 'implementer'), routed])), ['unsigned closing-review', 'late evaluate closing-review', 'unsigned fix', 'unchecked fix'], 'its evaluation logged after an entry on its route\'s lines, fix done there')
  const short = report(reset([commit(), fix, LINES[k]]), [...failed, routed, point()])
  t.alike(kinds(short), ['unsigned closing-review', 'unrouted evaluate closing-review'], 'closing-review routed back without package-test')
  t.is(short[1].said, 'evaluate closing-review: its route\'s package-test not in the list after it')
  t.alike(kinds(report(reset([fix, LINES[k]]), [...failed, routed])).at(-1), 'unrouted evaluate closing-review', 'without its commit')
  const resumed = { ...ev('done', 'evaluate closing-review', 'task-leader', 'resumed'), outcome: 'resume' }
  t.alike(kinds(report(whole, [...failed, point(), ev('done', 'fix', 'implementer'), resumed])).filter(c => c.startsWith('late')), [], 'a resume placed above: not late, no route')
  // a route clause the report cannot read: not read, never thrown
  const odd = parseList(page(LINES.map((l, j) => j === k ? l.replace('; route: commit, item n, package-test, closing-review', '; route: Not A Route') : l).flatMap((l, j) => j === k ? [l, evaluationLine(list[k]), commit()] : [l])))
  t.alike(kinds(report(odd, [...failed, routed, point()])), ['unsigned closing-review'], 'closing-review\'s route clause unread: no unrouted, nothing thrown')
  t.alike(kinds(report(odd, [...failed, routed, point()], { lines: closedBy(odd, k + 2) })), ['unsigned closing-review'], 'a commit\'s report over it, nothing thrown')
  const pushed = [...clean.slice(0, clean.findIndex(e => e.step === 'push')), ev('failed', 'push', 'task-leader', 'refused')]
  const pushList = parseList(page(LINES.flatMap(l => l.includes('] push: ') ? [l, evaluationLine(list[pos('push') - 1])] : [l])))
  t.alike(kinds(report(pushList, [...pushed, { ...ev('done', 'evaluate push', 'task-leader', 'a rerun'), outcome: 'route' }])), ['unrouted evaluate push'], 'push carrying no route: push itself again, not there')
  t.alike(kinds(report(pushList, [...pushed, { ...ev('done', 'evaluate push', 'task-leader', 'resumed'), outcome: 'resume' }])), [], 'resumed: no route')
  // the tool log: a cloud line after the handover to local
  const handed = clean.slice(0, clean.findIndex(e => e.step === 'push'))
  const at = Date.parse(handed.at(-1).time)
  const line = (ms, step) => ({ time: new Date(at + ms).toISOString(), task_step: step, level: 'info', event: 'cpi.task.next.answered', line: 'x' })
  const tool = [line(-1000, 'closing-review'), line(1000, null), line(2000, 'push'), line(3000, 'commit'), line(4000, 'closing-review'), line(5000, 'digest')]
  const h = report(list, [...handed, ev('done', 'push')], { tool })
  t.alike(kinds(h), ['handover commit'], 'after the handover to local, cloud lines alone')
  t.is(h[0].said, 'commit: 2 cloud tool-log lines after its handover to local, the first cpi.task.next.answered (closing-review)')
  t.is(h[0].position, pos('closing-review') + 1, 'on the handover\'s commit line')
  const back = clean.slice(0, clean.findIndex(e => e.step === 'digest'))
  const later = Date.parse(back.at(-1).time) - at
  t.alike(kinds(report(list, back, { tool: [line(later + 1000, 'digest'), line(later + 2000, 'closing-review')] })), [], 'once handed back to cloud: none')
  t.alike(kinds(report(list, back, { tool: [line(later - 1000, 'digest')] })), ['handover commit'], 'before it: a case')
})

test('the walk: the researcher\'s run, the one entry not placed, wherever it is', (t) => {
  const run = ev('done', 'plan', 'researcher', 'the legwork: research/')
  walked(t, 'the researcher\'s run, plan not yet reached', [ev('done', 'open'), run], list, 'open', 'plan', { index: 0 })
  walked(t, 'then plan done', [ev('done', 'open'), run, ev('done', 'plan')], list, 'plan', 'commit@3')
  walked(t, 'before any line', [run], list, null, 'open', { index: -1, last: run })
  walked(t, 'after plan', [ev('done', 'open'), ev('done', 'plan'), run], list, 'plan', 'commit@3', { last: run })
  walked(t, 'on another line, after a failure', [ev('done', 'open'), ev('failed', 'plan', 'task-leader', 'the plan'), ev('done', 'nowhere', 'researcher')], list, 'plan', 'commit@3', { failed: true })
  const skipped = parseList(page(['- 4. [N/A cloud] plan: none (the task leader with the collaborator)']))
  walked(t, 'plan N/A', [run], skipped, null, 'plan')
})
