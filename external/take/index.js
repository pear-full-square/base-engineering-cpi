// take: cpi/wip/take <label>, before the task (README.md beside it): the
// task's backlog line and each line its closing clause pulls in moved from
// CPI's backlog to wip/, the pulled-in beneath it, each as it is; the files
// edited, nothing committed.
import { writeFileSync } from 'bare-fs'
import { join } from 'bare-path'
import { BACKLOG, WIP, taken } from '../../lib/wip.js'
import { pagesOf } from '../../lib/layer.js'

export async function take (exec, { args = [], flags = {} } = {}) {
  const at = typeof flags.at === 'string' ? flags.at : '.'
  const label = args[0]
  if (!label) throw new Error('cpi/wip/take <label> [--at=<CPI checkout>]: no label given')
  const { backlog, wip } = await exec.step('read', `${BACKLOG} and ${WIP} read.`, () => pagesOf(at))
  const out = taken(backlog, wip, label)
  if (!out) {
    const said = `${label} in wip/ already: nothing written.`
    exec.log('warn', 'there', said)
    return said
  }
  await exec.step('write', `${BACKLOG} and ${WIP} written.`, () => {
    writeFileSync(join(at, BACKLOG), out.backlog)
    writeFileSync(join(at, WIP), out.wip)
  })
  const said = `Taken: ${label} moved to wip/, ${out.pulled.length ? `${out.pulled.length} ${out.pulled.length === 1 ? 'line' : 'lines'} pulled in beneath it: ${out.pulled.join(', ')}` : 'no line pulled in'}; nothing committed.`
  exec.log('info', 'taken', said)
  return said
}
