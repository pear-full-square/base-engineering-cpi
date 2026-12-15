// route: cpi/list/route, a route's lines printed, to add directly after the
// position (README.md beside it): the route its line carries, or one given,
// or the lines given; a failure's evaluation line (--evaluate), the route's
// lines then after it while it is not yet logged. Nothing written: the task
// leader adds them. Where the list stands is the walk's, judged by none: the
// route the task leader's.
import { readFileSync, existsSync } from 'bare-fs'
import { join } from 'bare-path'
import { named, parseLine, evaluationLine, failedOf, LABEL } from '../../lib/steps.js'
import { routeOf, parseRoute, routeLines, planItems, anchorOf } from '../../lib/list.js'
import { readLayer, whereOf, LIST, PLAN } from '../../lib/layer.js'

// --item and --label, as they come in: a whole number, a label.
function flagsOf (flags) {
  if (flags.item !== undefined && !/^\d+$/.test(String(flags.item))) throw new Error(`--item=${flags.item}: not an item's number, a whole number`)
  if (flags.label !== undefined && !(typeof flags.label === 'string' && LABEL.test(flags.label))) throw new Error(`--label=${flags.label}: not a label ([a-z0-9][a-z0-9-]*)`)
  return { item: flags.item === undefined ? null : Number(flags.item), label: flags.label ?? null }
}

// The plan a route's item <n> reads: plan.md's items, and item(n): item n,
// --item and --label as given, else plan.md's (its last item, or --item's);
// item <n>, plan.md's item n; null when there is none. No plan.md, null.
function planOf (at, given) {
  if (!existsSync(join(at, PLAN))) return null
  const items = planItems(readFileSync(join(at, PLAN), 'utf8'))
  const item = n => {
    const k = n === 'n' ? given.item : n
    const label = n === 'n' ? given.label : null
    if (label && k !== null) return { n: k, label }
    const found = k === null ? items.at(-1) : items.findLast(i => i.n === k)
    return found ? { n: found.n, label: label ?? found.label } : null
  }
  return { items, item }
}

// A line as said: its label with its pointer.
const shown = named

export async function route (exec, { args = [], flags = {} } = {}) {
  const at = typeof flags.at === 'string' ? flags.at : '.'
  if (whereOf(at) !== 'layer') throw new Error(`${at}: not a task's layer, no ${LIST}`)
  const given = flagsOf(flags)
  const { list, w } = await exec.step('read', r => `The list read, ${r.list.length} lines, its position ${r.w.position ? shown(r.w.position) : 'none'}.`, () => readLayer(at))
  let anchor
  let lines
  if (flags.evaluate) {
    // the evaluation of the position's line (an evaluation, the line it
    // stands for), directly after it; none without a position
    if (w.index < 0) throw new Error('No position: no line placed yet, none to evaluate')
    anchor = w.index
    const failed = failedOf(list, w.index)
    if (!failed) throw new Error(`No line to evaluate: ${shown(list[w.index])} names no line above it`)
    lines = [evaluationLine(failed)]
  } else {
    anchor = anchorOf(list, w)
    // the lines: given, else from a route, given or the failed line's own
    // (the anchor's, no evaluation)
    const source = anchor >= 0 ? failedOf(list, anchor) : null
    if (args.length) lines = args.map((l, k) => parseLine(l, anchor + k + 2).text)
    else {
      const items = typeof flags.route === 'string' ? parseRoute(flags.route) : source ? routeOf(source) : null
      if (!items) throw new Error(`No route: ${source ? shown(source) : 'the list\'s start'} carries none (\`; route: ...\`), and none given (--route=<items>, or the lines)`)
      lines = routeLines(items, list, items.some(i => i.startsWith('item ')) ? planOf(at, given) : null, anchor >= 0 ? list[anchor] : null)
    }
  }
  const from = anchor >= 0 ? shown(list[anchor]) : 'the list\'s start'
  const what = flags.evaluate ? 'Evaluation' : 'Routed'
  // again: the lines directly after the anchor already these
  const after = list.slice(anchor + 1, anchor + 1 + lines.length).map(l => l.text)
  if (after.length === lines.length && after.every((l, k) => l === lines[k])) {
    const said = `${what} already: the ${lines.length === 1 ? 'line' : `${lines.length} lines`} directly after ${from} ${lines.length === 1 ? 'is' : 'are'} the ${flags.evaluate ? 'evaluation' : 'route'}'s; nothing to add.`
    exec.log('warn', 'again', said)
    return said
  }
  const said = [`${what}: ${lines.length} ${lines.length === 1 ? 'line' : 'lines'} to add directly after ${from}; nothing written.`, ...lines].join('\n')
  exec.log('info', 'printed', said.split('\n')[0])
  return said
}
