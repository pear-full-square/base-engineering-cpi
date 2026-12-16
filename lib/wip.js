// wip/ and the backlog edited (the module's README.md, "Pulling in"): a
// task's line and the lines it pulls in moved from CPI's backlog to wip/,
// the pulled-in beneath it, each as it is; a line pulled in later; a task's
// block removed. On the pages' texts, nothing read or written here.
//   BACKLOG, WIP      the pages, backlog/README.md, wip/README.md
//   itemsOf(text)     a page's lines that are lines of it, `- `<label>`: ...`:
//                     [{ index, label, text, beneath }], index the line's
//                     in the page, text after the label, beneath true for a
//                     line indented beneath a task (wip/'s pulled-in)
//   pullsIn(text)     the labels a line's closing clause names, `pulls in:
//                     `<label>`, `<label>`, ...` (the line's last clause,
//                     after a `;`, or its text whole, a final period
//                     allowed): [label, ...], [] with no `pulls in:` in
//                     it; thrown, `pulls in:` anywhere else (any case), a
//                     label not of the form, or named twice
//   blockOf(lines, label)  wip/'s task label, its block: { start, end,
//                     labels }, its line and every line beneath it (end
//                     exclusive; labels the task's first), or null; thrown
//                     when label is a line beneath a task
//   taken(backlog, wip, label)  the task's line and each it pulls in
//                     moved (a pulled-in line's own clause not followed):
//                     { backlog, wip, pulled }, or null when the task is in
//                     wip/ already; thrown, a label not in the backlog, or
//                     in it twice
//   pulled(backlog, wip, label, item)  item's line moved beneath the task
//                     label in wip/: { backlog, wip }, or null when there
//                     already; thrown otherwise
//   closed(wip, label)  the task's block removed: { wip, labels }, or null
//                     when label is not in wip/
// For cpi-plan's handlers, on pages read through the one validator
// (lib/backlog.js's readPages, checkPages: a label once, none pulling itself
// in, each pulled-in label a backlog line), nothing of it checked again;
// the arguments' own checks kept (a label's form, where it is):
//   takenFrom(pages, label)  taken's: { backlog, wip, pulled }, or null when
//                     the task is in wip/ already; thrown, the label not in
//                     the backlog (where said), or a line it moves pulled in
//                     by another backlog line (named): the pages left valid
//   pulledFrom(pages, label, item)  pulled's: { backlog, wip }, or null when
//                     there already; thrown, the task not in wip/, the item
//                     not in the backlog, or pulled in by another backlog
//                     line (named)
//   added(pages, label, text, before)  the line `- `<label>`: <text>` put in
//                     the backlog, at its top, or before the backlog line
//                     before: { backlog }, or null when label is in the
//                     backlog or wip/ already; thrown, a label not of the
//                     form, the text not one line, its closing clause not
//                     of the form, pulling itself in, or naming a label not
//                     a backlog line; before not a backlog line
import { LABEL } from './steps.js'

export const BACKLOG = 'backlog/README.md'
export const WIP = 'wip/README.md'

