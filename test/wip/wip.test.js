// lib/wip.js: pullsIn, a line's closing clause read, and itemsOf, a page's
// lines, those beneath a task marked.
import test from 'brittle'
import { pullsIn, itemsOf } from '../../index.js'

const WIP_HEAD = '# wip/\n\nThe tasks in progress.\n'
const page = (head, lines) => lines.length ? `${head}\n${lines.join('\n')}\n` : head

const OTHER = '- `other`: a task in progress.'
const BENEATH = '  - `under`: pulled into other.'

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

