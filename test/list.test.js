// external/route and check, cpi/list's actions, through their handlers with
// a stand-in exec, on stand-in layers, a task's copy of the template
// (stand-in.js): a route's lines printed, to add directly after the
// position, nothing written (the route its line carries, one given, the
// lines given; a label the list's last line with it, as is; item <n>
// drafted from plan.md), again said, wherever the list stands (after a
// failure, a halt, an evaluation logged: the task leader's); the list
// checked, the format only (its lines, its log's entries). Removed after.
import test, { hook } from 'brittle'
import { readFileSync, writeFileSync, rmSync } from 'bare-fs'
import { join } from 'bare-path'
import { route, check, parseList } from '../index.js'
import { layer, ev, point, commit, standInExec, COPY } from './stand-in.js'

const LINES = COPY
const line = label => LINES.find(l => l.includes(`] ${label}: `))
const PLAN = '# Plan\n\n## Items\n\n1. **module**: the module.\n2. **package**: the package.\n3. **`fix`**: what closing-review found.\n'

const dirs = []
const stand = (lines, events = [], more = {}) => { const d = layer(lines, events, more); dirs.push(d); return d }
const textOf = dir => readFileSync(join(dir, 'steps.md'), 'utf8')
const form = (dir, args = [], flags = {}) => ({ protocol: 'cpi', action: 'list', uri: ['.'], args, flags: { at: dir, ...flags } })
// A route run: what it said, its lines (those after its first line), and
// whether the list was written.
const routed = async (dir, args, flags, exec = standInExec()) => {
  const before = textOf(dir)
  const said = await route(exec, form(dir, args, flags))
  return { said, head: said.split('\n')[0], lines: said.split('\n').slice(1), unchanged: textOf(dir) === before, exec }
}

// The log up to a line, as it runs.
const UP_TO = [ev('done', 'open'), ev('done', 'plan'), point(false), ev('done', 'plan-review'), ev('signed-off', 'plan-review', 'reviewer'), point(true), ev('done', 'setup'), ev('done', 'update'), ev('done', 'baseline'), ev('done', 'module', 'implementer'), ev('signed-off', 'module', 'reviewer'), point(true), ev('done', 'package', 'implementer'), ev('signed-off', 'package', 'reviewer'), point(true), ev('done', 'package-test')]
const upTo = label => UP_TO.slice(0, UP_TO.findIndex(e => e.step === label))
const EVAL = (label, side = 'cloud') => `- [C ${side}] evaluate ${label}: ${label}'s failure; resume, route or halt (the task leader with the collaborator)`
const after = (lines, label, put) => lines.flatMap(l => l === line(label) ? [l, ...put] : [l])

test('route --evaluate: a failure\'s evaluation printed, to add directly after the failed line, its side; nothing written', async (t) => {
  const failed = [...upTo('plan-review'), ev('done', 'plan-review'), ev('failed', 'plan-review', 'task-leader', 'back to plan')]
  const dir = stand(LINES, failed)
  const r = await routed(dir, [], { evaluate: true })
  t.is(r.said, `Evaluation: 1 line to add directly after plan-review; nothing written.\n${EVAL('plan-review')}`)
  t.ok(r.unchanged, 'the list as it was')
  t.alike(r.exec.entries.map(e => [e.level, e.event]), [['verbose', 'read'], ['info', 'printed']])
  const there = stand(after(LINES, 'plan-review', [EVAL('plan-review')]), failed)
  const again = await routed(there, [], { evaluate: true })
  t.is(again.said, 'Evaluation already: the line directly after plan-review is the evaluation\'s; nothing to add.', 'added already: said, warned')
  t.is(again.exec.entries.at(-1).level, 'warn')
  t.is((await routed(stand(LINES, [ev('done', 'open')]), [], { evaluate: true })).said, `Evaluation: 1 line to add directly after open; nothing written.\n${EVAL('open')}`, 'no failure: the position\'s line\'s evaluation, not judged')
  await t.exception(route(standInExec(), form(stand(LINES), [], { evaluate: true })), /No position: no line placed yet, none to evaluate/, 'no position: refused')
  const local = stand([line('push')], [ev('failed', 'push', 'task-leader', 'refused')])
  t.is((await routed(local, [], { evaluate: true })).lines[0], EVAL('push', 'local'), 'the failed line\'s side')
  const halted = stand(after(LINES, 'plan-review', [EVAL('plan-review')]), [...failed, { ...ev('done', 'evaluate plan-review', 'task-leader', 'halted'), outcome: 'halt' }])
  t.is((await routed(halted, [], { evaluate: true })).said, `Evaluation: 1 line to add directly after evaluate plan-review; nothing written.\n${EVAL('plan-review')}`, 'a halt: the evaluation again, the line it names')
  const orphan = stand([EVAL('plan-review')], [{ ...ev('done', 'evaluate plan-review', 'task-leader', 'halted'), outcome: 'halt' }])
  await t.exception(route(standInExec(), form(orphan, [], { evaluate: true })), /No line to evaluate: evaluate plan-review names no line above it/, 'an evaluation naming no line above it: refused')
})