const ITEM = /^( *)- `([^`]+)`:\s*(.*)$/

export function itemsOf (text) {
  const out = []
  for (const [index, line] of text.split('\n').entries()) {
    const m = ITEM.exec(line)
    if (m) out.push({ index, label: m[2], text: m[3], beneath: m[1].length > 0 })
  }
  return out
}

export function pullsIn (text) {
  const found = text.match(/pulls in:/gi) ?? []
  if (!found.length) return []
  // one, the closing clause: after a ; or the text whole, lower case
  const m = /(?:^|;\s*)pulls in:\s*([^;]*)$/.exec(text)
  if (found.length > 1 || !m) throw new Error(`not a pulls-in clause: \`pulls in:\` only as the line's closing clause, \`; pulls in: \`<label>\`, ...\`: ${text}`)
  const parts = m[1].trim().replace(/\.$/, '').split(',').map(s => s.trim())
  const labels = parts.map(p => /^`([^`]+)`$/.exec(p)?.[1])
  if (labels.some(l => !l || !LABEL.test(l))) throw new Error(`not a pulls-in clause: pulls in: ${m[1].trim()}; its labels each in backquotes, by commas`)
  const twice = labels.filter((l, k) => labels.indexOf(l) !== k)
  if (twice.length) throw new Error(`not a pulls-in clause: ${twice.map(l => `\`${l}\``).join(', ')} named twice`)
  return labels
}

const label = l => { if (typeof l !== 'string' || !LABEL.test(l)) throw new Error(`not a label: ${l}`) }

// The task a line beneath it belongs to: the nearest task line above it.
const taskAbove = (items, k) => items.slice(0, k).reverse().find(i => !i.beneath)?.label ?? null

// Where a label is in wip/: { item, task } (task the one it is beneath, or
// its own), or null.
function where (items, l) {
  const k = items.findIndex(i => i.label === l)
  if (k < 0) return null
  return { item: items[k], task: items[k].beneath ? taskAbove(items, k) : l }
}

export function blockOf (lines, l) {
  const items = itemsOf(lines.join('\n'))
  const w = where(items, l)
  if (!w) return null
  if (w.item.beneath) throw new Error(`${l}: pulled into ${w.task} in wip/, not a task of its own`)
  // its line and the lines indented beneath it
  let end = w.item.index + 1
  while (end < lines.length && /^\s+\S/.test(lines[end])) end++
  const labels = items.filter(i => i.index >= w.item.index && i.index < end).map(i => i.label)
  return { start: w.item.index, end, labels }
}

// A page's text, its lines joined, a single newline at its end.
const joined = lines => lines.join('\n').replace(/\n*$/, '\n')

// A page's lines but those at the indices given, removed; where they were,
// a blank line on both sides kept once.
function without (lines, indices) {
  const out = []
  let cut = false
  for (const [k, line] of lines.entries()) {
    if (indices.includes(k)) { cut = true; continue }
    if (cut && line === '' && out.at(-1) === '') { cut = false; continue }
    cut = false
    out.push(line)
  }
  return out
}

// The lines put in at the end of wip/'s list: after its last line, or,
// none, after the page's text, a blank line between.
function appended (wip, block) {
  const lines = wip.split('\n')
  const items = itemsOf(wip)
  if (items.length) {
    let k = items.at(-1).index + 1
    while (k < lines.length && /^\s+\S/.test(lines[k])) k++
    lines.splice(k, 0, ...block)
    return joined(lines)
  }
  return joined([...wip.replace(/\n*$/, '').split('\n'), '', ...block])
}

// The backlog's line of a label, thrown when in it twice or not there (said
// where it is instead).
function inBacklog (bItems, wItems, l) {
  const bs = bItems.filter(i => i.label === l && !i.beneath)
  if (bs.length > 1) throw new Error(`${l}: in the backlog ${bs.length} times, lines ${bs.map(i => i.index + 1).join(', ')}`)
  return backlogLine(bItems, wItems, l)
}

// The backlog's line of a label, its first; thrown when not there (said
// where it is instead).
function backlogLine (bItems, wItems, l) {
  const b = bItems.find(i => i.label === l && !i.beneath)
  if (b) return b
  throw new Error(`${l}: not in the backlog${whereSaid(wItems, l)}`)
}

const whereSaid = (wItems, l) => {
  const w = where(wItems, l)
  return w ? ` (in wip/, ${w.task === l ? 'a task in progress' : `beneath ${w.task}`})` : ''
}

// A task's line and the lines it pulls in moved from the backlog to the
// end of wip/'s list, the pulled-in beneath it.
function moved (backlog, wip, task, items) {
  const lines = backlog.split('\n')
  const block = [lines[task.index], ...items.map(i => `  ${lines[i.index]}`)]
  const out = without(lines, [task, ...items].map(i => i.index))
  return { backlog: joined(out), wip: appended(wip, block), pulled: items.map(i => i.label) }
}

export function taken (backlog, wip, l) {
  label(l)
  const bItems = itemsOf(backlog)
  const wItems = itemsOf(wip)
  const w = where(wItems, l)
  if (w && !w.item.beneath) return null
  const task = inBacklog(bItems, wItems, l)
  const labels = pullsIn(task.text)
  if (labels.includes(l)) throw new Error(`${l}: pulls itself in`)
  // every label first, nothing written on a refusal
  const missing = []
  const items = []
  for (const p of labels) {
    try { items.push(inBacklog(bItems, wItems, p)) } catch (err) { missing.push(err.message) }
  }
  if (missing.length) throw new Error(`${l}: pulls in lines not in the backlog: ${missing.join('; ')}`)
  return moved(backlog, wip, task, items)
}

export function takenFrom ({ backlog, wip, items }, l) {
  label(l)
  const w = where(items.wip, l)
  if (w && !w.item.beneath) return null
  const task = backlogLine(items.backlog, items.wip, l)
  // the pulled-in lines, each a backlog line (the validator's)
  const pulls = task.pulls.map(p => items.backlog.find(i => i.label === p))
  notPulledIn(items.backlog, [task, ...pulls].map(i => i.label))
  return moved(backlog, wip, task, pulls)
}

// The lines to move, none pulled in by a backlog line staying: else
// thrown, each named, the pages left valid.
function notPulledIn (bItems, labels) {
  const by = labels.flatMap(m => bItems.filter(i => !labels.includes(i.label) && i.pulls.includes(m)).map(i => `${m} by ${i.label}`))
  if (by.length) throw new Error(`pulled in by another backlog line, not moved: ${by.join('; ')}`)
}

export function pulled (backlog, wip, l, item) {
  return pulledBy(backlog, wip, l, item, () => inBacklog(itemsOf(backlog), itemsOf(wip), item))
}

export function pulledFrom ({ backlog, wip, items }, l, item) {
  return pulledBy(backlog, wip, l, item, () => {
    const it = backlogLine(items.backlog, items.wip, item)
    notPulledIn(items.backlog, [item])
    return it
  })
}

// A line pulled in, the item's backlog line found by find.
function pulledBy (backlog, wip, l, item, find) {
  label(l)
  label(item)
  if (item === l) throw new Error(`${l}: pulled into itself`)
  const wLines = wip.split('\n')
  const b = blockOf(wLines, l)
  if (!b) throw new Error(`${l}: not a task in wip/`)
  if (b.labels.includes(item)) return null
  const it = find()
  const lines = backlog.split('\n')
  wLines.splice(b.end, 0, `  ${lines[it.index]}`)
  return { backlog: joined(without(lines, [it.index])), wip: joined(wLines) }
}

export function added ({ backlog, wip, items }, l, text, before) {
  label(l)
  if (typeof text !== 'string' || !text.trim() || text.includes('\n')) throw new Error(`${l}: its text not a line's, one line, not empty`)
  if (before !== undefined) label(before)
  if ([...items.backlog, ...items.wip].some(i => i.label === l)) return null
  const labels = pullsIn(text)
  if (labels.includes(l)) throw new Error(`${l}: pulls itself in`)
  const missing = labels.filter(p => !items.backlog.some(i => i.label === p)).map(p => `${p}: not in the backlog${whereSaid(items.wip, p)}`)
  if (missing.length) throw new Error(`${l}: pulls in lines not in the backlog: ${missing.join('; ')}`)
  const line = `- \`${l}\`: ${text.trim()}`
  const at = before !== undefined ? backlogLine(items.backlog, items.wip, before).index : items.backlog[0]?.index
  if (at === undefined) return { backlog: joined([...backlog.replace(/\n*$/, '').split('\n'), '', line]) }
  const lines = backlog.split('\n')
  lines.splice(at, 0, line)
  return { backlog: joined(lines) }
}

export function closed (wip, l) {
  label(l)
  const lines = wip.split('\n')
  const b = blockOf(lines, l)
  if (!b) return null
  const block = lines.map((_, k) => k).filter(k => k >= b.start && k < b.end)
  return { wip: joined(without(lines, block)), labels: b.labels }
}
