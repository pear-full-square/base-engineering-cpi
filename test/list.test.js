// external/commits, route and check, cpi/list's actions, through their
// handlers with a stand-in exec, on stand-in layers: the template's default
// commit lines put in after the position, again none; a route's lines put
// directly after the position (the route its line carries, one given, the
// lines given; a reset's 9.n from plan.md), again none, wherever the list
// stands (after a failure, a halt, an evaluation logged: the task leader's);
// the list checked, the format only (its lines, its log's entries). Removed
// after.
import test, { hook } from 'brittle'
import { readFileSync, writeFileSync, rmSync } from 'bare-fs'
import { join } from 'bare-path'
import { commits, route, check, parseList, named, walk, readLog } from '../index.js'
import { layer, page, ev, at, point, git, standInExec } from './stand-in.js'

// A template's list, as set at 4: no commit line yet; 5, a 9.n and 11
// carrying their routes; N/A lines; a side change to local and back.
const TEMPLATE = [
  '- 0. [C cloud] Clear: the context (the collaborator)',
  '- 4. [C cloud] Plan: the plan (the task leader with the collaborator)',
  '- 5. [C cloud] Plan review: in cycles; route: 4, commit, 5 (the reviewer)',
  '- 7. [N/A cloud] Module update: none (`update.js`)',
  '- 9.1. [C cloud] The log: lib/steps.js; route: 9.1 (the implementer, then the reviewer)',
  '- 9.2. [C cloud] The dispatcher: next (the implementer, then the reviewer)',
  '- 10. [N/A cloud] Package testing: the pre-release (`test.js`)',
  '- 11. [C cloud] Closing review: the change whole; route: commit, 9.n, 10, 11 (the reviewer)',
  '- 12. [A local] Push: `--dry-run` first (`push.js`)',
  '- 13. [N/A cloud] Integration tests: none (`integrate.js`)',
  '- 15. [A local] Ripple: noted (the task leader)',
  '- 16. [C cloud] Digest: the digest (the task leader and a fresh digester)',
  '- 17. [A local] Closure: the layer deleted (the task leader)',
  '- 18. [C cloud] Clear: the context (the collaborator)'
]
const commit = (id, side = 'cloud') => `- [A ${side}] Commit: ${id}'s point, the layer committed and pushed (\`commit.js\`)`

const dirs = []
const stand = (lines, events = [], more = {}) => { const d = layer(lines, events, more); dirs.push(d); return d }
const listOf = dir => parseList(readFileSync(join(dir, 'steps.md'), 'utf8'))
const form = (dir, args = [], flags = {}) => ({ protocol: 'cpi', action: 'list', uri: ['.'], args, flags: { at: dir, ...flags } })

test('commits: the template\'s defaults put in, after 4, 5, each 9.n, 11 and each side change', async (t) => {
  const dir = stand(TEMPLATE)
  const exec = standInExec()
  const said = await commits(exec, form(dir))
  t.is(said, 'Commits: 8 commit lines put in, after 4, 5, 9.1, 9.2, 11, 15, 16, 17.')
  t.alike(listOf(dir).map(l => l.text), [
    TEMPLATE[0], TEMPLATE[1], commit('4'), TEMPLATE[2], commit('5'), TEMPLATE[3], TEMPLATE[4], commit('9.1'), TEMPLATE[5], commit('9.2'),
    TEMPLATE[6], TEMPLATE[7], commit('11'), TEMPLATE[8], TEMPLATE[9], TEMPLATE[10], commit('15', 'local'), TEMPLATE[11], commit('16'), TEMPLATE[12], commit('17', 'local'), TEMPLATE[13]
  ], 'each after its line; 11\'s one commit for its point and its side change; 12 to 15 one side, the N/A 13 passed over')
  t.ok(readFileSync(join(dir, 'steps.md'), 'utf8').endsWith('## Notes\n\n- Not a step line: a note.\n'), 'the page around the list as it was')
  t.alike(exec.entries.map(e => [e.level, e.event]), [['verbose', 'read'], ['verbose', 'write'], ['info', 'put']])
})

