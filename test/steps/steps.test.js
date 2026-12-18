// lib/steps.js: the template's list and a task's copy of it (stand-in.js,
// the lines by label, numbers for order and groups, commit lines, a side
// change) parsed; logs walked with it (the position and the next line at
// several points), each entry naming its line by its label, a commit line
// by its position; entries of the log's shape checked, the log appended to
// only; the former format refused; the headline log's entries (with,
// checkpoint, signedOff, the researcher) of the shape accepted, malformed
// refused. The walk places, it does not judge: each entry at the first
// line naming it from the position down, a repeated label below the
// position; one naming no line there thrown, the one throw (walkOver, for
// cpi/task, keeping it, going on over it); a checkpoint and the
// researcher's run placing nothing. The entries read as written, unchecked
// (parseEntries, readEntries, cpi/task's). A commit line closing each
// line back to the commit line above; an evaluation the nearest line above
// with its pointer's label.
import test from 'brittle'
import { readFileSync, writeFileSync, rmSync } from 'bare-fs'
import { join } from 'bare-path'
import { parseList, parseLine, readList, checkEvent, STEP, readLog, append, walk, walkOver, parseEntries, readEntries, readLayerOver, parseLog, closing, closedBy, failedOf, named, signs, isCommit, isEvaluation, evaluationLine, EVENTS, ACTORS, OUTCOMES, CHECKPOINTS } from '../../index.js'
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
  log.push(point(false))
  walked(t, 'plan\'s commit done', log, list, 'commit@3', 'plan-review')
  log.push(ev('done', 'plan-review'))
  walked(t, 'plan-review done, not yet signed off', log, list, 'plan-review', 'plan-review', { open: true })
  log.push(ev('signed-off', 'plan-review', 'reviewer'), point(true), ev('done', 'setup'), ev('skipped', 'update', 'task-leader', 'N/A: no module moved on'), ev('done', 'baseline'))
  walked(t, 'baseline done', log, list, 'baseline', 'module')
  log.push(ev('done', 'module', 'implementer'), ev('done', 'module', 'implementer', 'a review\'s points applied'))
  walked(t, 'module done again', log, list, 'module', 'module', { open: true })
  log.push(ev('signed-off', 'module', 'reviewer'))
  walked(t, 'module signed off', log, list, 'module', 'commit@10', { open: false })
  log.push(point(true), ev('done', 'package', 'implementer'), ev('signed-off', 'package', 'reviewer'), point(true), ev('done', 'package-test'))
  walked(t, 'package-test done', log, list, 'package-test', 'closing-review')
  log.push(ev('signed-off', 'closing-review', 'reviewer'), point(true))
  const side = walked(t, 'closing-review\'s commit done', log, list, 'commit@15', 'push')
  t.alike([side.position.side, side.next.side], ['cloud', 'local'], 'the side change, the next line\'s side')
  log.push(ev('done', 'push'), ev('done', 'integrate'))
  walked(t, 'integrate done', log, list, 'integrate', 'release')
  log.push(ev('done', 'release'), ev('done', 'ripple'), point(false), ev('done', 'digest', 'digester'), point(false))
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
  failing.push(routed('evaluate closing-review', 'a plan reset'), point(false), ev('done', 'fix', 'implementer'), ev('signed-off', 'fix', 'reviewer'), ev('done', 'package-test'), ev('signed-off', 'closing-review', 'reviewer'))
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
  t.exception(() => walk(halting, [...halted, resumed]), /names no line at or below the position, evaluate module/, 'halted, no new evaluation after it: the halted line not named again')
  walked(t, 'the last entry a checkpoint: the position\'s state still', [...halted, { ...ev('checkpoint', 'plan'), outcome: 'approved' }], halting, 'evaluate module', 'package', { halted: true })
})

