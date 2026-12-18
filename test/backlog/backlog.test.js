// lib/backlog.js, the backlog and wip/ read through one validator, and
// lib/wip.js's edits on pages read through it (takenFrom, pulledFrom,
// added), on the pages' texts and a stand-in checkout's (a folder with
// backlog/README.md and wip/README.md): valid pages their lines; each
// problem said, by page and line, all at once; the edits, a task's lines
// moved to wip/ and a line pulled in beneath it, nothing of the
// validator's checked again, the arguments' own checks kept, a line another
// backlog line pulls in refused; a line added at the top or before a
// backlog line. Removed after.
import test, { hook } from 'brittle'
import { rmSync } from 'bare-fs'
import { checkPages, readPages, takenFrom, pulledFrom, added } from '../../index.js'
import { put, scratch } from '../stand-in.js'

const WIP_HEAD = '# wip/\n\nThe tasks in progress.\n'
const BACKLOG_HEAD = '# backlog/\n\nThe tasks to do.\n'
const page = (head, lines) => lines.length ? `${head}\n${lines.join('\n')}\n` : head

const TASK = '- `task`: the next task; pulls in: `b`, `a`.'
const A = '- `a`: a line.'
const B = '- `b`: another line.'
const C = '- `c`: a line left in the backlog.'
const OTHER = '- `other`: a task in progress; pulls in: `under`.'
const BENEATH = '  - `under`: pulled into other.'
const pages = (backlog, wip) => checkPages(page(BACKLOG_HEAD, backlog), page(WIP_HEAD, wip))

const dirs = []

test('checkPages: valid pages, their lines, each with the labels it pulls in; the backlog\'s its top-level lines', async (t) => {
  const p = pages([C, A, TASK, B, '  - `note`: indented, not a backlog line.'], [OTHER, BENEATH])
  t.alike(p.items.backlog.map(i => [i.label, i.pulls]), [['c', []], ['a', []], ['task', ['b', 'a']], ['b', []]])
  t.alike(p.items.wip.map(i => [i.label, i.beneath, i.pulls]), [['other', false, ['under']], ['under', true, []]])
  t.is(p.backlog, page(BACKLOG_HEAD, [C, A, TASK, B, '  - `note`: indented, not a backlog line.']), 'the texts as read')
  t.alike(pages([], []).items, { backlog: [], wip: [] }, 'empty pages valid')
})

test('checkPages: a label twice, across the two pages; a line pulling itself in; a pulled-in label missing; a clause not of the form: each said, by page and line, all at once', async (t) => {
  const twice = () => pages([A, C, A], [])
  t.exception(twice, /^Error: The backlog and wip\/ not valid, nothing done: a: 2 times, backlog\/README\.md:5, backlog\/README\.md:7$/)
  t.exception(() => pages([A], [OTHER, '  - `a`: a line.']), /a: 2 times, backlog\/README\.md:5, wip\/README\.md:6/, 'in the backlog and wip/')
  t.exception(() => pages(['- `self`: itself; pulls in: `self`.'], []), /backlog\/README\.md:5: self pulls itself in/)
  t.exception(() => pages([], ['- `self`: itself; pulls in: `self`.']), /wip\/README\.md:5: self pulls itself in/, 'wip/\'s lines too')
  t.exception(() => pages([TASK, B], []), /backlog\/README\.md:5: task pulls in a, not a backlog line$/)
  t.exception(() => pages([TASK, B], [OTHER, '  - `a`: a line.']), /task pulls in a, not a backlog line \(in wip\/, wip\/README\.md:6\)/, 'where it is said')
  t.exception(() => pages(['- `bad`: x; pulls in: b'], []), /backlog\/README\.md:5: not a pulls-in clause/)
  t.exception(() => pages([A, A, '- `self`: x; pulls in: `self`, `gone`.'], []), /backlog\/README\.md:7: self pulls itself in; a: 2 times, .*; backlog\/README\.md:7: self pulls in gone, not a backlog line/, 'all at once')
  t.execution(() => pages([C], [OTHER, BENEATH, '  - `x`: its own clause not followed; pulls in: `elsewhere`.']), 'a wip/ line\'s pulled-in labels not looked for')
})

test('readPages: a checkout\'s two pages read through the validator; a page not there thrown', async (t) => {
  const dir = scratch('cpi-checkout-')
  dirs.push(dir)
  put(dir, 'backlog/README.md', page(BACKLOG_HEAD, [C]))
  t.exception(() => readPages(dir), /wip\/README\.md/, 'no wip/README.md')
  put(dir, 'wip/README.md', page(WIP_HEAD, [OTHER, BENEATH]))
  t.alike(readPages(dir).items.backlog.map(i => i.label), ['c'])
  put(dir, 'backlog/README.md', page(BACKLOG_HEAD, [C, C]))
  t.exception(() => readPages(dir), /c: 2 times/)
})