test('commits: 17 a point, its commit line put in with 18 N/A or on 17\'s side', async (t) => {
  for (const eighteen of ['- 18. [N/A cloud] Clear: the context (the collaborator)', '- 18. [C local] Clear: the context (the collaborator)']) {
    const dir = stand([...TEMPLATE.slice(0, -1), eighteen])
    await commits(standInExec(), form(dir))
    t.alike(listOf(dir).slice(-3).map(l => l.text), [TEMPLATE[12], commit('17', 'local'), eighteen], `17's commit line before ${eighteen.slice(2, 15)}`)
  }
})

test('commits: again, none put in, nothing written', async (t) => {
  const dir = stand(TEMPLATE)
  await commits(standInExec(), form(dir))
  const before = readFileSync(join(dir, 'steps.md'), 'utf8')
  t.is(await commits(standInExec(), form(dir)), 'No commit line to put in: each there already.')
  t.is(readFileSync(join(dir, 'steps.md'), 'utf8'), before)
})

test('commits: only after the position, nothing above it changed', async (t) => {
  const dir = stand(TEMPLATE, [ev('done', '0'), ev('done', '4'), ev('signed-off', '5', 'reviewer')])
  t.is(await commits(standInExec(), form(dir)), 'Commits: 7 commit lines put in, after 5, 9.1, 9.2, 11, 15, 16, 17.')
  const list = listOf(dir)
  t.alike(list.slice(0, 4).map(l => l.text), TEMPLATE.slice(0, 3).concat(commit('5')), 'the position\'s line, 5, its commit directly after it')
  t.is(named(walk(list, readLog(join(dir, 'steps.jsonl'))).next), 'line 4', 'the next line its commit')
})

const evaluation = (id, side = 'cloud') => `- [C ${side}] Evaluate failure: ${id}'s failure; resume, route or halt (the task leader with the collaborator)`
// A stand-in layer after a failure, its evaluation put in (--evaluate).
const evaluated = async (lines, events, more) => {
  const dir = stand(lines, events, more)
  await route(standInExec(), form(dir, [], { evaluate: true }))
  return dir
}

test('route --evaluate: a failure\'s evaluation put in directly after the failed line, its side', async (t) => {
  const dir = stand(TEMPLATE, [ev('done', '0'), ev('done', '4'), ev('done', '5'), ev('failed', '5', 'task-leader', 'back to 4')])
  const exec = standInExec()
  t.is(await route(exec, form(dir, [], { evaluate: true })), `Evaluation: 1 line put in directly after 5.\n${evaluation('5')}`)
  const list = listOf(dir)
  t.alike(list.slice(2, 5).map(l => l.text), [TEMPLATE[2], evaluation('5'), TEMPLATE[3]])
  t.alike([named(list[3]), list[3].directive, list[3].title], ['line 4', 'C', 'Evaluate failure'])
  t.is(await route(standInExec(), form(dir, [], { evaluate: true })), 'Evaluation already: the line directly after 5 is the evaluation\'s; nothing put in.', 'again, warned')
  const none = stand(TEMPLATE, [ev('done', '0')])
  t.is(await route(standInExec(), form(none, [], { evaluate: true })), `Evaluation: 1 line put in directly after 0.\n${evaluation('0')}`, 'no failure: the position\'s line\'s evaluation, not judged')
  await t.exception(route(standInExec(), form(stand(TEMPLATE), [], { evaluate: true })), /No position: no line placed yet, none to evaluate/, 'no position: refused, nothing to evaluate')
  const local = stand(['- 12. [A local] Push: `--dry-run` first (`push.js`)'], [ev('failed', '12', 'task-leader', 'refused')])
  await route(standInExec(), form(local, [], { evaluate: true }))
  t.is(listOf(local)[1].text, evaluation('12', 'local'), 'the failed line\'s side')
})

test('route: after a failure, no evaluation in, the route put directly after the failed line', async (t) => {
  const dir = stand(TEMPLATE, [ev('done', '0'), ev('done', '4'), ev('done', '5'), ev('failed', '5', 'task-leader', 'back to 4')])
  t.is((await route(standInExec(), form(dir))).split('\n')[0], 'Routed: 3 lines put in directly after 5.')
  t.alike(listOf(dir).slice(2, 6).map(l => l.text), [TEMPLATE[2], TEMPLATE[1], commit('4'), TEMPLATE[2]], 'the route 5 carries, 4 again, its commit, 5 again')
})