test('route: after a failure, no evaluation in, the route printed to add directly after the failed line; a label the list\'s last line with it, as is', async (t) => {
  const dir = stand(LINES, [...upTo('plan-review'), ev('done', 'plan-review'), ev('failed', 'plan-review', 'task-leader', 'back to plan')])
  const r = await routed(dir)
  t.is(r.head, 'Routed: 3 lines to add directly after plan-review; nothing written.')
  t.alike(r.lines, [line('plan'), commit(), line('plan-review')], 'the route plan-review carries: plan again, a commit line, plan-review again')
  t.ok(r.unchanged, 'nothing written')
  const local = stand([...LINES.slice(0, -2), commit('local'), LINES.at(-1)], [...upTo('plan-review'), ev('done', 'plan-review'), ev('failed', 'plan-review', 'task-leader', 'back to plan')])
  t.is((await routed(local)).lines[1], commit(), 'commit: the list\'s last commit line, its side the line\'s directly before it, plan\'s')
  const push = [...UP_TO, ev('signed-off', 'closing-review', 'reviewer'), point(true), ev('done', 'push'), ev('failed', 'push', 'task-leader', 'refused')]
  t.alike((await routed(stand(LINES, push), [], { route: 'commit, push' })).lines, [commit('local'), line('push')], 'first in the route: the anchor\'s side, push\'s')
  t.alike((await routed(stand(LINES, push), [], { route: 'plan, commit' })).lines, [line('plan'), commit()], 'after a line in the route: that line\'s side')
  t.alike((await routed(stand([line('plan'), commit('local')], []), [], { route: 'commit' })).lines, [commit('local')], 'no line before it: as is')
})

test('route: the route the failed line carries, after its evaluation not yet logged', async (t) => {
  const lines = after(LINES, 'plan-review', [EVAL('plan-review')])
  const dir = stand(lines, [...upTo('plan-review'), ev('done', 'plan-review'), ev('failed', 'plan-review', 'task-leader', 'the plan back to plan')])
  const r = await routed(dir)
  t.is(r.head, 'Routed: 3 lines to add directly after evaluate plan-review; nothing written.')
  t.alike(r.lines, [line('plan'), commit(), line('plan-review')])
  t.alike(r.exec.entries.map(e => [e.level, e.event]), [['verbose', 'read'], ['info', 'printed']])
})

test('route: again, the route\'s lines there already, said, warned, nothing written', async (t) => {
  const lines = after(LINES, 'plan-review', [EVAL('plan-review'), line('plan'), commit(), line('plan-review')])
  const dir = stand(lines, [...upTo('plan-review'), ev('done', 'plan-review'), ev('failed', 'plan-review', 'task-leader', 'back to plan')])
  const r = await routed(dir)
  t.is(r.said, 'Routed already: the 3 lines directly after evaluate plan-review are the route\'s; nothing to add.')
  t.ok(r.unchanged)
  t.is(r.exec.entries.at(-1).level, 'warn')
})

