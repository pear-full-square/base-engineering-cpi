// external/next, cpi/next, through the handler with a stand-in exec: on
// stand-in layers (the next line, numbered or not; a sign-off awaited; a
// failure the log's last line; the list's end; a log once refused answered,
// an entry naming no line at or below the position thrown; nothing
// written), and on a
// stand-in main (a git repository, a bare one its origin, a task's layer
// on origin/task/<label>: its tasks in progress and their next line, one
// not read said; none, the backlog's first; the backlog empty). Removed
// after.
import test, { hook } from 'brittle'
import { readFileSync, rmSync } from 'bare-fs'
import { join } from 'bare-path'
import { next } from '../index.js'
import { layer, put, page, logText, ev, at, point, scratch, git, standInExec } from './stand-in.js'

const LINES = [
  '- 4. [C cloud] Plan: the plan (the task leader with the collaborator)',
  '- [A cloud] Commit: 4\'s point, the layer committed and pushed (`commit.js`)',
  '- 9.1. [C cloud] The log: lib/steps.js (the implementer, then the reviewer)',
  '- [A cloud] Commit: 9.1\'s point, the layer committed and pushed (`commit.js`)',
  '- 12. [A local] Push: `--dry-run` first (`push.js`)'
]
const dirs = []
const said = async (lines, events, flags = {}) => {
  const dir = layer(lines, events)
  dirs.push(dir)
  const exec = standInExec()
  const before = readFileSync(join(dir, 'steps.md'), 'utf8') + readFileSync(join(dir, 'steps.jsonl'), 'utf8')
  const a = await next(exec, { protocol: 'cpi', action: 'next', uri: ['.'], args: [], flags: { at: dir, ...flags } })
  const after = readFileSync(join(dir, 'steps.md'), 'utf8') + readFileSync(join(dir, 'steps.jsonl'), 'utf8')
  return { a, exec, unchanged: before === after }
}

test('a layer: the next line not yet logged, its action said, nothing written', async (t) => {
  const { a, exec, unchanged } = await said(LINES, [])
  t.is(a.message, 'Next: 4, Plan [C cloud]: the plan; its action the task leader with the collaborator.')
  t.alike(a.attachments[0], { name: 'next', type: 'line', value: { position: 1, step: '4', directive: 'C', side: 'cloud', title: 'Plan', what: 'the plan', action: 'the task leader with the collaborator', awaiting: null, last: null } })
  t.ok(unchanged, 'its list and its log as they were')
  t.alike(exec.entries.map(e => [e.level, e.event]), [['verbose', 'read'], ['info', 'said']], 'its read a step, what it said at info')
})

test('a layer: a commit line next, unnumbered, named by its position', async (t) => {
  const { a } = await said(LINES, [ev('done', '4')])
  t.is(a.message, 'Next: line 2, Commit [A cloud]: 4\'s point, the layer committed and pushed; its action `commit.js`.')
  t.alike([a.attachments[0].value.position, a.attachments[0].value.step], [2, null])
})

test('a layer: a sign-off step done, its sign-off awaited', async (t) => {
  const { a } = await said(LINES, [ev('done', '4'), point(2, false), ev('done', '9.1', 'implementer')])
  t.is(a.message, 'Awaiting: 9.1, The log, done, its sign-off awaited (the reviewer).')
  t.is(a.attachments[0].value.awaiting, 'signed-off')
})

test('a layer: the next line on the other side, said as any other', async (t) => {
  const { a } = await said(LINES, [ev('done', '4'), point(2, false), ev('done', '9.1', 'implementer'), ev('signed-off', '9.1', 'reviewer'), point(4, true)])
  t.is(a.message, 'Next: 12, Push [A local]: `--dry-run` first; its action `push.js`.')
})

test('a layer: the headline log\'s entries, a checkpoint or the researcher\'s run the last, the next line as before, the last named by its own line', async (t) => {
  const run = await said(LINES, [ev('done', '4', 'researcher', 'the legwork')])
  t.is(run.a.message, 'Next: 4, Plan [C cloud]: the plan; its action the task leader with the collaborator.', 'the researcher\'s run: 4 still next')
  t.alike(run.a.attachments[0].value.last, { event: 'done', line: '4', note: 'the legwork' })
  const cp = await said(LINES, [ev('done', '4'), { ...ev('checkpoint', '4', 'task-leader', 'approved'), outcome: 'approved' }])
  t.ok(cp.a.message.startsWith('Next: line 2, Commit [A cloud]'), 'a checkpoint: the line after it next')
  t.alike(cp.a.attachments[0].value.last, { event: 'checkpoint', line: '4', outcome: 'approved', note: 'approved' })
})

