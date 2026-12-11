// lib/wip.js and its handlers, cpi/wip/take, /pull, /close, through a
// stand-in exec on stand-in checkouts (a folder with backlog/README.md and
// wip/README.md): backlog and wip/ before and after each action, the
// refusals (nothing written), each again (nothing). Removed after.
import test, { hook } from 'brittle'
import { readFileSync, rmSync } from 'bare-fs'
import { join } from 'bare-path'
import { take, pull, close, pullsIn, itemsOf } from '../index.js'
import { put, scratch, standInExec } from './stand-in.js'

const WIP_HEAD = '# wip/\n\nThe tasks in progress.\n'
const BACKLOG_HEAD = '# backlog/\n\nThe tasks to do.\n'
const page = (head, lines) => lines.length ? `${head}\n${lines.join('\n')}\n` : head

const TASK = '- `task`: the next task, its lines pulled in; pulls in: `b`, `a`.'
const A = '- `a`: a line, `b` named in it.'
const B = '- `b`: another line.'
const C = '- `c`: a line left in the backlog.'
const OTHER = '- `other`: a task in progress.'
const BENEATH = '  - `under`: pulled into other.'

const dirs = []
function checkout (backlog, wip) {
  const dir = scratch('cpi-checkout-')
  dirs.push(dir)
  put(dir, 'backlog/README.md', page(BACKLOG_HEAD, backlog))
  put(dir, 'wip/README.md', page(WIP_HEAD, wip))
  return dir
}
const read = dir => ({ backlog: readFileSync(join(dir, 'backlog/README.md'), 'utf8'), wip: readFileSync(join(dir, 'wip/README.md'), 'utf8') })
const run = (fn, dir, ...args) => fn(standInExec(), { args, flags: { at: dir } })

