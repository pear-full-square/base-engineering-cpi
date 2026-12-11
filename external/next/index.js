// next: cpi/next, the next line of a task's list, reading only (README.md
// beside it): on a task's layer its list and log walked; on CPI's main the
// tasks in progress and their next line, else the backlog's first.
import { readFileSync } from 'bare-fs'
import { join } from 'bare-path'
import { whereOf, readLayer, wipTasks, backlogFirst } from '../../lib/layer.js'
import { nextOf, taskOf } from '../../lib/next.js'

export async function next (exec, { flags = {} } = {}) {
  const at = typeof flags.at === 'string' ? flags.at : '.'
  if (whereOf(at) === 'layer') {
    const read = await exec.step('read', r => `The list read, ${r.list.length} lines; the log, ${r.events.length} entries.`, () => readLayer(at))
    const n = nextOf(read)
    exec.log('info', 'said', n.said)
    return { message: n.said, attachments: [{ name: 'next', type: 'line', value: n.value }] }
  }
  // CPI's main: each task in progress, its layer's list and log from its
  // remote branch, as fetched; else the backlog's first line.
  const labels = wipTasks(readFileSync(join(at, 'wip', 'README.md'), 'utf8'))
  if (!labels.length) {
    const first = await exec.step('backlog', f => f ? `The backlog's first, ${f.label}.` : 'The backlog empty.', () => backlogFirst(readFileSync(join(at, 'backlog', 'README.md'), 'utf8')))
    const said = first ? `Nothing in progress; the backlog's first: ${first.label}: ${first.text}` : 'Nothing in progress, the backlog empty.'
    exec.log('info', 'said', said)
    return { message: said, attachments: [{ name: 'backlog', type: 'line', value: first }] }
  }
  const tasks = []
  for (const label of labels) tasks.push(await exec.step('task', t => `${label}: ${t.problem ? `not read, ${t.problem}` : 'its next line read'}.`, () => taskOf(at, label)))
  const said = [`In progress: ${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'}.`, ...tasks.map(t => `${t.label}: ${t.said ?? `not read, ${t.problem}`}`)].join('\n')
  exec.log('info', 'said', said.split('\n')[0])
  return { message: said, attachments: [{ name: 'tasks', type: 'tasks', value: tasks }] }
}