test('the walk: each entry placed at the first line naming it from the position down; one naming no line at or below the position thrown', (t) => {
  const placed = (what, events, position, next, more, l = list) => walked(t, what, events, l, position, next, more)
  const thrown = (events, part, l = list) => t.exception(() => walk(l, events), part, String(part))
  placed('plan-review after open, plan passed over', [ev('done', 'open'), ev('done', 'plan-review')], 'plan-review', 'plan-review', { open: true })
  placed('plan-review after plan, its commit line passed over', [ev('done', 'open'), ev('done', 'plan'), ev('done', 'plan-review')], 'plan-review', 'plan-review', { index: 3 })
  placed('a line not N/A skipped', [ev('skipped', 'open')], 'open', 'plan')
  placed('an item signed off before its done', [...head('module'), ev('signed-off', 'module', 'reviewer')], 'module', 'commit@10', { open: false })
  placed('a line not signed off, signed off', [ev('signed-off', 'open', 'reviewer')], 'open', 'plan')
  placed('plan-review open, its commit line done', [ev('done', 'open'), ev('done', 'plan'), point(false), ev('done', 'plan-review'), ev('done', 'commit')], 'commit@5', 'setup', { open: false })
  placed('a commit line\'s entry at the first commit line from the position down', [ev('done', 'open'), ev('done', 'commit')], 'commit@3', 'plan-review')
  placed('close logged', [...upTo, ev('done', 'close')], 'close', null)
  // labels repeat: placed below the position, execution going only down
  const routed = parseList(page(LINES.flatMap(l => l.includes('] plan-review: ') ? [l, LINES[1], LINES[2], l] : [l])))
  const five = [ev('done', 'open'), ev('done', 'plan'), point(false), ev('done', 'plan-review')]
  placed('plan-review done, its route added after it, plan again below it', [...five, ev('done', 'plan', 'task-leader', 'plan again')], 'plan', 'commit@6', { index: 4 }, routed)
  placed('then plan-review again, below it, signed off on it', [...five, ev('done', 'plan'), point(false), ev('done', 'plan-review'), ev('signed-off', 'plan-review', 'reviewer')], 'plan-review', 'commit@8', { index: 6, open: false }, routed)
  placed('plan-review\'s route walked through to its commit', [...five, ev('done', 'plan'), point(false), ev('done', 'plan-review'), ev('signed-off', 'plan-review', 'reviewer'), point(true)], 'commit@8', 'setup', { index: 7 }, routed)
  placed('module open, done again: on the position', [...head('module'), ev('done', 'module', 'implementer'), ev('done', 'module', 'implementer', 'a review\'s points applied')], 'module', 'module', { index: 8, open: true })
  thrown([...five, ev('done', 'plan'), point(false), ev('done', 'plan')], /entry 7 \(done plan\): names no line at or below the position, commit; not placed/, routed)
  thrown([...upTo, ev('done', 'close'), ev('done', 'commit')], /entry \d+ \(done commit\): names no line at or below the position, close/) // no commit line at or below the position
  thrown(upTo, /entry \d+ \(done digest\): names no line at or below the position, commit/, list.slice(0, -3)) // past the list's end
  thrown([ev('done', 'nowhere')], /names no line at or below the position, none yet/)
})

test('the walk: its limit, a line repeated directly below the position not reached, each entry naming it on the position', (t) => {
  const copied = parseList(page(LINES.flatMap(l => l.includes('] module: ') ? [l, l] : [l])))
  const open = [...head('module'), ev('done', 'module', 'implementer'), ev('done', 'module', 'implementer', 'its copy meant')]
  walked(t, 'module open, done again: on the position, the copy not reached', open, copied, 'module', 'module', { index: 8, open: true })
  walked(t, 'signed off: on the position, the copy next', [...open, ev('signed-off', 'module', 'reviewer')], copied, 'module', 'module', { index: 8, open: false })
  walked(t, 'the copy\'s done: on the position again', [...open, ev('signed-off', 'module', 'reviewer'), ev('done', 'module', 'implementer')], copied, 'module', 'module', { index: 8, open: true })
})

