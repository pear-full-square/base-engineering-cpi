// check: cpi/list/check, the list's format, its log walked with it, and,
// given an earlier copy, nothing at or above the position changed against
// it (README.md beside it).
import { readFileSync, existsSync } from 'bare-fs'
import { join } from 'bare-path'
import { named, parseLine, listLines, parseList, isCommit, closedBy } from '../../lib/steps.js'
import { routeOf } from '../../lib/list.js'
import { readFrom, shown, whereOf, LIST, LOG } from '../../lib/layer.js'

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
  const { list, w } = await exec.step('walk', r => `The log walked with the list, ${r.events.length} entries, its position ${r.w.position ? named(r.w.position) : 'none'}.`, () => readFrom(text, log, join(at, LOG)))
  const position = w.position ? `${named(w.position)} (line ${w.position.position})` : 'none yet'
  let against = ''
  if (typeof flags.against === 'string') {
    // the earlier copy: a file, else a revision of the layer's
    const earlier = parseList(existsSync(flags.against) ? readFileSync(flags.against, 'utf8') : shown(at, flags.against, LIST))
    const changed = list.slice(0, w.index + 1).filter((l, k) => earlier[k]?.text !== l.text)
    if (changed.length) throw new Error([`Changed at or above the position, ${position}, against ${flags.against}: ${changed.length} ${changed.length === 1 ? 'line' : 'lines'}.`, ...changed.map(l => `line ${l.position}: ${l.text}`)].join('\n'))
    against = `; nothing at or above it changed against ${flags.against}`
  }
  const said = `Well formed: ${LIST}, ${list.length} lines, its log walked with it, the position ${position}${against}.`
  exec.log('info', 'checked', said)
  return said
}
