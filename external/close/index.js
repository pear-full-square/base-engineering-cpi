// close: cpi/wip/close <label>, after the task (README.md beside it): the
// task's block removed from wip/, its line and every line beneath it; the
// file edited, nothing committed.
import { writeFileSync } from 'bare-fs'
import { join } from 'bare-path'
import { WIP, closed } from '../../lib/wip.js'
import { pagesOf } from '../../lib/layer.js'

export async function close (exec, { args = [], flags = {} } = {}) {
  const at = typeof flags.at === 'string' ? flags.at : '.'
  const label = args[0]
  if (!label) throw new Error('cpi/wip/close <label> [--at=<CPI checkout>]: no label given')
  const { wip } = await exec.step('read', `${WIP} read.`, () => pagesOf(at, [WIP]))
  const out = closed(wip, label)
  if (!out) {
    const said = `${label} not in wip/: nothing to close, nothing written.`
    exec.log('warn', 'none', said)
    return said
  }
  await exec.step('write', `${WIP} written.`, () => writeFileSync(join(at, WIP), out.wip))
  const beneath = out.labels.slice(1)
  const said = `Closed: ${label}'s block removed from wip/, ${beneath.length ? `with the ${beneath.length} ${beneath.length === 1 ? 'line' : 'lines'} beneath it: ${beneath.join(', ')}` : 'no line beneath it'}; nothing committed.`
  exec.log('info', 'closed', said)
  return said
}
