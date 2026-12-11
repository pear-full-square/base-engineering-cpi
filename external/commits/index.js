// commits: cpi/list/commits, the template's default commit lines put in
// (README.md beside it): after 4, 5, each 9.n, 11, 17 and the last line on a
// side before a side change, each where it has none, after the position.
import { writeFileSync } from 'bare-fs'
import { join } from 'bare-path'
import { named, parseList } from '../../lib/steps.js'
import { commitsDue, commitLine, insertAll } from '../../lib/list.js'
import { readLayer, whereOf, LIST } from '../../lib/layer.js'

export async function commits (exec, { flags = {} } = {}) {
  const at = typeof flags.at === 'string' ? flags.at : '.'
  if (whereOf(at) !== 'layer') throw new Error(`${at}: not a task's layer, no ${LIST}`)
  const { text, list, w } = await exec.step('read', r => `The list read, ${r.list.length} lines, its position ${r.w.position ? named(r.w.position) : 'none'}.`, () => readLayer(at))
  const due = commitsDue(list, Math.max(w.index, 0))
  if (!due.length) {
    exec.log('info', 'none', 'No commit line to put in: each there already.')
    return 'No commit line to put in: each there already.'
  }
  const out = insertAll(text, list, due.map(k => ({ index: k, lines: [commitLine(list[k])] })))
  await exec.step('write', `${LIST} written, ${due.length} commit lines put in.`, () => {
    parseList(out)
    writeFileSync(join(at, LIST), out)
  })
  const said = `Commits: ${due.length} commit ${due.length === 1 ? 'line' : 'lines'} put in, after ${due.map(k => named(list[k])).join(', ')}.`
  exec.log('info', 'put', said)
  return said
}