const EVAL = '- [C cloud] Evaluate failure: 9.1\'s failure; resume, route or halt (the task leader with the collaborator)'
const failedLog = () => [ev('done', '4'), point(2, false), ev('done', '9.1', 'implementer'), ev('failed', '9.1', 'task-leader', 'its tests failed')]
const outcome = (line, o, note = `evaluated: ${o}`) => ({ ...at('done', line, 'task-leader', note), outcome: o })

test('a layer: a failure the log\'s last entry, its evaluation to put in, not the next line', async (t) => {
  const { a } = await said(LINES, failedLog())
  t.is(a.message, 'Evaluate the failure of 9.1, The log (its tests failed): its evaluation put in, cpi/list/route --evaluate; then resume, route or halt, the task leader with the collaborator.')
  t.alike(a.attachments[0].value, { evaluate: '9.1', command: 'cpi/list/route --evaluate', last: { event: 'failed', line: '9.1', note: 'its tests failed' } })
  t.absent(a.message.includes('Next:'), 'the old next line not offered')
})

test('a layer: the evaluation in, next; its outcome to log', async (t) => {
  const { a } = await said([...LINES.slice(0, 3), EVAL, ...LINES.slice(3)], failedLog())
  t.is(a.message, `Next: line 4, Evaluate failure [C cloud]: 9.1's failure; resume, route or halt; its action the task leader with the collaborator. Its entry done with its outcome, resume, route, halt; on route, the route's lines put in after it first (cpi/list/route), then its done logged.`)
})

test('a layer: resume, on to the next line; route, the route\'s lines next', async (t) => {
  let r = await said([...LINES.slice(0, 3), EVAL, ...LINES.slice(3)], [...failedLog(), outcome(4, 'resume')])
  t.ok(r.a.message.startsWith('Next: line 5, Commit [A cloud]: 9.1\'s point'), 'resume: the next line')
  t.is(r.a.attachments[0].value.last.outcome, 'resume')
  r = await said([...LINES.slice(0, 3), EVAL, LINES[2], ...LINES.slice(3)], [...failedLog(), outcome(4, 'route')])
  t.ok(r.a.message.startsWith('Next: 9.1, The log [C cloud]'), 'route: its lines put in after the evaluation, the first next')
  t.ok(r.a.message.endsWith('Its evaluation\'s outcome route: the route\'s lines, put in before it, next.'), 'route: the reminder said')
})

test('a layer: halt, halted at the line failed, nothing to run; lifted by a new evaluation after it', async (t) => {
  const halted = [...failedLog(), outcome(4, 'halt', 'halted: the collaborator decides later')]
  let r = await said([...LINES.slice(0, 3), EVAL, ...LINES.slice(3)], halted)
  t.is(r.a.message, 'Halted at 9.1, The log: nothing to run; the halt lifted by a new evaluation put in after it, cpi/list/route --evaluate, its outcome then resume, route or halt.')
  t.alike([r.a.attachments[0].value.halted, r.a.attachments[0].value.command], ['9.1', 'cpi/list/route --evaluate'])
  r = await said([...LINES.slice(0, 3), EVAL, EVAL, LINES[2], ...LINES.slice(3)], halted)
  t.ok(r.a.message.startsWith('Next: line 5, Evaluate failure [C cloud]: 9.1\'s failure'), 'a new evaluation after it: the halt lifted, the evaluation next')
  r = await said([...LINES.slice(0, 3), EVAL, EVAL, LINES[2], ...LINES.slice(3)], [...halted, outcome(5, 'route')])
  t.ok(r.a.message.startsWith('Next: 9.1, The log'), 'its outcome route: the route\'s lines next')
})

test('a layer: the list\'s end', async (t) => {
  const { a } = await said(LINES, [ev('done', '4'), point(2, false), ev('done', '9.1', 'implementer'), ev('signed-off', '9.1', 'reviewer'), point(4, true), ev('done', '12')])
  t.is(a.message, 'The list\'s end: 12, Push, the last line logged.')
  t.is(a.attachments[0].value.line, null)
})

test('a layer: a log once refused answered, each entry placed where it names its line; one naming no line at or below the position thrown', async (t) => {
  let r = await said(LINES, [ev('done', '9.1', 'implementer')])
  t.is(r.a.message, 'Awaiting: 9.1, The log, done, its sign-off awaited (the reviewer).', '9.1 before 4: placed, its sign-off awaited')
  r = await said(LINES, [ev('done', '4'), point(2, false), ev('done', '9.1', 'implementer'), { ...ev('checkpoint', '9.1'), outcome: 'approved' }])
  t.is(r.a.message, 'Awaiting: 9.1, The log, done, its sign-off awaited (the reviewer).', 'a checkpoint before the sign-off: nothing placed')
  r = await said(LINES, [ev('done', '4'), point(2, false), ev('done', '9.1', 'implementer'), ev('failed', '9.1', 'task-leader', 'its tests failed'), ev('done', '12')])
  t.is(r.a.message, 'The list\'s end: 12, Push, the last line logged.', 'a failure, then 12: placed, the list\'s end')
  await t.exception(said(LINES, [ev('done', '12'), ev('done', '4')]), /entry 2 \(done 4\): names no line at or below the position, 12/)
})

