// The list's maintenance (the module's README.md, "The list's maintenance"):
// a route's lines, by label, made for the task leader to add after the
// position; nothing written, the list the task leader's.
//   routeOf(line)     the route a line carries, the last clause of its
//                     what, `; route: <item>, <item>, ...`: [item, ...], or
//                     null; an item a label (the list's last line with it,
//                     as is, its number kept; commit a commit line, its
//                     side the line's directly before it) or item
//                     <n> (plan.md's item n's line, drafted; item n,
//                     plan.md's last item or the one given)
//   parseRoute(text)  a route's items from their text, checked: [item, ...]
//   routeLines(items, list, plan, before)  a route's lines, to add after
//                     the line before (the anchor, or null): [text, ...];
//                     a commit line's copy its side the line's directly
//                     before it in the route (before, when it is first);
//                     plan, for item <n>, { items,
//                     item }: plan.md's items (planItems) and item(n), the
//                     plan's item n ('n': the last, or the one given), {
//                     n, label } or null; null when there is no plan.md,
//                     item <n> refused; its line `- 9.<n>. [<directive>
//                     <side>] <label>: plan.md's item <n>; route: <label>
//                     (<action>)`, its directive, side and action the last
//                     item's line's (the list's last line labelled as one
//                     of plan.md's items)
//   planItems(text)   plan.md's items, its "## Items" section only (to the
//                     next `## `), `<n>. **<label>**: ...`: [{ n,
//                     label }, ...], each title checked a label (LABEL),
//                     backquotes aside; one not, thrown
//   anchorOf(list, w)  where a route's lines go: after the position, or,
//                     its next line a failure's evaluation not yet logged,
//                     after that line -> index
import { isCommit, isEvaluation, LABEL } from './steps.js'

const ITEM = /^item (\d+|n)$/
export function parseRoute (text) {
  const items = text.split(',').map(s => s.trim())
  if (!items.length || items.some(i => !LABEL.test(i) && !ITEM.test(i))) throw new Error(`not a route: ${text}; its items a line's label, or item <n>, by commas`)
  return items
}

export function routeOf (line) {
  const m = /;\s*route:\s*([^;]+)$/.exec(line.what)
  return m ? parseRoute(m[1]) : null
}

export function routeLines (items, list, plan = null, before = null) {
  // the side of the line directly before, as the route goes
  let side = before?.side ?? null
  return items.map(i => {
    const m = ITEM.exec(i)
    if (!m) {
      const again = list.findLast(l => l.label === i)
      if (!again) throw new Error(`a route's ${i}: no line with that label in the list`)
      // a commit commits what came before it: on that line's side
      if (isCommit(again) && side) {
        const bracket = `[${again.directive} ${again.side}]`
        return again.text.replace(bracket, `[${again.directive} ${side}]`)
      }
      side = again.side
      return again.text
    }
    if (!plan) throw new Error(`a route's ${i}: no plan.md, its items read from it`)
    const item = plan.item(m[1] === 'n' ? 'n' : Number(m[1]))
    if (!item) throw new Error(`a route's ${i}: the plan's item not found in plan.md (or --item and --label)`)
    // the last item's line: the list's last line labelled as one of
    // plan.md's items
    const like = list.findLast(l => plan.items.some(p => p.label === l.label))
    if (!like) throw new Error(`a route's ${i}: no line of plan.md's items in the list to take its directive, side and action from`)
    side = like.side
    return `- 9.${item.n}. [${like.directive} ${like.side}] ${item.label}: plan.md's item ${item.n}; route: ${item.label} (${like.action})`
  })
}

export function planItems (text) {
  // the "## Items" section alone, to the next `## ` heading
  const at = text.search(/^## Items[ \t]*$/m)
  const section = at < 0 ? '' : text.slice(at).split(/\n(?=## )/)[0]
  return [...section.matchAll(/^(\d+)\. \*\*(.+?)\*\*/gm)].map(m => {
    const label = m[2].replace(/`/g, '').trim()
    if (!LABEL.test(label)) throw new Error(`plan.md's item ${m[1]}: its title ${m[2]}, not a label ([a-z0-9][a-z0-9-]*)`)
    return { n: Number(m[1]), label }
  })
}

export function anchorOf (list, w) {
  const next = list[w.index + 1]
  return !w.open && next && isEvaluation(next) ? w.index + 1 : w.index
}