test('walkOver: an entry naming no line at or below the position kept, not thrown, the walk going on over it; an in-order log walk\'s', (t) => {
  const inOrder = [ev('done', 'open'), ev('done', 'plan'), point(false), ev('done', 'plan-review')]
  const { unplaced, ...over } = walkOver(list, inOrder)
  t.alike(unplaced, [], 'in order, none kept')
  t.alike(over, walk(list, inOrder), 'in order, walk\'s own')
  const late = ev('done', 'open', 'task-leader', 'open again, out of order')
  const out = [ev('done', 'open'), ev('done', 'plan'), late, point(false)]
  const w = walkOver(list, out)
  t.alike(w.unplaced, [{ n: 3, entry: late }], 'the entry not placed, by its line in the log')
  t.alike([place(w.position), place(w.next), w.index], ['commit@3', 'plan-review', 2], 'the walk gone on over it, the entries after it placed')
  t.alike(w.last, out.at(-1), 'the last entry the log\'s, placed')
  t.alike(walkOver(list, [...out, late]).last, out.at(-1), 'an unplaced entry last: last the last placed')
  t.alike(walk(list, out.slice(0, 2)).last, out[1], 'walk\'s last as it was')
  t.exception(() => walk(list, out), /entry 3 \(done open\): names no line at or below the position, plan; not placed/, 'walk\'s throw as it was')
  const none = walkOver(list, [ev('done', 'nowhere')])
  t.alike([none.position, none.index, place(none.next), none.unplaced.map(u => u.n)], [null, -1, 'open', [1]], 'none placed: no position')
  const dir = layer(LINES, out)
  const r = readLayerOver(dir)
  t.alike([r.list.length, r.events.length, r.w.unplaced.map(u => u.n), place(r.w.position)], [list.length, 4, [3], 'commit@3'], 'a layer read, walked over')
  rmSync(dir, { recursive: true, force: true })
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
  t.exception(() => walk(evaluated, [...failed, ev('done', 'evaluate')]), /names no line/, 'its label without its pointer: not its line')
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
  const third = append(file, { event: 'done', step: 'commit', by: 'task-leader', note: 'the plan committed', signedOff: false })
  const after = readFileSync(file, 'utf8')
  t.ok(after.startsWith(before), 'nothing rewritten')
  t.is(after.slice(before.length), second + '\n' + third + '\n', 'the lines after it')
  t.alike(Object.keys(JSON.parse(second)), ['time', 'event', 'step', 'by', 'note'], 'the fields in order')
  t.alike(Object.keys(JSON.parse(third)), ['time', 'event', 'step', 'by', 'signedOff', 'note'], 'a commit line\'s, its step commit, signedOff before its note')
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
  t.exception(() => walk(list, [ev('done', '4')]), /names no line/, 'a number, a label no line has: not placed')
})

