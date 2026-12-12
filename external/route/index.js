// route: cpi/list/route, a route's lines put directly after the position
// (README.md beside it): the route its line carries, or one given, or the
// lines given; a failure's evaluation line (--evaluate), the route's lines
// then after it while it is not yet logged; nothing at or above the
// position changed. Where the list stands is the walk's, judged by none: the
// route the task leader's.
import { readFileSync, writeFileSync, existsSync } from 'bare-fs'
import { join } from 'bare-path'
import { named, parseLine, parseList, evaluationLine, failedOf } from '../../lib/steps.js'
import { routeOf, parseRoute, routeLines, planItem, insert, anchorOf } from '../../lib/list.js'
import { readLayer, whereOf, LIST, PLAN } from '../../lib/layer.js'

// The plan's item a route's 9.n stands for: --item and --title as given,
// else plan.md's (its last item, or --item's); null when there is neither.
function itemOf (at, flags) {
  const n = flags.item === undefined ? null : Number(flags.item)
  if (typeof flags.title === 'string' && n !== null) return { n, title: flags.title }
  const plan = existsSync(join(at, PLAN)) ? planItem(readFileSync(join(at, PLAN), 'utf8'), n) : null
  return plan ? { n: plan.n, title: typeof flags.title === 'string' ? flags.title : plan.title } : null
}

export async function route (exec, { args = [], flags = {} } = {}) {
  const at = typeof flags.at === 'string' ? flags.at : '.'
  if (whereOf(at) !== 'layer') throw new Error(`${at}: not a task's layer, no ${LIST}`)
  const { text, list, w } = await exec.step('read', r => `The list read, ${r.list.length} lines, its position ${r.w.position ? named(r.w.position) : 'none'}.`, () => readLayer(at))
  let anchor
  let lines
  if (flags.evaluate) {
    // the evaluation of the position's line (back past an evaluation, the
    // line failed), directly after it; none without a position
    if (w.index < 0) throw new Error('No position: no line placed yet, none to evaluate')
    anchor = w.index
    lines = [evaluationLine(failedOf(list, w.index))]
  } else {
    anchor = anchorOf(list, w)
    // the lines: given, else from a route, given or the failed line's own
    // (the anchor's, no evaluation)
    const source = anchor >= 0 ? failedOf(list, anchor) : null
    if (args.length) lines = args.map((l, k) => parseLine(l, anchor + k + 2).text)
    else {
      const items = typeof flags.route === 'string' ? parseRoute(flags.route) : source ? routeOf(source) : null
      if (!items) throw new Error(`No route: ${source ? named(source) : 'the list\'s start'} carries none (\`; route: ...\`), and none given (--route=<items>, or the lines)`)
      lines = routeLines(items, list, anchor, items.includes('9.n') ? itemOf(at, flags) : null)
    }
  }
  const from = anchor >= 0 ? named(list[anchor]) : 'the list\'s start'
  // again: the lines directly after the anchor already these
  const after = list.slice(anchor + 1, anchor + 1 + lines.length).map(l => l.text)
  if (after.length === lines.length && after.every((l, k) => l === lines[k])) {
    const said = `${flags.evaluate ? 'Evaluation' : 'Routed'} already: the ${lines.length === 1 ? 'line' : `${lines.length} lines`} directly after ${from} ${lines.length === 1 ? 'is' : 'are'} the ${flags.evaluate ? 'evaluation' : 'route'}'s; nothing put in.`
    exec.log('warn', 'again', said)
    return said
  }
  const out = insert(text, list, anchor, lines)
  await exec.step('write', `${LIST} written, ${lines.length} lines put in after ${from}.`, () => {
    parseList(out)
    writeFileSync(join(at, LIST), out)
  })
  const said = [`${flags.evaluate ? 'Evaluation' : 'Routed'}: ${lines.length} ${lines.length === 1 ? 'line' : 'lines'} put in directly after ${from}.`, ...lines].join('\n')
  exec.log('info', 'put', said.split('\n')[0])
  return said
}
