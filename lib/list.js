// The list's maintenance (the module's README.md, "The list's maintenance"):
// lines put in after the position, nothing at or above it changed; commits
// and routes lines like any other.
//   COMMIT            a commit line's title, Commit
//   isCommit(line)    an unnumbered line titled Commit
//   commitLine(before)  a commit line's text, closing the line before it:
//                     `- [A <its side>] Commit: <its name>'s point, the
//                     layer committed and pushed (`commit.js`)`
//   commitsDue(list, from)  the lines from index from on that take a
//                     default commit line after them and have none: 4, 5,
//                     each 9.n, 11, 17, and the last line on a side before a
//                     side change (N/A lines and commit lines never, N/A
//                     lines passed over) -> [index, ...]
//   routeOf(line)     the route a line carries, the last clause of its
//                     what, `; route: <item>, <item>, ...`: [item, ...], or
//                     null; an item a line's number (that line again, as
//                     the list has it last), commit (a commit line), or 9.n
//                     (the plan's item's line, a reset's)
//   parseRoute(text)  a route's items from their text, checked: [item, ...]
//   routeLines(items, list, index, item)  a route's lines, put after the
//                     line at index: [text, ...]; item, a reset's 9.n: { n,
//                     title }, its directive, side and action the last 9.n
//                     line's; a commit directly after a failure's
//                     evaluation closing the line failed
//   planItem(text, n)  plan.md's item n (its last item if n is not given):
//                     { n, title }, or null
//   insert(text, list, index, lines)  the list's text with lines put
//                     directly after the line at index (-1: before the
//                     first line), everything else as it was
//   insertAll(text, list, [{ index, lines }, ...])  the same, several at once
//   anchorOf(list, w)  where a route's lines go: after the position, or,
//                     its next line a failure's evaluation not yet logged,
//                     after that line -> index
import { named, parseLine, listLines, isEvaluation, failedOf, COMMIT, isCommit } from './steps.js'

// COMMIT and isCommit the walk's too (steps.js), given here as well
export { COMMIT, isCommit }

export const commitLine = before => `- [A ${before.side}] ${COMMIT}: ${named(before)}'s point, the layer committed and pushed (\`commit.js\`)`

// 17 a point whatever 18's side or directive: the log's last line, its
// commit before close.js deletes the layer
const POINTS = id => ['4', '5', '11', '17'].includes(id) || /^9\.\d+$/.test(id ?? '')

export function commitsDue (list, from = 0) {
  const due = []
  const run = list.map((l, k) => k).filter(k => list[k].directive !== 'N/A' && !isCommit(list[k]))
  for (const [j, k] of run.entries()) {
    const line = list[k]
    const after = list[k + 1]
    if (k < from || (after && isCommit(after))) continue
    // the next line run, past the N/A lines; a commit line between them
    // the side in hand's
    const following = run[j + 1] === undefined ? null : list[run[j + 1]]
    if (POINTS(line.id) || (following && following.side !== line.side)) due.push(k)
  }
  return due
}

const ITEM = /^(?:\d+|9\.\d+|9\.n|commit)$/
export function parseRoute (text) {
  const items = text.split(',').map(s => s.trim())
  if (!items.length || items.some(i => !ITEM.test(i))) throw new Error(`not a route: ${text}; its items a line's number, commit, or 9.n, by commas`)
  if (items.filter(i => i === '9.n').length > 1) throw new Error(`not a route: ${text}; one 9.n at most, the plan's item`)
  return items
}

export function routeOf (line) {
  const m = /;\s*route:\s*([^;]+)$/.exec(line.what)
  return m ? parseRoute(m[1]) : null
}

export function routeLines (items, list, index, item = null) {
  const out = []
  // after a failure's evaluation, a commit closes the line failed (its side
  // the same)
  let before = list[index] && isEvaluation(list[index]) ? failedOf(list, index) : list[index] ?? null
  for (const i of items) {
    let text
    if (i === 'commit') {
      if (!before) throw new Error('a route\'s commit with no line before it')
      text = commitLine(before)
    } else if (i === '9.n') {
      if (!item) throw new Error('a route\'s 9.n: the plan\'s item not given (plan.md, or --item and --title)')
      const like = list.findLast(l => /^9\.\d+$/.test(l.id ?? ''))
      if (!like) throw new Error('a route\'s 9.n: no 9.n line in the list to take its directive, side and action from')
      text = `- 9.${item.n}. [${like.directive} ${like.side}] ${item.title}: plan.md's item ${item.n} (${like.action})`
    } else {
      const again = list.findLast(l => l.id === i)
      if (!again) throw new Error(`a route's ${i}: no such line in the list`)
      text = again.text
    }
    // its place once put in: directly after the line at index
    before = parseLine(text, index + out.length + 2)
    out.push(text)
  }
  return out
}

export function planItem (text, n = null) {
  const items = [...text.matchAll(/^(\d+)\. \*\*(.+?)\*\*/gm)].map(m => ({ n: Number(m[1]), title: m[2].replace(/`/g, '').trim() }))
  const item = n === null ? items.at(-1) : items.findLast(i => i.n === Number(n))
  return item ?? null
}

export function insert (text, list, index, lines) {
  return insertAll(text, list, [{ index, lines }])
}

export function insertAll (text, list, puts) {
  const all = text.split('\n')
  // the list's lines' places in the text: the lines beginning `- ` before
  // the first `## `
  const places = []
  for (const [k, l] of all.entries()) {
    if (k > 0 && l.startsWith('## ')) break
    if (l.startsWith('- ')) places.push(k)
  }
  if (places.length !== listLines(text).length || places.length !== list.length) throw new Error('the list\'s text is not the list read')
  // none yet: before the first `## `, else at the end
  const section = all.findIndex((l, k) => k > 0 && l.startsWith('## '))
  const placeOf = index => index >= 0 ? places[index] + 1 : places.length ? places[0] : section >= 0 ? section : all.length
  // from the last place up, each put in leaving the places above it as they were
  const out = [...all]
  for (const { index, lines } of [...puts].sort((a, b) => b.index - a.index)) out.splice(placeOf(index), 0, ...lines)
  return out.join('\n')
}

export function anchorOf (list, w) {
  const next = list[w.index + 1]
  return !w.open && next && isEvaluation(next) ? w.index + 1 : w.index
}