test('route: the route the failed line carries, 5 to 4, put in after its evaluation', async (t) => {
  const lines = [...TEMPLATE.slice(0, 2), commit('4'), TEMPLATE[2], commit('5'), ...TEMPLATE.slice(3)]
  const dir = await evaluated(lines, [ev('done', '0'), ev('done', '4'), point(3, false), ev('done', '5'), ev('failed', '5', 'task-leader', 'the plan back to 4')])
  const exec = standInExec()
  const said = await route(exec, form(dir))
  t.is(said.split('\n')[0], 'Routed: 3 lines put in directly after line 5.')
  const list = listOf(dir)
  t.alike(list.slice(3, 9).map(l => l.text), [lines[3], evaluation('5'), lines[1], commit('4'), lines[3], commit('5')], 'the evaluation, then 4 again, a commit, 5 again, then the lines not yet run')
  t.alike(list.slice(0, 4).map(l => l.text), lines.slice(0, 4), 'nothing at or above the position changed')
  const log = [...readLog(join(dir, 'steps.jsonl')), at('done', 5, 'task-leader', 'routed back to 4')]
  log.at(-1).outcome = 'route'
  t.is(named(walk(list, log).next), '4', 'the evaluation logged, its outcome route: the next line 4 again')
  t.alike(exec.entries.map(e => [e.level, e.event]), [['verbose', 'read'], ['verbose', 'write'], ['info', 'put']])
})

test('route: again, the route\'s lines there already, nothing put in, warned', async (t) => {
  const dir = await evaluated(TEMPLATE, [ev('done', '0'), ev('done', '4'), ev('done', '5'), ev('failed', '5', 'task-leader', 'back to 4')])
  await route(standInExec(), form(dir))
  const before = readFileSync(join(dir, 'steps.md'), 'utf8')
  const exec = standInExec()
  t.is(await route(exec, form(dir)), 'Routed already: the 3 lines directly after line 4 are the route\'s; nothing put in.')
  t.is(readFileSync(join(dir, 'steps.md'), 'utf8'), before)
  t.alike(exec.entries.at(-1).level, 'warn')
})

test('route: a 9.n its 9.n again; the route first, then the evaluation\'s done; once that done is logged, after it', async (t) => {
  const events = [ev('done', '0'), ev('done', '4'), ev('signed-off', '5', 'reviewer'), ev('skipped', '7'), ev('done', '9.1', 'implementer'), ev('failed', '9.1', 'task-leader', 'its tests failed')]
  const dir = await evaluated(TEMPLATE, events)
  await route(standInExec(), form(dir))
  t.alike(listOf(dir).slice(4, 8).map(l => l.text), [TEMPLATE[4], evaluation('9.1'), TEMPLATE[4], TEMPLATE[5]])
  const late = await evaluated(TEMPLATE, events)
  writeFileSync(join(late, 'steps.jsonl'), readFileSync(join(late, 'steps.jsonl'), 'utf8') + JSON.stringify({ ...at('done', 6, 'task-leader', 'a rerun'), outcome: 'route' }) + '\n')
  t.is((await route(standInExec(), form(late))).split('\n')[0], 'Routed: 1 line put in directly after line 6.', 'the evaluation logged: the route after it')
  t.alike(listOf(late).slice(5, 8).map(l => l.text), [evaluation('9.1'), TEMPLATE[4], TEMPLATE[5]])
})

