// pull: cpi/wip/pull <label> <item>, a line pulled into a task in progress
// (README.md beside it): the backlog's line item moved beneath the task
// label in wip/, as it is; the files edited, nothing committed.
import { writeFileSync } from 'bare-fs'
import { join } from 'bare-path'
import { BACKLOG, WIP, pulled } from '../../lib/wip.js'
import { pagesOf } from '../../lib/layer.js'

export async function pull (exec, { args = [], flags = {} } = {}) {
  const at = typeof flags.at === 'string' ? flags.at : '.'
  const [label, item] = args
  if (!label || !item) throw new Error('cpi/wip/pull <label> <item> [--at=<CPI checkout>]: a task\'s label and the backlog line\'s, both')
  const { backlog, wip } = await exec.step('read', `${BACKLOG} and ${WIP} read.`, () => pagesOf(at))
  const out = pulled(backlog, wip, label, item)
  if (!out) {
    const said = `${item} beneath ${label} in wip/ already: nothing written.`
    exec.log('warn', 'there', said)
    return said
  }
  await exec.step('write', `${BACKLOG} and ${WIP} written.`, () => {
    writeFileSync(join(at, BACKLOG), out.backlog)
    writeFileSync(join(at, WIP), out.wip)
  })
  const said = `Pulled: ${item} moved beneath ${label} in wip/; nothing committed.`
  exec.log('info', 'pulled', said)
  return said
}