test('the headline log\'s entries: with, checkpoint, signedOff, researcher of the shape accepted, malformed refused; who signs off, who checkpoints and the researcher\'s step not judged', (t) => {
  const good = ev('done', 'plan')
  const ok = (e, what) => t.alike(checkEvent(e), e, what)
  const bad = (e, part) => t.exception(() => checkEvent(e), part, String(part))
  ok({ ...ev('signed-off', 'package', 'task-leader'), with: 'collaborator' }, 'signed off with the collaborator, by the task leader')
  for (const o of CHECKPOINTS) ok({ ...ev('checkpoint', 'plan'), outcome: o }, `a checkpoint, outcome ${o}`)
  ok({ ...ev('done', 'commit'), signedOff: true }, 'a done, signedOff true')
  ok({ ...ev('done', 'commit'), signedOff: false }, 'a done, signedOff false')
  ok(ev('done', 'plan', 'researcher'), 'the researcher\'s run at plan')
  ok({ ...ev('signed-off', 'package', 'reviewer'), with: 'collaborator' }, 'with the collaborator by the reviewer: who signs off not judged')
  ok({ ...ev('signed-off', 'package', 'task-leader') }, 'by the task leader, no with: not judged')
  bad({ ...ev('signed-off', 'package', 'task-leader'), with: 'human' }, /with not collaborator/)
  bad({ ...good, with: 'collaborator' }, /with on a signed-off only/)
  bad({ ...ev('checkpoint', 'plan') }, /a checkpoint without its outcome \(approved, decided\)/)
  bad({ ...ev('checkpoint', 'plan'), outcome: 'resume' }, /a checkpoint's outcome not approved, decided/)
  ok({ ...ev('checkpoint', 'plan', 'reviewer'), outcome: 'approved' }, 'a checkpoint by another actor: who wrote it not judged')
  bad({ ...good, outcome: 'approved' }, /a done's outcome not resume, route, halt/)
  bad({ ...ev('failed', 'plan'), outcome: 'decided' }, /an outcome on a done, an evaluation's, or a checkpoint only/)
  bad({ ...ev('done', 'commit'), signedOff: 'yes' }, /signedOff not true or false/)
  bad({ ...ev('signed-off', 'package', 'reviewer'), signedOff: true }, /signedOff on a done only/)
  ok(ev('done', 'plan-review', 'researcher'), 'the researcher\'s entry on another line: not judged')
  ok(ev('failed', 'plan', 'researcher'), 'the researcher\'s failed: not judged')
  const dir = scratch('cpi-log-')
  try {
    t.alike(Object.keys(JSON.parse(append(join(dir, 'steps.jsonl'), { event: 'signed-off', step: 'module', by: 'task-leader', note: 'settled', with: 'collaborator' }))), ['time', 'event', 'step', 'by', 'with', 'note'], 'with after by')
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

test('the walk: a checkpoint places nothing, wherever it is', (t) => {
  const cp = (step, outcome = 'approved') => ({ ...ev('checkpoint', step), outcome })
  const four = [ev('done', 'open'), ev('done', 'plan')]
  walked(t, 'plan done, its checkpoint', [...four, cp('plan')], list, 'plan', 'commit@3', { index: 1 })
  walked(t, 'then its commit', [...four, cp('plan', 'decided'), point(false)], list, 'commit@3', 'plan-review')
  const nine = [...head('module'), ev('done', 'module', 'implementer'), ev('signed-off', 'module', 'reviewer')]
  walked(t, 'module signed off, its checkpoint', [...nine, cp('module')], list, 'module', 'commit@10', { open: false })
  walked(t, 'the commit still saying the sign-off', [...nine, cp('module'), point(true)], list, 'commit@10', 'package')
  // each where the walk once refused it: the walk as without it
  const integrate = list.find(l => l.label === 'integrate')
  const evaluated = parseList(page(LINES.flatMap(l => l.includes('] integrate: ') ? [l, evaluationLine(integrate)] : [l])))
  const failed = [...head('integrate'), ev('failed', 'integrate', 'task-leader', 'integration failed'), { ...ev('done', 'evaluate integrate'), outcome: 'resume' }]
  const nothing = (what, events, c, l = list) => {
    const [a, b] = [walk(l, events), walk(l, [...events, c])]
    t.alike(['position', 'index', 'open', 'failed', 'halted', 'next'].map(k => b[k]), ['position', 'index', 'open', 'failed', 'halted', 'next'].map(k => a[k]), `${what}: nothing placed`)
    t.is(b.last, c, `${what}: the last entry`)
  }
  nothing('before any line', [], cp('open'))
  nothing('on a line below the position', four, cp('plan-review'))
  nothing('twice', [...four, cp('plan')], cp('plan'))
  nothing('on a line above the position', [...four, point(false)], cp('plan'))
  nothing('a sign-off awaited', [...head('module'), ev('done', 'module', 'implementer')], cp('module'))
  nothing('on a skipped line', head('baseline'), cp('update'))
  nothing('after a failure', [...four, point(false), ev('done', 'plan-review'), ev('failed', 'plan-review', 'task-leader', 'back to plan')], cp('plan-review'))
  nothing('on a failure\'s evaluation', failed, cp('evaluate integrate'), evaluated)
})

test('closedBy: a commit line closes each line before it, back to the commit line above, or the list\'s start', (t) => {
  t.alike(closedBy(list, commitAfter('plan') - 1).map(named), ['open', 'plan'], 'from the list\'s start')
  t.alike(closedBy(list, commitAfter('plan-review') - 1).map(named), ['plan-review'], 'the one line')
  t.alike(closedBy(list, commitAfter('module') - 1).map(named), ['setup', 'update', 'baseline', 'module'], 'every line between')
  t.alike(closedBy(list, commitAfter('closing-review') - 1).map(named), ['package-test', 'closing-review'])
  const together = parseList(page([LINES[1], commit(), commit()]))
  t.alike(closedBy(together, 2), [], 'directly after a commit line: none')
})

test('the walk: a commit line\'s signedOff placed as written, not checked; closing says the walk\'s', (t) => {
  const four = [ev('done', 'open'), ev('done', 'plan')]
  t.is(closing(list, walk(list, four)).signedOff, false, 'the walk\'s: no line closed signs off')
  walked(t, 'its done without signedOff', [...four, ev('done', 'commit')], list, 'commit@3', 'plan-review')
  walked(t, 'signedOff true, plan not signed off', [...four, point(true)], list, 'commit@3', 'plan-review')
  const five = [...four, point(false), ev('done', 'plan-review'), ev('signed-off', 'plan-review', 'reviewer')]
  t.is(closing(list, walk(list, five)).signedOff, true, 'the walk\'s, plan-review signed off')
  walked(t, 'signedOff false, plan-review signed off', [...five, point(false)], list, 'commit@5', 'setup')
  walked(t, 'signedOff on a labelled line', [ev('done', 'open'), { ...ev('done', 'plan'), signedOff: false }], list, 'plan', 'commit@3')
  // after a failure's evaluation, the commit closes the line failed and its
  // evaluation
  const k = pos('closing-review') - 1
  const routed = parseList(page(LINES.flatMap((l, j) => j === k ? [l, evaluationLine(list[k]), commit()] : [l])))
  const eleven = [...head('closing-review'), ev('done', 'closing-review'), ev('failed', 'closing-review', 'task-leader', 'the closing review: a change'), { ...ev('done', 'evaluate closing-review', 'task-leader', 'a plan reset'), outcome: 'route' }]
  const c = closing(routed, walk(routed, eleven))
  t.alike([c.closed.map(named), c.signedOff], [['package-test', 'closing-review', 'evaluate closing-review'], false], 'the commit after closing-review\'s evaluation closes it, failed: false')
  walked(t, 'the commit after closing-review\'s evaluation', [...eleven, point(false)], routed, `commit@${k + 3}`, `commit@${k + 4}`)
})

test('closing: the commit line next, the lines it closes, the last one\'s ending entry and signedOff from the walk', (t) => {
  const four = [ev('done', 'open'), ev('done', 'plan', 'task-leader', 'the plan made')]
  const c = closing(list, walk(list, four))
  t.alike([c.line.position, c.closed.map(named), c.ending.note, c.signedOff], [commitAfter('plan'), ['open', 'plan'], 'the plan made', false], 'plan done: its commit line next, not signed off')
  const five = [...four, point(false), ev('done', 'plan-review'), ev('signed-off', 'plan-review', 'reviewer', 'the plan signed off')]
  const s = closing(list, walk(list, five))
  t.alike([s.closed.map(named), s.ending.note, s.signedOff], [['plan-review'], 'the plan signed off', true], 'plan-review signed off: its commit line next, signed off')
  t.is(closing(list, walk(list, [ev('done', 'open')])), null, 'a line not a commit line next: none')
  t.is(closing(list, walk(list, five.slice(0, -1))), null, 'plan-review done, its sign-off awaited: none')
  t.is(closing(list, walk(list, [...four, point(false), ev('done', 'plan-review'), ev('failed', 'plan-review', 'task-leader', 'the plan review failed')])), null, 'plan-review failed, its commit line after it: none, its evaluation next')
  t.alike(walk(list, five).ended.get(pos('plan-review') - 1).event, 'signed-off', 'ended: each line\'s ending entry by its index')
  // two lines signing off between two commit lines: each must end signed off
  const both = parseList(page([LINES[1], commit(), LINES[8], LINES[10], commit()]))
  const done = [ev('done', 'plan'), point(false), ev('done', 'module', 'implementer'), ev('done', 'package', 'implementer'), ev('signed-off', 'package', 'reviewer')]
  const d = closing(both, walk(both, done))
  t.alike([d.closed.map(named), d.signedOff], [['module', 'package'], false], 'module ended on its done: not signed off')
  const signed = [ev('done', 'plan'), point(false), ev('done', 'module', 'implementer'), ev('signed-off', 'module', 'reviewer'), ev('done', 'package', 'implementer'), ev('signed-off', 'package', 'reviewer')]
  t.is(closing(both, walk(both, signed)).signedOff, true, 'each ended on its signed-off: signed off')
  const none = parseList(page([LINES[1], commit(), commit()]))
  const e = closing(none, walk(none, [ev('done', 'plan'), point(false)]))
  t.alike([e.closed, e.ending, e.signedOff], [[], null, false], 'a commit line closing none: not signed off, no ending')
})

test('the walk: the researcher\'s run places nothing, wherever it is', (t) => {
  const run = ev('done', 'plan', 'researcher', 'the legwork: research/')
  walked(t, 'the researcher\'s run, plan not yet reached', [ev('done', 'open'), run], list, 'open', 'plan', { index: 0 })
  walked(t, 'then plan done', [ev('done', 'open'), run, ev('done', 'plan')], list, 'plan', 'commit@3')
  walked(t, 'before any line', [run], list, null, 'open', { index: -1, last: run })
  walked(t, 'after plan', [ev('done', 'open'), ev('done', 'plan'), run], list, 'plan', 'commit@3', { last: run })
  walked(t, 'on another line, after a failure', [ev('done', 'open'), ev('failed', 'plan', 'task-leader', 'the plan'), ev('done', 'nowhere', 'researcher')], list, 'plan', 'commit@3', { failed: true })
  const skipped = parseList(page(['- 4. [N/A cloud] plan: none (the task leader with the collaborator)']))
  walked(t, 'plan N/A', [run], skipped, null, 'plan')
})