test('route: 11 a plan reset, a commit, the plan\'s item\'s 9.n, 10, 11; its title plan.md\'s last item', async (t) => {
  const events = [ev('done', '0'), ev('done', '4'), ev('signed-off', '5', 'reviewer'), ev('skipped', '7'), ev('done', '9.1', 'implementer'), ev('signed-off', '9.1', 'reviewer'), ev('done', '9.2', 'implementer'), ev('signed-off', '9.2', 'reviewer'), ev('skipped', '10'), ev('done', '11'), ev('failed', '11', 'task-leader', 'a change in the package')]
  const plan = '# Plan\n\n## Items\n\n1. **The log**: the log.\n2. **The dispatcher**: next.\n3. **The `fix`**: what 11 found.\n'
  const dir = await evaluated(TEMPLATE, events, { 'plan.md': plan })
  await route(standInExec(), form(dir))
  t.alike(listOf(dir).slice(7, 13).map(l => l.text), [TEMPLATE[7], evaluation('11'), commit('11'), '- 9.3. [C cloud] The fix: plan.md\'s item 3; route: 9.3 (the implementer, then the reviewer)', TEMPLATE[6], TEMPLATE[7]])
  const flagged = await evaluated(TEMPLATE, events)
  await route(standInExec(), form(flagged, [], { item: '4', title: 'Another fix' }))
  t.is(listOf(flagged)[10].text, '- 9.4. [C cloud] Another fix: plan.md\'s item 4; route: 9.4 (the implementer, then the reviewer)', 'the item and its title given')
  await t.exception(route(standInExec(), form(await evaluated(TEMPLATE, events))), /the plan's item not given/, 'neither plan.md nor the flags: refused')
})

test('route: a reset\'s 9.n, put in by a route, failed: routed by the route it carries, its own number, no --route', async (t) => {
  const events = [ev('done', '0'), ev('done', '4'), ev('signed-off', '5', 'reviewer'), ev('skipped', '7'), ev('done', '9.1', 'implementer'), ev('signed-off', '9.1', 'reviewer'), ev('done', '9.2', 'implementer'), ev('signed-off', '9.2', 'reviewer'), ev('skipped', '10'), ev('done', '11'), ev('failed', '11', 'task-leader', 'a change in the package')]
  const plan = '# Plan\n\n## Items\n\n1. **The log**: the log.\n2. **The dispatcher**: next.\n3. **The `fix`**: what 11 found.\n'
  const dir = await evaluated(TEMPLATE, events, { 'plan.md': plan })
  await route(standInExec(), form(dir))
  const reset = listOf(dir)[10].text
  t.is(reset, '- 9.3. [C cloud] The fix: plan.md\'s item 3; route: 9.3 (the implementer, then the reviewer)', 'the reset\'s 9.n, as route put it in')
  // 11's evaluation logged (route), its commit line, then the reset's 9.3 done and failed
  const more = [{ ...at('done', 9, 'task-leader', 'a plan reset'), outcome: 'route' }, point(10, false), ev('done', '9.3', 'implementer'), ev('failed', '9.3', 'task-leader', 'its tests failed')]
  writeFileSync(join(dir, 'steps.jsonl'), readFileSync(join(dir, 'steps.jsonl'), 'utf8') + more.map(e => JSON.stringify(e)).join('\n') + '\n')
  await route(standInExec(), form(dir, [], { evaluate: true }))
  await route(standInExec(), form(dir))
  t.alike(listOf(dir).slice(10, 13).map(l => l.text), [reset, evaluation('9.3'), reset], 'the reset\'s 9.n again, after its evaluation')
})

test('route: one given, --route; the lines given', async (t) => {
  const events = [ev('done', '0'), ev('done', '4'), ev('signed-off', '5', 'reviewer'), ev('skipped', '7'), ev('done', '9.1', 'implementer'), ev('signed-off', '9.1', 'reviewer'), ev('done', '9.2', 'implementer'), ev('failed', '9.2', 'task-leader', 'a failure')]
  let dir = await evaluated(TEMPLATE, events)
  await route(standInExec(), form(dir, [], { route: 'commit, 9.2' }))
  t.alike(listOf(dir).slice(5, 9).map(l => l.text), [TEMPLATE[5], evaluation('9.2'), commit('9.2'), TEMPLATE[5]], 'a route given, the failed line carrying none')
  dir = await evaluated(TEMPLATE, events)
  const given = '- 9.2. [A cloud] The dispatcher, again: its fix (the implementer, then the reviewer)'
  await route(standInExec(), form(dir, [given, '- [A cloud] Note: a line of the collaborator\'s (the task leader)']))
  t.alike(listOf(dir).slice(7, 9).map(l => [named(l), l.text]), [['9.2', given], ['line 9', '- [A cloud] Note: a line of the collaborator\'s (the task leader)']], 'the lines given, as given')
  await t.exception(route(standInExec(), form(await evaluated(TEMPLATE, events), ['- 9.2. not a line'])), /not a step line/, 'a line given not of the format: refused, nothing written')
  await t.exception(route(standInExec(), form(await evaluated(TEMPLATE, events))), /No route: 9.2 carries none/, 'no route, none given: refused')
  await t.exception(route(standInExec(), form(await evaluated(TEMPLATE, events), [], { route: '4, back' })), /not a route/, 'a route given not of the notation: refused')
  await t.exception(route(standInExec(), form(await evaluated(TEMPLATE, events), [], { route: '14' })), /a route's 14: no such line/)
})

test('route: a halt lifted by a new evaluation put in after it, the route then after that', async (t) => {
  const events = [ev('done', '0'), ev('done', '4'), ev('done', '5'), ev('failed', '5', 'task-leader', 'back to 4')]
  const dir = await evaluated(TEMPLATE, events)
  writeFileSync(join(dir, 'steps.jsonl'), readFileSync(join(dir, 'steps.jsonl'), 'utf8') + JSON.stringify({ ...at('done', 4, 'task-leader', 'halted: decided later'), outcome: 'halt' }) + '\n')
  const at_halt = await evaluated(TEMPLATE, events)
  writeFileSync(join(at_halt, 'steps.jsonl'), readFileSync(join(dir, 'steps.jsonl')))
  t.is((await route(standInExec(), form(at_halt))).split('\n')[0], 'Routed: 3 lines put in directly after line 4.', 'a route at a halt, no new evaluation: after the halted one')
  t.is((await route(standInExec(), form(dir, [], { evaluate: true }))).split('\n')[0], 'Evaluation: 1 line put in directly after line 4.')
  await route(standInExec(), form(dir))
  t.alike(listOf(dir).slice(2, 7).map(l => l.text), [TEMPLATE[2], evaluation('5'), evaluation('5'), TEMPLATE[1], commit('4')], 'the halted evaluation, the new one, then the route the failed line carries')
})

test('check: well formed, its lines and its log\'s entries', async (t) => {
  const dir = stand(TEMPLATE, [ev('done', '0'), ev('done', '4')])
  const exec = standInExec()
  t.is(await check(exec, form(dir)), 'Well formed: steps.md, 14 lines; steps.jsonl, 2 entries.')
  t.alike(exec.entries.map(e => [e.level, e.event]), [['verbose', 'format'], ['verbose', 'log'], ['info', 'checked']])
})

test('check: every malformed line named; a route not of the notation; a log entry not of its shape', async (t) => {
  const bad = [TEMPLATE[0], '- 4. Plan: no brackets (the task leader)', '- [B cloud] Commit: a directive (`commit.js`)', '- 5. [C cloud] Plan review: in cycles; route: 4, back (the reviewer)']
  await t.exception(check(standInExec(), form(stand(bad))), /Not well formed: steps\.md, 3 problems\.\nline 2: not a step line[^\n]*\nline 3: directive B[^\n]*\n5: not a route: 4, back/)
  await t.exception(check(standInExec(), form(stand(TEMPLATE, [ev('done', '4'), { ...ev('done', '5'), by: 'session' }]))), /steps\.jsonl:2: not a step log entry \(by not/)
})

test('check: a commit line naming no line, or none above it, refused', async (t) => {
  const lines = [TEMPLATE[0], TEMPLATE[1], '- [A cloud] Commit: the layer committed and pushed (`commit.js`)', '- [A cloud] Commit: 5\'s point, the layer committed and pushed (`commit.js`)', TEMPLATE[2], commit('5'), commit('line 3')]
  await t.exception(check(standInExec(), form(stand(lines))), /Not well formed: steps\.md, 2 problems\.\nline 3: a commit line naming no line above it[^\n]*\nline 4: a commit line naming no line above it/)
})

test('check: the format only, the list\'s validity not judged: a log out of the list\'s order, a line above the position changed', async (t) => {
  const dir = stand(TEMPLATE, [ev('done', '9.1', 'implementer'), ev('done', '4'), { ...ev('checkpoint', '18'), outcome: 'approved' }])
  t.is(await check(standInExec(), form(dir)), 'Well formed: steps.md, 14 lines; steps.jsonl, 3 entries.', 'an entry above the position, a checkpoint anywhere: well formed')
  writeFileSync(join(dir, 'steps.md'), readFileSync(join(dir, 'steps.md'), 'utf8').replace('Plan: the plan', 'Plan: the plan changed'))
  t.is(await check(standInExec(), form(dir, [], { against: 'HEAD' })), 'Well formed: steps.md, 14 lines; steps.jsonl, 3 entries.', 'a line above the position changed; --against not read')
})

hook('removed after', () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }) })
