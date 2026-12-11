// What the tests share (not a test file): a stand-in layer, a folder made
// for a test with a list (steps.md) and a log (steps.jsonl); a stand-in
// exec, a handler's execution context, its log and step only, its entries
// kept; entries of the log's shape, a minute apart; git run in a folder.
import { mkdirSync, writeFileSync, mkdtempSync } from 'bare-fs'
import { join, dirname } from 'bare-path'
import os from 'bare-os'
import { spawnSync } from 'bare-subprocess'

export const put = (dir, f, v) => { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), v) }
export const scratch = name => mkdtempSync(join(os.tmpdir(), name))
export function git (dir, ...args) {
  const r = spawnSync('git', ['-C', dir, '-c', 'user.name=test', '-c', 'user.email=test@example.invalid', '-c', 'init.defaultBranch=main', ...args], { stdio: ['ignore', 'pipe', 'pipe'] })
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${String(r.stderr).trim()}`)
  return String(r.stdout).trim()
}

// A list's page: its heading, a line of prose, its lines, a notes section
// whose lines are not the list's.
export const page = lines => `# Steps\n\nA stand-in task's list.\n\n${lines.join('\n')}\n\n## Notes\n\n- Not a step line: a note.\n`

// The log's text: an entry a line.
export const logText = events => events.map(e => JSON.stringify(e) + '\n').join('')

// A stand-in layer: a folder, its steps.md and steps.jsonl (and more files,
// { path: text }).
export function layer (lines, events = [], more = {}) {
  const dir = scratch('cpi-layer-')
  put(dir, 'steps.md', page(lines))
  put(dir, 'steps.jsonl', logText(events))
  for (const [f, v] of Object.entries(more)) put(dir, f, v)
  return dir
}

// Entries of the log's shape, a minute apart: ev(event, step) names a
// numbered line, at(event, position) an unnumbered one, point(position,
// signedOff) a commit line's done.
let clock = Date.parse('2026-12-10T10:00:00.000Z')
const time = () => new Date(clock += 60000).toISOString()
export const ev = (event, step, by = 'task-leader', note = `${step} ${event}`) => ({ time: time(), event, step, by, note })
export const at = (event, line, by = 'task-leader', note = `line ${line} ${event}`) => ({ time: time(), event, line, by, note })
// A commit line's done, at its position, saying whether the line it closes
// ended on its sign-off.
export const point = (line, signedOff, note = `line ${line} committed`) => ({ ...at('done', line, 'task-leader', note), signedOff })

// A stand-in exec, as the execution builds one: its entries in order, {
// level, event, line }; a step's line said once its result is there, a step
// that throws logged, then thrown on.
export function standInExec () {
  const entries = []
  const log = (level, event, line) => { entries.push({ level, event, line }) }
  const step = async (event, line, fn, level = 'verbose') => {
    let r
    try { r = await fn() } catch (err) {
      log(level, event, `${typeof line === 'function' ? event : line}: failed, ${err.message}`)
      throw err
    }
    log(level, event, typeof line === 'function' ? line(r) : line)
    return r
  }
  return { log, step, entries }
}