test('takenFrom, pulledFrom: a task taken and a line pulled, on pages validated', async (t) => {
  const backlog = [C, A, TASK, B, '- `d`: pulled in later.']
  const p = pages(backlog, [OTHER, BENEATH])
  t.alike(takenFrom(p, 'task'), { backlog: page(BACKLOG_HEAD, [C, '- `d`: pulled in later.']), wip: page(WIP_HEAD, [OTHER, BENEATH, TASK, `  ${B}`, `  ${A}`]), pulled: ['b', 'a'] }, 'the task and its lines moved, the pulled-in beneath it')
  t.is(takenFrom(pages([C], [TASK, `  ${B}`, `  ${A}`]), 'task'), null, 'again, in wip/ already')
  const q = pages([C, '- `d`: pulled in later.'], [TASK, `  ${B}`])
  t.alike(pulledFrom(q, 'task', 'd'), { backlog: page(BACKLOG_HEAD, [C]), wip: page(WIP_HEAD, [TASK, `  ${B}`, '  - `d`: pulled in later.']) }, 'd moved beneath the task')
  t.is(pulledFrom(q, 'task', 'b'), null, 'again, beneath it already')
})

test('takenFrom, pulledFrom: the arguments\' own checks kept: a label\'s form, where it is', async (t) => {
  const p = pages([C], [OTHER, BENEATH])
  t.exception(() => takenFrom(p, 'Not a label'), /not a label/)
  t.exception(() => takenFrom(p, 'gone'), /^Error: gone: not in the backlog$/)
  t.exception(() => takenFrom(p, 'under'), /under: not in the backlog \(in wip\/, beneath other\)/)
  t.exception(() => pulledFrom(p, 'gone', 'c'), /gone: not a task in wip\//)
  t.exception(() => pulledFrom(p, 'other', 'other'), /pulled into itself/)
  t.exception(() => pulledFrom(p, 'other', 'gone'), /gone: not in the backlog/)
  t.exception(() => pulledFrom(p, 'under', 'c'), /under: pulled into other in wip\/, not a task of its own/)
})

test('takenFrom, pulledFrom: a line another backlog line pulls in refused, that line named; the pages left valid', async (t) => {
  const big = '- `big`: a larger task; pulls in: `x`.'
  const X = '- `x`: a line big pulls in.'
  const p = pages([big, X, TASK, A, B, '- `t2`: another task; pulls in: `a`.'], [OTHER, BENEATH])
  t.exception(() => takenFrom(p, 'x'), /^Error: pulled in by another backlog line, not moved: x by big$/, 'take x refused')
  t.exception(() => takenFrom(p, 'task'), /not moved: a by t2$/, 'a line it pulls in, pulled in by another')
  t.exception(() => pulledFrom(p, 'other', 'x'), /^Error: pulled in by another backlog line, not moved: x by big$/, 'pull other x refused')
  const out = takenFrom(p, 'big')
  t.alike(out.pulled, ['x'], 'big itself, x with it')
  t.execution(() => checkPages(out.backlog, out.wip), 'the pages after it valid')
})

test('added: the line at the backlog\'s top, or before a backlog line; into an empty backlog; again, nothing', async (t) => {
  const p = pages([C, A, TASK, B], [OTHER, BENEATH])
  const line = '- `new`: a new line; pulls in: `c`.'
  t.alike(added(p, 'new', 'a new line; pulls in: `c`.'), { backlog: page(BACKLOG_HEAD, [line, C, A, TASK, B]) }, 'at the top')
  t.alike(added(p, 'new', 'a new line; pulls in: `c`.', 'task'), { backlog: page(BACKLOG_HEAD, [C, A, line, TASK, B]) }, 'before task')
  t.alike(added(pages([], []), 'new', 'the first line.'), { backlog: page(BACKLOG_HEAD, ['- `new`: the first line.']) }, 'an empty backlog')
  t.alike(added(p, 'new', '  its text trimmed.  '), { backlog: page(BACKLOG_HEAD, ['- `new`: its text trimmed.', C, A, TASK, B]) })
  t.is(added(p, 'c', 'another text.'), null, 'in the backlog already')
  t.is(added(p, 'other', 'another text.'), null, 'a task in wip/')
  t.is(added(p, 'under', 'another text.'), null, 'beneath a task in wip/')
})

test('added: refused: a label not of the form, a text not one line, its clause not of the form, pulling itself in, a label it pulls in not a backlog line, before not a backlog line', async (t) => {
  const p = pages([C, A], [OTHER, BENEATH])
  t.exception(() => added(p, 'Not a label', 'x'), /not a label/)
  t.exception(() => added(p, 'new', 'x', 'Not a label'), /not a label/)
  t.exception(() => added(p, 'new', ' '), /new: its text not a line's, one line, not empty/)
  t.exception(() => added(p, 'new', 'two\nlines'), /one line/)
  t.exception(() => added(p, 'new', 'x; pulls in: c'), /not a pulls-in clause/)
  t.exception(() => added(p, 'new', 'x; pulls in: `new`'), /new: pulls itself in/)
  t.exception(() => added(p, 'new', 'x; pulls in: `a`, `under`, `gone`'), /new: pulls in lines not in the backlog: under: not in the backlog \(in wip\/, beneath other\); gone: not in the backlog$/)
  t.exception(() => added(p, 'new', 'x', 'other'), /other: not in the backlog \(in wip\/, a task in progress\)/)
})

hook('removed after', () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }) })