test('pullsIn: the closing clause\'s labels, in order; none, []; pulls in: anywhere else, malformed or twice refused', async (t) => {
  t.alike(pullsIn('the next task; pulls in: `b`, `a`.'), ['b', 'a'])
  t.alike(pullsIn('pulls in: `one`'), ['one'], 'the text whole the clause')
  t.alike(pullsIn('a task naming `b` and pulls in nothing'), [], 'no `pulls in:`, none')
  for (const text of ['it pulls in: `b`; and more', 'x; pulls in: `a`; more after', 'x, which pulls in: `a`', 'x (pulls in: `a`)', 'x; Pulls in: `a`', 'x; PULLS IN: `a`', 'x; pulls in: `a`; pulls in: `b`']) {
    t.exception(() => pullsIn(text), /`pulls in:` only as the line's closing clause/, `refused: ${text}`)
  }
  t.exception(() => pullsIn('x; pulls in: b, `a`'), /not a pulls-in clause/)
  t.exception(() => pullsIn('x; pulls in: `a`, `a`'), /`a` named twice/)
})

test('itemsOf: a page\'s lines, those beneath a task marked', async (t) => {
  t.alike(itemsOf(page(WIP_HEAD, [OTHER, BENEATH])).map(i => [i.label, i.beneath]), [['other', false], ['under', true]])
})

test('take: the task\'s line and each it pulls in moved to wip/, the pulled-in beneath it in the clause\'s order, each as it is', async (t) => {
  const dir = checkout([C, A, TASK, B], [OTHER, BENEATH])
  const said = await run(take, dir, 'task')
  t.is(said, 'Taken: task moved to wip/, 2 lines pulled in beneath it: b, a; nothing committed.')
  t.alike(read(dir), { backlog: page(BACKLOG_HEAD, [C]), wip: page(WIP_HEAD, [OTHER, BENEATH, TASK, `  ${B}`, `  ${A}`]) })
})

test('take: into an empty wip/; a task pulling in nothing; the backlog emptied', async (t) => {
  const dir = checkout(['- `alone`: a task of its own.'], [])
  t.is(await run(take, dir, 'alone'), 'Taken: alone moved to wip/, no line pulled in; nothing committed.')
  t.alike(read(dir), { backlog: BACKLOG_HEAD, wip: page(WIP_HEAD, ['- `alone`: a task of its own.']) })
})

test('take: again, in wip/ already, nothing written', async (t) => {
  const dir = checkout([C, A, TASK, B], [])
  await run(take, dir, 'task')
  const before = read(dir)
  const exec = standInExec()
  t.is(await take(exec, { args: ['task'], flags: { at: dir } }), 'task in wip/ already: nothing written.')
  t.alike(read(dir), before)
  t.alike(exec.entries.at(-1), { level: 'warn', event: 'there', line: 'task in wip/ already: nothing written.' }, 'warned')
})

test('take: a label not in the backlog, the task\'s or one it pulls in, refused, nothing written', async (t) => {
  let dir = checkout([C], [])
  let before = read(dir)
  await t.exception(run(take, dir, 'task'), /task: not in the backlog/)
  t.alike(read(dir), before, 'the task not there: nothing written')
  dir = checkout([C, TASK, B], [OTHER, '  - `a`: pulled into other already.'])
  before = read(dir)
  await t.exception(run(take, dir, 'task'), /task: pulls in lines not in the backlog: a: not in the backlog \(in wip\/, beneath other\)/)
  t.alike(read(dir), before, 'one pulled-in not there: nothing written, b left too')
  dir = checkout([C], [OTHER, BENEATH])
  await t.exception(run(take, dir, 'under'), /under: not in the backlog \(in wip\/, beneath other\)/, 'a line pulled into another task')
  await t.exception(run(take, checkout(['- `self`: it; pulls in: `self`'], []), 'self'), /self: pulls itself in/)
  await t.exception(run(take, dir, 'Not a label'), /not a label/)
  await t.exception(run(take, dir), /no label given/)
})

test('take, pull: a label in the backlog twice refused, nothing written', async (t) => {
  const dir = checkout([C, TASK, A, B, '- `a`: the same label again.'], [OTHER])
  const before = read(dir)
  await t.exception(run(take, dir, 'task'), /a: in the backlog 2 times, lines 7, 9/)
  await t.exception(run(pull, dir, 'other', 'a'), /a: in the backlog 2 times/)
  t.alike(read(dir), before)
})

test('take, pull, close: text after the list, one blank line kept where lines left', async (t) => {
  const NOTE = 'A note after the list.'
  const dir = scratch('cpi-checkout-')
  dirs.push(dir)
  put(dir, 'backlog/README.md', `${BACKLOG_HEAD}\n${TASK}\n${A}\n${B}\n\n${NOTE}\n`)
  put(dir, 'wip/README.md', `${WIP_HEAD}\n${OTHER}\n\n${NOTE}\n`)
  await run(take, dir, 'task')
  t.is(read(dir).backlog, `${BACKLOG_HEAD}\n${NOTE}\n`, 'the backlog emptied: one blank line before the note')
  t.is(read(dir).wip, `${WIP_HEAD}\n${OTHER}\n${TASK}\n  ${B}\n  ${A}\n\n${NOTE}\n`)
  await run(close, dir, 'other')
  await run(close, dir, 'task')
  t.is(read(dir).wip, `${WIP_HEAD}\n${NOTE}\n`, 'wip/ emptied: one blank line before the note')
})

test('take: not a CPI checkout, thrown', async (t) => {
  const dir = scratch('cpi-none-')
  dirs.push(dir)
  await t.exception(run(take, dir, 'task'), /not a CPI checkout, no backlog\/README\.md/)
})

test('pull: a backlog line moved beneath a task in progress, after the lines there, as it is; again, nothing', async (t) => {
  const dir = checkout([C, A], [OTHER, BENEATH, '- `last`: another task.'])
  t.is(await run(pull, dir, 'other', 'c'), 'Pulled: c moved beneath other in wip/; nothing committed.')
  const after = { backlog: page(BACKLOG_HEAD, [A]), wip: page(WIP_HEAD, [OTHER, BENEATH, `  ${C}`, '- `last`: another task.']) }
  t.alike(read(dir), after)
  t.is(await run(pull, dir, 'other', 'c'), 'c beneath other in wip/ already: nothing written.')
  t.alike(read(dir), after, 'again: nothing written')
})

test('pull: refused, nothing written: the task not in wip/, the item not in the backlog, a line pulled in elsewhere', async (t) => {
  const dir = checkout([C], [OTHER, BENEATH, '- `last`: another task.'])
  const before = read(dir)
  await t.exception(run(pull, dir, 'task', 'c'), /task: not a task in wip\//)
  await t.exception(run(pull, dir, 'under', 'c'), /under: pulled into other in wip\/, not a task of its own/)
  await t.exception(run(pull, dir, 'other', 'gone'), /gone: not in the backlog/)
  await t.exception(run(pull, dir, 'last', 'under'), /under: not in the backlog \(in wip\/, beneath other\)/)
  await t.exception(run(pull, dir, 'other'), /both/)
  t.alike(read(dir), before)
})

test('close: the task\'s block removed, its line and every line beneath it; the others kept; again, nothing', async (t) => {
  const dir = checkout([C], [OTHER, BENEATH, TASK, `  ${B}`, `  ${A}`, '- `last`: another task.'])
  t.is(await run(close, dir, 'task'), 'Closed: task\'s block removed from wip/, with the 2 lines beneath it: b, a; nothing committed.')
  const after = { backlog: page(BACKLOG_HEAD, [C]), wip: page(WIP_HEAD, [OTHER, BENEATH, '- `last`: another task.']) }
  t.alike(read(dir), after)
  t.is(await run(close, dir, 'task'), 'task not in wip/: nothing to close, nothing written.')
  t.alike(read(dir), after, 'again: nothing written')
})

test('close: the last task, wip/ its page alone; a line beneath a task refused', async (t) => {
  const dir = checkout([], [TASK, `  ${B}`])
  await t.exception(run(close, dir, 'b'), /b: pulled into task in wip\/, not a task of its own/)
  t.is(await run(close, dir, 'task'), 'Closed: task\'s block removed from wip/, with the 1 line beneath it: b; nothing committed.')
  t.is(read(dir).wip, WIP_HEAD)
})

test('take, pull, close: a task\'s round trip, the backlog as it was but the lines taken', async (t) => {
  const dir = checkout([C, A, TASK, B, '- `d`: pulled in later.'], [])
  await run(take, dir, 'task')
  await run(pull, dir, 'task', 'd')
  t.alike(read(dir).wip, page(WIP_HEAD, [TASK, `  ${B}`, `  ${A}`, '  - `d`: pulled in later.']))
  await run(close, dir, 'task')
  t.alike(read(dir), { backlog: page(BACKLOG_HEAD, [C]), wip: WIP_HEAD })
})

hook('removed after', () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }) })
