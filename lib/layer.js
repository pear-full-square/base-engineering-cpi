// Where the actions read: a task's layer (its list and log, a folder with
// steps.md; its tool log), or CPI's main (wip/ and backlog/), its tasks'
// layers read from their remote branches (the module's README.md, "Where it
// reads").
//   LIST, LOG, PLAN, TOOL_LOG  a layer's files: steps.md, steps.jsonl,
//                     plan.md; log.jsonl, the tool runs' (action.js's)
//   whereOf(at)       'layer' (steps.md there), 'main' (wip/README.md
//                     there); else thrown
//   readLayer(at)     a layer's list and log, read and walked: { text, list,
//                     events, w }
//   readFrom(text, log)  the same from their texts
//   readLayerOver(at)  a layer's list and log for cpi-task's and cpi-plan's
//                     handlers: the entries read as written, not checked
//                     again (parseEntries), walked over the entries the walk cannot
//                     place (walkOver, w.unplaced): { text, list, events, w }
//   readFromOver(text, log)  the same from their texts
//   shown(at, ref, file)  a file at a git revision, from the repository at
//                     at (git show <ref>:<file>); thrown, said, when not there
//   commitOf(at, ref)  a revision's commit, as fetched: { commit, date },
//                     its short hash and its date; thrown, said, when not there
//   wipTasks(text)    wip/README.md's tasks, its top-level lines' labels
//                     (the lines pulled in beneath them aside): [label, ...]
//   backlogFirst(text)  backlog/README.md's first line: { label, text }, or
//                     null
//   pagesOf(at, files)  a CPI checkout's pages read, backlog/README.md and
//                     wip/README.md by default: { backlog, wip }, the ones
//                     asked; thrown, said, when one is not there
import { readFileSync, existsSync } from 'bare-fs'
import { join } from 'bare-path'
import { spawnSync } from 'bare-subprocess'
import { parseList, parseLog, walk, parseEntries, walkOver } from './steps.js'
import { BACKLOG, WIP } from './wip.js'

export const LIST = 'steps.md'
export const LOG = 'steps.jsonl'
export const PLAN = 'plan.md'
export const TOOL_LOG = 'log.jsonl'

export function whereOf (at) {
  if (existsSync(join(at, LIST))) return 'layer'
  if (existsSync(join(at, 'wip', 'README.md'))) return 'main'
  throw new Error(`${at}: neither a task's layer (no ${LIST}) nor CPI's main (no wip/README.md)`)
}

export function readFrom (text, log, name = LOG) {
  const list = parseList(text)
  const events = parseLog(log, name)
  return { text, list, events, w: walk(list, events) }
}

export const readLayer = at => readFrom(readFileSync(join(at, LIST), 'utf8'), existsSync(join(at, LOG)) ? readFileSync(join(at, LOG), 'utf8') : '', join(at, LOG))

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

const TOP = /^- `([^`]+)`:\s*(.*)$/
export const wipTasks = text => text.split('\n').map(l => TOP.exec(l)).filter(Boolean).map(m => m[1])

export function backlogFirst (text) {
  const m = text.split('\n').map(l => TOP.exec(l)).find(Boolean)
  return m ? { label: m[1], text: m[2] } : null
}

export function pagesOf (at, files = [BACKLOG, WIP]) {
  const out = {}
  for (const f of files) {
    if (!existsSync(join(at, f))) throw new Error(`${at}: not a CPI checkout, no ${f}`)
    out[f === BACKLOG ? 'backlog' : 'wip'] = readFileSync(join(at, f), 'utf8')
  }
  return out
}
