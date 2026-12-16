// The backlog and wip/ read through one validator, for cpi-plan's handlers:
// their lines parsed and checked where the pages are read, once, not inside
// the edits (lib/wip.js's takenFrom, pulledFrom, added, on pages read here);
// cpi's own (pagesOf, taken, pulled) kept as they are.
//   checkPages(backlog, wip)  the pages' texts validated: each line's
//                     closing clause parsed (pullsIn), each label once
//                     across the two pages, no line pulling itself in, each
//                     label a backlog line pulls in a backlog line ->
//                     { backlog, wip, items: { backlog, wip } }, the texts
//                     and their lines (itemsOf's, each with pulls, the
//                     labels its clause names; the backlog's its top-level
//                     lines, wip/'s every one); thrown, every problem said,
//                     by page and line
//   readPages(at)     a CPI checkout's backlog/README.md and wip/README.md
//                     read and validated: checkPages'
import { readFileSync } from 'bare-fs'
import { join } from 'bare-path'
import { BACKLOG, WIP, itemsOf, pullsIn } from './wip.js'

// A page's lines, each with the labels its clause names; a clause not of
// the form a problem, its pulls none.
function linesOf (text, name, problems) {
  return itemsOf(text).map(i => {
    let pulls = []
    try { pulls = pullsIn(i.text) } catch (err) { problems.push(`${name}:${i.index + 1}: ${err.message}`) }
    return { ...i, pulls }
  })
}

export function checkPages (backlog, wip) {
  const problems = []
  const items = { backlog: linesOf(backlog, BACKLOG, problems).filter(i => !i.beneath), wip: linesOf(wip, WIP, problems) }
  const all = [...items.backlog.map(i => ({ page: BACKLOG, i })), ...items.wip.map(i => ({ page: WIP, i }))]
  const at = ({ page, i }) => `${page}:${i.index + 1}`
  for (const l of all) if (l.i.pulls.includes(l.i.label)) problems.push(`${at(l)}: ${l.i.label} pulls itself in`)
  for (const label of new Set(all.map(l => l.i.label))) {
    const there = all.filter(l => l.i.label === label)
    if (there.length > 1) problems.push(`${label}: ${there.length} times, ${there.map(at).join(', ')}`)
  }
  for (const i of items.backlog) {
    for (const p of i.pulls) {
      if (items.backlog.some(b => b.label === p)) continue
      const w = all.find(l => l.page === WIP && l.i.label === p)
      problems.push(`${BACKLOG}:${i.index + 1}: ${i.label} pulls in ${p}, not a backlog line${w ? ` (in wip/, ${at(w)})` : ''}`)
    }
  }
  if (problems.length) throw new Error(`The backlog and wip/ not valid, nothing done: ${problems.join('; ')}`)
  return { backlog, wip, items }
}

export const readPages = at => checkPages(readFileSync(join(at, BACKLOG), 'utf8'), readFileSync(join(at, WIP), 'utf8'))
