// check: cpi/list/check, the format only (README.md beside it): the list's
// lines, the log's entries; the list's validity the task leader's, judged
// by no tool.
import { readFileSync, existsSync } from 'bare-fs'
import { join } from 'bare-path'
import { named, parseLine, listLines, parseLog, isCommit, closedBy } from '../../lib/steps.js'
import { routeOf } from '../../lib/list.js'
import { whereOf, LIST, LOG } from '../../lib/layer.js'

// Each line's problems, every one: its format, the route it carries, a
// commit line naming a line above it (`<line>'s point`).
function problemsOf (text) {
  const out = []
  // a line not well formed kept by its position, so the others' stay
  const lines = listLines(text).map((l, k) => {
    try { return parseLine(l, k + 1) } catch (err) { out.push(err.message); return { position: k + 1, id: null, title: '', what: '' } }
  })
  for (const [k, line] of lines.entries()) {
    if (!line.text) continue
    try { routeOf(line) } catch (err) { out.push(`${named(line)}: ${err.message}`) }
    if (isCommit(line) && !closedBy(lines, k)) out.push(`${named(line)}: a commit line naming no line above it (\`<line>'s point\`)`)
  }
  return out
}

export async function check (exec, { flags = {} } = {}) {
  const at = typeof flags.at === 'string' ? flags.at : '.'
  if (whereOf(at) !== 'layer') throw new Error(`${at}: not a task's layer, no ${LIST}`)
  const text = readFileSync(join(at, LIST), 'utf8')
  const problems = await exec.step('format', p => `The format: ${p.length ? `${p.length} problems` : 'every line well formed'}.`, () => problemsOf(text))
  if (problems.length) throw new Error([`Not well formed: ${LIST}, ${problems.length} ${problems.length === 1 ? 'problem' : 'problems'}.`, ...problems].join('\n'))
  const log = existsSync(join(at, LOG)) ? readFileSync(join(at, LOG), 'utf8') : ''
  const events = await exec.step('log', e => `The log's entries, ${e.length}, each of its shape.`, () => parseLog(log, join(at, LOG)))
  const said = `Well formed: ${LIST}, ${listLines(text).length} lines; ${LOG}, ${events.length} ${events.length === 1 ? 'entry' : 'entries'}.`
  exec.log('info', 'checked', said)
  return said
}