test('route: an item its own label; the evaluation logged, after it', async (t) => {
  const events = [...upTo('module'), ev('done', 'module', 'implementer'), ev('failed', 'module', 'task-leader', 'its tests failed')]
  const lines = after(LINES, 'module', [EVAL('module')])
  t.alike((await routed(stand(lines, events))).lines, [line('module')], 'module again, as is, its number kept')
  const logged = stand(lines, [...events, { ...ev('done', 'evaluate module', 'task-leader', 'a rerun'), outcome: 'route' }])
  t.is((await routed(logged)).head, 'Routed: 1 line to add directly after evaluate module; nothing written.', 'the evaluation logged: the route after it')
})

test('route: closing-review a plan reset, a commit, item n drafted from plan.md, package-test, closing-review', async (t) => {
  const events = [...UP_TO, ev('done', 'closing-review'), ev('failed', 'closing-review', 'task-leader', 'a change in the package')]
  const lines = after(LINES, 'closing-review', [EVAL('closing-review')])
  const fix = '- 9.3. [C cloud] fix: plan.md\'s item 3; route: fix (the implementer, then the reviewer)'
  t.alike((await routed(stand(lines, events, { 'plan.md': PLAN }))).lines, [commit(), fix, line('package-test'), line('closing-review')], 'its label plan.md\'s title, its number 9.3, the last item\'s directive, side and action')
  const flagged = await routed(stand(lines, events, { 'plan.md': PLAN }), [], { item: '4', label: 'another-fix' })
  t.is(flagged.lines[1], '- 9.4. [C cloud] another-fix: plan.md\'s item 4; route: another-fix (the implementer, then the reviewer)', 'item n: the item and its label given')
  t.is((await routed(stand(lines, events, { 'plan.md': PLAN }), [], { item: '2' })).lines[1], '- 9.2. [C cloud] package: plan.md\'s item 2; route: package (the implementer, then the reviewer)', 'item n: --item, its label plan.md\'s')
  t.alike((await routed(stand(lines, events, { 'plan.md': PLAN }), [], { route: 'item 1, item 3' })).lines.map(l => l.split(':')[0]), ['- 9.1. [C cloud] module', '- 9.3. [C cloud] fix'], 'item <n>: plan.md\'s item n')
  const local = stand(lines.map(l => l === line('package') ? l.replace('[C cloud]', '[A local]') : l), events, { 'plan.md': PLAN })
  t.is((await routed(local)).lines[1], fix.replace('[C cloud]', '[A local]'), 'the last item line\'s directive and side')
  await t.exception(route(standInExec(), form(stand(lines, events))), /a route's item n: no plan\.md/, 'no plan.md: refused')
  await t.exception(route(standInExec(), form(stand(lines, events), [], { item: '4', label: 'another-fix' })), /a route's item n: no plan\.md/, 'no plan.md, the flags given: refused')
  const unnumbered = stand(lines.map(l => l === line('package') ? l.replace('- 9.2. [C cloud]', '- [A local]') : l), events, { 'plan.md': PLAN })
  t.is((await routed(unnumbered)).lines[1], fix.replace('[C cloud]', '[A local]'), 'the last item\'s line by its label, plan.md\'s, not its number')
  await t.exception(route(standInExec(), form(stand(lines, events, { 'plan.md': PLAN }), [], { route: 'item 7' })), /a route's item 7: the plan's item not found/)
  await t.exception(route(standInExec(), form(stand(lines, events, { 'plan.md': '## Items\n\n1. **The fix**: a title.\n' }))), /plan\.md's item 1: its title The fix, not a label/, 'a title not a label: refused')
  const elsewhere = '# Plan\n\n## Task\n\n1. **<label>**: the template\'s placeholder.\n\n## Items\n\n1. **module**: the module.\n2. **package**: the package.\n3. **`fix`**: what closing-review found.\n\n## Notes\n\n4. **Not an item**: after the section.\n'
  t.is((await routed(stand(lines, events, { 'plan.md': elsewhere }))).lines[1], fix, 'only "## Items" read: before it and after it neither read nor refused, its last item 3')
  await t.exception(route(standInExec(), form(stand(lines, events, { 'plan.md': '1. **fix**: no Items section.\n' }))), /a route's item n: the plan's item not found in plan\.md/, 'no "## Items" section: no item')
  for (const item of ['x', '2.5', '-1']) await t.exception(route(standInExec(), form(stand(lines, events, { 'plan.md': PLAN }), [], { item })), new RegExp(`--item=${item.replace('.', '\\.')}: not an item's number, a whole number`), `--item ${item} refused`)
  for (const label of ['Fix', 'a fix', '']) await t.exception(route(standInExec(), form(stand(lines, events, { 'plan.md': PLAN }), [], { label })), /--label=[^:]*: not a label/, `--label '${label}' refused`)
  const bare = stand([line('package-test'), line('closing-review'), EVAL('closing-review')], [ev('done', 'package-test'), ev('done', 'closing-review'), ev('failed', 'closing-review', 'task-leader', 'a change')], { 'plan.md': PLAN })
  await t.exception(route(standInExec(), form(bare, [], { route: 'item 3' })), /a route's item 3: no line of plan\.md's items in the list/, 'no item line to take from: refused')
})

test('route: a reset\'s item, added from a route, failed: routed by the route it carries, its own label', async (t) => {
  const fix = '- 9.3. [C cloud] fix: plan.md\'s item 3; route: fix (the implementer, then the reviewer)'
  const lines = after(LINES, 'closing-review', [EVAL('closing-review'), commit(), fix, EVAL('fix')])
  const events = [...UP_TO, ev('done', 'closing-review'), ev('failed', 'closing-review', 'task-leader', 'a change'), { ...ev('done', 'evaluate closing-review', 'task-leader', 'a plan reset'), outcome: 'route' }, point(false), ev('done', 'fix', 'implementer'), ev('failed', 'fix', 'task-leader', 'its tests failed')]
  const r = await routed(stand(lines, events))
  t.is(r.head, 'Routed: 1 line to add directly after evaluate fix; nothing written.')
  t.alike(r.lines, [fix], 'the reset\'s item again, after its evaluation')
})

test('route: one given, --route; the lines given', async (t) => {
  const events = [...upTo('package'), ev('done', 'package', 'implementer'), ev('failed', 'package', 'task-leader', 'a failure')]
  const lines = after(LINES, 'package', [EVAL('package')])
  t.alike((await routed(stand(lines, events), [], { route: 'commit, package' })).lines, [commit(), line('package')], 'a route given')
  const given = '- 9.2. [A cloud] package-again: its fix (the implementer, then the reviewer)'
  const note = '- [A cloud] note: a line of the collaborator\'s (the task leader)'
  const r = await routed(stand(lines, events), [given, note])
  t.alike([r.head, ...r.lines], ['Routed: 2 lines to add directly after evaluate package; nothing written.', given, note], 'the lines given, as given')
  await t.exception(route(standInExec(), form(stand(lines, events), ['- 9.2. not a line'])), /not a step line/, 'a line given not of the format: refused')
  await t.exception(route(standInExec(), form(stand(lines.map(l => l === line('package') ? l.replace('; route: package', '') : l), events))), /No route: package carries none/, 'no route, none given: refused')
  await t.exception(route(standInExec(), form(stand(lines, events), [], { route: 'plan, Back' })), /not a route: plan, Back; its items a line's label, or item <n>/, 'a route given not of the notation: refused')
  await t.exception(route(standInExec(), form(stand(lines, events), [], { route: 'nowhere' })), /a route's nowhere: no line with that label in the list/)
})

test('route: a halt lifted by a new evaluation added after it, the route then after that', async (t) => {
  const events = [...upTo('plan-review'), ev('done', 'plan-review'), ev('failed', 'plan-review', 'task-leader', 'back to plan'), { ...ev('done', 'evaluate plan-review', 'task-leader', 'halted: decided later'), outcome: 'halt' }]
  t.is((await routed(stand(after(LINES, 'plan-review', [EVAL('plan-review')]), events))).head, 'Routed: 3 lines to add directly after evaluate plan-review; nothing written.', 'a route at a halt, no new evaluation: after the halted one')
  const lifted = await routed(stand(after(LINES, 'plan-review', [EVAL('plan-review'), EVAL('plan-review')]), events))
  t.alike([lifted.head, ...lifted.lines], ['Routed: 3 lines to add directly after evaluate plan-review; nothing written.', line('plan'), commit(), line('plan-review')], 'the new evaluation, then the route the failed line carries')
})

test('check: well formed, its lines and its log\'s entries', async (t) => {
  const dir = stand(LINES, [ev('done', 'open'), ev('done', 'plan')])
  const exec = standInExec()
  t.is(await check(exec, form(dir)), 'Well formed: steps.md, 23 lines; steps.jsonl, 2 entries.')
  t.alike(exec.entries.map(e => [e.level, e.event]), [['verbose', 'format'], ['verbose', 'log'], ['info', 'checked']])
})

test('check: every malformed line named by its position; a route not of the notation; a log entry not of its shape', async (t) => {
  const bad = [LINES[0], '- 4. plan: no brackets (the task leader)', '- [B cloud] commit: a directive (`commit.js`)', '- 5. [C cloud] plan-review: in cycles; route: plan, Back (the reviewer)', '- 6. [A cloud] Setup: a title (`setup.js`)']
  await t.exception(check(standInExec(), form(stand(bad))), /Not well formed: steps\.md, 4 problems\.\nline 2: not a step line[^\n]*\nline 3: directive B[^\n]*\nline 5: not a step line[^\n]*\nline 4: not a route: plan, Back/)
  await t.exception(check(standInExec(), form(stand(LINES, [ev('done', 'plan'), { ...ev('done', 'plan-review'), by: 'session' }]))), /steps\.jsonl:2: not a step log entry \(by not/)
  await t.exception(check(standInExec(), form(stand(LINES, [ev('done', '9.2')]))), /steps\.jsonl:1: not a step log entry \(step not a label/, 'a 9.<n>, the former format')
})

test('check: the format only, the list\'s validity not judged: commit lines anywhere, a log out of the list\'s order, a line above the position changed', async (t) => {
  const anywhere = stand([commit(), commit(), LINES[1], commit(), commit('local')])
  t.is(await check(standInExec(), form(anywhere)), 'Well formed: steps.md, 5 lines; steps.jsonl, 0 entries.', 'commit lines first, together: well formed')
  const dir = stand(LINES, [ev('done', 'module', 'implementer'), ev('done', 'plan'), { ...ev('checkpoint', 'close'), outcome: 'approved' }, ev('done', 'nowhere')])
  t.is(await check(standInExec(), form(dir)), 'Well formed: steps.md, 23 lines; steps.jsonl, 4 entries.', 'an entry above the position, a checkpoint anywhere, a label no line has: well formed')
  writeFileSync(join(dir, 'steps.md'), textOf(dir).replace('plan: the legwork first', 'plan: the legwork changed'))
  t.is(await check(standInExec(), form(dir, [], { against: 'HEAD' })), 'Well formed: steps.md, 23 lines; steps.jsonl, 4 entries.', 'a line above the position changed; --against not read')
  t.is(parseList(textOf(dir)).length, 23)
})

hook('removed after', () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }) })