test('neither a layer nor main: thrown, said', async (t) => {
  const dir = scratch('cpi-none-')
  dirs.push(dir)
  await t.exception(next(standInExec(), { flags: { at: dir } }), /neither a task's layer \(no steps\.md\) nor CPI's main/)
})

// A stand-in main: a repository with wip/ and backlog/, its origin a bare
// one; a task's layer pushed to origin/task/<label>, then fetched.
function main (wip, backlog, layers = {}) {
  const root = scratch('cpi-main-')
  dirs.push(root)
  const origin = join(root, 'origin.git')
  const dir = join(root, 'main')
  git(root, 'init', '-q', '--bare', origin)
  git(root, 'init', '-q', dir)
  git(dir, 'remote', 'add', 'origin', origin)
  put(dir, 'wip/README.md', `# wip/\n\nThe tasks in progress.\n\n${wip.join('\n')}\n`)
  put(dir, 'backlog/README.md', `# backlog/\n\nThe tasks to do.\n\n${backlog.join('\n')}\n`)
  git(dir, 'add', '-A')
  git(dir, 'commit', '-q', '-m', 'main')
  for (const [label, { lines, events }] of Object.entries(layers)) {
    git(dir, 'checkout', '-q', '-b', `task/${label}`)
    put(dir, 'steps.md', page(lines))
    put(dir, 'steps.jsonl', logText(events))
    git(dir, 'add', '-A')
    git(dir, 'commit', '-q', '-m', `task ${label}`)
    git(dir, 'push', '-q', 'origin', `task/${label}`)
    git(dir, 'checkout', '-q', 'main')
  }
  git(dir, 'fetch', '-q', 'origin')
  return dir
}

test('main: the tasks in progress, each its next line from its layer\'s remote branch, its commit as fetched named; one not read, said', async (t) => {
  const dir = main(['- `one`: the first task.', '  - `pulled`: a line it pulls in.', '- `two`: the second task.', '- `three`: no layer yet.'], ['- `later`: a task to do.'], {
    one: { lines: LINES, events: [ev('done', '4')] },
    two: { lines: LINES, events: [ev('done', '4'), point(2, false), ev('done', '9.1', 'implementer')] }
  })
  const exec = standInExec()
  const a = await next(exec, { flags: { at: dir } })
  const [head, ...lines] = a.message.split('\n')
  t.is(head, 'In progress: 3 tasks.')
  const fetched = label => { const [commit, date] = git(dir, 'show', '-s', '--format=%h %cs', `origin/task/${label}`).split(' '); return { commit, date, as: `origin/task/${label} as fetched, ${commit} of ${date}` } }
  t.is(lines[0], `one: ${fetched('one').as}: Next: line 2, Commit [A cloud]: 4's point, the layer committed and pushed; its action \`commit.js\`.`)
  t.is(lines[1], `two: ${fetched('two').as}: Awaiting: 9.1, The log, done, its sign-off awaited (the reviewer).`)
  t.alike(['ref', 'commit', 'date'].map(k => a.attachments[0].value[0][k]), ['origin/task/one', fetched('one').commit, fetched('one').date], 'the ref\'s commit as fetched, its short hash and date')
  t.ok(lines[2].startsWith('three: not read, origin/task/three: not there'), 'a task with no layer, said')
  t.alike(a.attachments[0].value.map(v => [v.label, v.next?.step ?? null]), [['one', null], ['two', '9.1'], ['three', null]], 'the pulled-in line not a task')
  t.is(git(dir, 'status', '--porcelain'), '', 'nothing written')
})

test('main: nothing in progress, the backlog\'s first; the backlog empty, said', async (t) => {
  let a = await next(standInExec(), { flags: { at: main([], ['- `first`: the first to do.', '- `second`: the next.']) } })
  t.is(a.message, 'Nothing in progress; the backlog\'s first: first: the first to do.')
  t.alike(a.attachments[0].value, { label: 'first', text: 'the first to do.' })
  a = await next(standInExec(), { flags: { at: main([], []) } })
  t.is(a.message, 'Nothing in progress, the backlog empty.')
})

hook('removed after', () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }) })
