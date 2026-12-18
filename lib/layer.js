// Where the actions read: a task's layer (its list and log, a folder with
// steps.md; its tool log), or, from CPI's main, its tasks' layers read from
// their remote branches (lib/README.md).
//   LIST, LOG, PLAN, TOOL_LOG  a layer's files: steps.md, steps.jsonl,
//                     plan.md; log.jsonl, the tool runs' (action.js's)
//   readLayerOver(at)  a layer's list and log for cpi/task's and cpi/plan's
//                     handlers: the entries read as written, not checked
//                     again (parseEntries), walked over the entries the walk cannot
//                     place (walkOver, w.unplaced): { text, list, events, w }
//   readFromOver(text, log)  the same from their texts
//   shown(at, ref, file)  a file at a git revision, from the repository at
//                     at (git show <ref>:<file>); thrown, said, when not there
//   commitOf(at, ref)  a revision's commit, as fetched: { commit, date },
//                     its short hash and its date; thrown, said, when not there
import { readFileSync, existsSync } from 'bare-fs'
import { join } from 'bare-path'
import { spawnSync } from 'bare-subprocess'
import { parseList, parseEntries, walkOver } from './steps.js'

export const LIST = 'steps.md'
export const LOG = 'steps.jsonl'
export const PLAN = 'plan.md'
export const TOOL_LOG = 'log.jsonl'

export function readFromOver (text, log, name = LOG) {
  const list = parseList(text)
  const events = parseEntries(log, name)
  return { text, list, events, w: walkOver(list, events) }
}

export const readLayerOver = at => readFromOver(readFileSync(join(at, LIST), 'utf8'), existsSync(join(at, LOG)) ? readFileSync(join(at, LOG), 'utf8') : '', join(at, LOG))

export function shown (at, ref, file) {
  const r = spawnSync('git', ['show', `${ref}:${file}`], { cwd: at, stdio: ['ignore', 'pipe', 'pipe'] })
  if (r.status !== 0) throw new Error(`${ref}:${file}: not there (${String(r.stderr).trim()})`)
  return String(r.stdout)
}

export function commitOf (at, ref) {
  const r = spawnSync('git', ['show', '-s', '--format=%h %cs', ref], { cwd: at, stdio: ['ignore', 'pipe', 'pipe'] })
  if (r.status !== 0) throw new Error(`${ref}: not there (${String(r.stderr).trim()})`)
  const [commit, date] = String(r.stdout).trim().split(' ')
  return { commit, date }
}
