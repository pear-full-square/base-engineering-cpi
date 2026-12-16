// What the tests share (not a test file): the template's list, CPI's
// model-task/steps.md in the list's format, its lines by label, and a
// task's copy of it, the plan's items in 9's place; a stand-in layer, a
// folder made for a test with a list (steps.md) and a log (steps.jsonl); a
// stand-in exec, a handler's execution context, its log and step only, its
// entries kept; entries of the log's shape, a minute apart; git run in a
// folder; a stand-in CPI, a git checkout whose origin is a bare repository
// of a scratch folder, its orgs.json organisations of their own (none of
// the real names), and a git repository with its bare origin.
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

// A commit line, the template's, on a side.
export const commit = (side = 'cloud') => `- [A ${side}] commit: the layer committed and pushed (\`commit.js\`)`

// The template's list (CPI's model-task/steps.md, its whats shortened): its
// steps by label, numbered, its commit lines among them; plan-review, each
// item and closing-review ending on the reviewer's sign-off; plan-review
// and closing-review carrying their routes; cloud to 11, local 12 to 15,
// digest on cloud, close on local.
export const TEMPLATE = [
  '- 2. [A cloud] open: `task/<label>`, the model copied in (`open.js`)',
  '- 4. [C cloud] plan: the legwork first, then `plan.md`, made together; the step list set (the researcher, then the task leader with the collaborator)',
  commit(),
  '- 5. [C cloud] plan-review: the plan and the step list, in cycles, until settled; route: plan, commit, plan-review (the reviewer, then the task leader with the collaborator)',
  commit(),
  '- 6. [A cloud] setup: the task\'s packages into `workspace/` (`setup.js`)',
  '- 7. [A cloud] update: each package\'s moved-on modules, as is (`update.js`)',
  '- 8. [A cloud] baseline: the pre-release of each package as set up (`test.js`)',
  '- 9. [C cloud] implementation: the plan\'s items, each a step of its own, 9.<n>, its own label its route (the implementer, then the reviewer)',
  commit(),
  '- 10. [A cloud] package-test: the pre-release of each package (`test.js`)',
  '- 11. [C cloud] closing-review: what is still open, the change as a whole; route: commit, item n, package-test, closing-review (the reviewer, then the task leader with the collaborator)',
  commit(),
  '- 12. [A local] push: each package, `--dry-run` first (`push.js`)',
  '- 13. [A local] integrate: each package, `--dry-run` first (`integrate.js`)',
  '- 14. [A local] release: each package, `--dry-run` first (`publish.js`)',
  '- 15. [A local] ripple: the packages carrying a changed module noted (the task leader)',
  commit('local'),
  '- 16. [C cloud] digest: from the transcript and the logs, before close (the task leader and a fresh digester, `digester.md`)',
  commit(),
  '- [A local] close: the layer branch deleted, `task/<label>` (`close.js`)'
]

// A task's copy: the plan's items in 9's place, each its line, a commit
// line between them; positions 9 (module), 10 (commit), 11 (package).
export const ITEMS = [
  '- 9.1. [C cloud] module: plan.md\'s item 1; route: module (the implementer, then the reviewer)',
  '- 9.2. [C cloud] package: plan.md\'s item 2; route: package (the implementer, then the reviewer)'
]
export const COPY = TEMPLATE.flatMap(l => l.includes('] implementation: ') ? [ITEMS[0], commit(), ITEMS[1]] : [l])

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

// Entries of the log's shape, a minute apart: ev(event, step) names a line
// by its label (with its pointer), point(signedOff) a commit line's done.
let clock = Date.parse('2026-12-10T10:00:00.000Z')
const time = () => new Date(clock += 60000).toISOString()
export const ev = (event, step, by = 'task-leader', note = `${step} ${event}`) => ({ time: time(), event, step, by, note })
// A commit line's done, at its position, saying whether the lines it closes
// ended on their sign-off.
export const point = (signedOff, note = 'committed') => ({ ...ev('done', 'commit', 'task-leader', note), signedOff })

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

// The stand-in organisations, by role: none of the real names, so nothing
// read from them is written in the code.
export const ORGS_LIST = { 'pkg-org': { role: 'packages' }, 'mod-org': { role: 'modules' }, 'tp-org': { role: 'third-party' } }

// A git repository at dir, on main, its files committed, its origin a bare
// repository at <origins>/<repo>.git (pushed); -> its commit.
export function repository (dir, origins, repo, files = {}) {
  const origin = join(origins, `${repo}.git`)
  mkdirSync(dirname(origin), { recursive: true })
  git(dirname(origin), 'init', '-q', '--bare', '-b', 'main', origin)
  mkdirSync(dir, { recursive: true })
  git(dir, 'init', '-q', '-b', 'main')
  for (const [f, v] of Object.entries(files)) put(dir, f, v)
  git(dir, 'add', '-A')
  git(dir, 'commit', '-q', '--allow-empty', '-m', 'base')
  git(dir, 'remote', 'add', 'origin', origin)
  git(dir, 'push', '-q', 'origin', 'main')
  return git(dir, 'rev-parse', 'HEAD')
}

// A stand-in CPI at dir, its repository repo (its origin's path ending in
// <repo>.git): orgs.json the organisations given, more files ({ path: text
// }); -> dir.
export function cpiCheckout (dir, origins, { repo = 'test-org/cpi-z', orgs = ORGS_LIST, files = {} } = {}) {
  repository(dir, origins, repo, { 'orgs.json': JSON.stringify(orgs, null, 2) + '\n', 'backlog/README.md': '# Backlog\n', 'wip/README.md': '# WIP\n', ...files })
  return dir
}
