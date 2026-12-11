// measure: cpi/measure, a task's steps measured from its layer's logs,
// reading only (README.md beside it): its list and step log walked, its
// tool log (log.jsonl, action.js's) read; per step the time spent, the tool
// runs and the failures.
import { readFileSync, existsSync } from 'bare-fs'
import { join } from 'bare-path'
import { readLayer, whereOf, LIST, TOOL_LOG } from '../../lib/layer.js'
import { named } from '../../lib/steps.js'
import { parseToolLog, runsOf, measureOf } from '../../lib/measure.js'

const minutes = ms => `${Math.round(ms / 60000)} min`

export async function measure (exec, { flags = {} } = {}) {
  const at = typeof flags.at === 'string' ? flags.at : '.'
  if (whereOf(at) !== 'layer') throw new Error(`${at}: not a task's layer, no ${LIST}`)
  const { list, events } = await exec.step('read', r => `The list read, ${r.list.length} lines; the log, ${r.events.length} entries.`, () => readLayer(at))
  const file = join(at, TOOL_LOG)
  const there = existsSync(file)
  const runs = await exec.step('runs', r => there ? `The tool log read, ${r.length} runs.` : `No ${TOOL_LOG}: no tool runs.`, () => there ? runsOf(parseToolLog(readFileSync(file, 'utf8'), file)) : [])
  const m = measureOf(list, events, runs)
  const t = m.total
  // a step the runs name that the list does not have, said
  const unlisted = m.steps.filter(s => !list.some(l => named(l) === s.step)).map(s => s.step)
  const said = [
    `Measured: ${m.steps.length} steps, ${minutes(t.timeMs)} logged (${t.from ?? 'no entry'} to ${t.to ?? 'no entry'}); ${t.runs} tool runs, ${t.runsMs} ms, ${t.runsNotOk} not ok; ${t.failed} failed entries.`,
    there ? `With no step (task_step null): ${m.between.runs} runs, ${m.between.runsMs} ms, ${m.between.runsNotOk} not ok.` : `No ${TOOL_LOG} in the layer: no tool runs recorded; each step's time its span only.`,
    ...(unlisted.length ? [`Runs on steps the list does not have: ${unlisted.join(', ')}.`] : [])
  ].join(' ')
  exec.log('info', 'measured', said)
  return { message: said, attachments: [{ name: 'measure', type: 'measure', value: { ...m, toolLog: there } }] }
}
