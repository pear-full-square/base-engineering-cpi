// Local's own copies of the repositories, outside CPI: one folder tree,
// <root>/<org>/<name>, CPI one of them (<root>/<CPI's repository>, its name
// from its origin: lib/cpi.js); what local writes to a repository is
// written there: synced with GitHub, the change applied, committed,
// pushed. Not sources/ (read-only). CPI's path given, lib/cpi.js's cpiOf()
// by default.
//   isLocal(cpi) -> whether CPI is at <root>/<its repository>, local's
//     tree, and a git checkout (a cloud session's checkout is not at such
//     a place)
//   root(cpi): the tree's root, from CPI's place; thrown, said, where CPI
//     is not in local's tree: local only
//   EMPTY_TREE: git's empty tree; a repository with no commit (a new one,
//     before its first) taken as at it: its main, and its base
//     (CPI's docs/execution/layers.md, "Bases")
//   mainOf(at, ref = 'HEAD') -> the ref's commit; the empty tree where it
//     has none (main unborn: an empty clone)
//   copyOf(repo, cpi) -> its copy, cloned if not there; clean, on main,
//     synced with origin/main (fetched, pruned, fast-forwarded); a
//     repository with no commit, its copy an empty clone; a copy with local
//     changes or commits not on GitHub thrown, named (never reset): a copy
//     of a repository whose name a new, empty one took (its origin/main
//     pruned) among them, to be moved aside first
//   pushCopy(at): pushed to main; a refused push apart (pushRefused):
//     origin/main fetched and merged, the push made again, never forced;
//     refused again, thrown
//   resetCopy(at): back to origin/main (after a dry run); with no commit on
//     GitHub, empty again, main unborn
// A run that stops (the process's exit not 0) leaves each copy it was
// handed back so.
import process from 'bare-process'
import { existsSync, realpathSync } from 'bare-fs'
import { spawnSync } from 'bare-subprocess'
import { run, read } from './run.js'
import { cpiOf, originOf } from './cpi.js'

export function isLocal (cpi = cpiOf()) {
  const r = realpathSync(`${cpi}/../..`)
  const at = `${r}/${originOf(cpi)}`
  return existsSync(`${cpi}/.git`) && existsSync(at) && realpathSync(at) === realpathSync(cpi)
}

export function root (cpi = cpiOf()) {
  if (!isLocal(cpi)) throw new Error(`${cpi}: not at <root>/${originOf(cpi)}, local's tree of copies; local only`)
  return realpathSync(`${cpi}/../..`)
}

const g = (at, ...args) => run('git', ['-C', at, ...args])

export const EMPTY_TREE = '4b825dc642cb6eb9a060e54bf8d69288fbee4904'
export function mainOf (at, ref = 'HEAD') {
  const r = read('git', ['-C', at, 'rev-parse', '--verify', '-q', `${ref}^{commit}`])
  return r.status === 0 ? String(r.stdout).trim() : EMPTY_TREE
}

// A copy back to origin/main, its tracked files and main; with no
// origin/main (no commit on GitHub), to the empty tree, main unborn.
const back = (at, git) => mainOf(at, 'refs/remotes/origin/main') !== EMPTY_TREE
  ? git('reset', '-q', '--hard', 'origin/main')
  : (git('read-tree', '-u', '--reset', EMPTY_TREE), git('update-ref', '-d', 'refs/heads/main'))

// The copies handed out: a run that stops (any exit but 0) leaves none of
// its writes in them, each back (copyOf took them clean and synced, so
// what is there is the run's own).
const handed = new Set()
process.on('exit', code => {
  if (code === 0) return
  for (const at of handed) back(at, (...args) => spawnSync('git', ['-C', at, ...args]))
})

export function copyOf (repo, cpi = cpiOf()) {
  const at = `${root(cpi)}/${repo}`
  if (!existsSync(at)) {
    run('mkdir', ['-p', at.slice(0, at.lastIndexOf('/'))])
    run('git', ['clone', '-q', `https://github.com/${repo}`, at])
  }
  const stop = why => { throw new Error(`${repo} (${at}): ${why}`) }
  if (g(at, 'status', '--porcelain')) stop('local changes; not touched')
  if (g(at, 'symbolic-ref', '--short', 'HEAD') !== 'main') stop('not on main; not touched')
  // origin fetched, pruned: no origin/main on a repository with no commit,
  // a stale one (the name taken by a new repository) dropped.
  g(at, 'fetch', '-q', '--prune', 'origin')
  const origin = mainOf(at, 'refs/remotes/origin/main')
  if (mainOf(at) !== EMPTY_TREE && (origin === EMPTY_TREE || g(at, 'rev-list', '--count', `${origin}..HEAD`) !== '0')) stop('commits not on GitHub; not touched')
  if (origin !== EMPTY_TREE) g(at, 'merge', '-q', '--ff-only', origin)
  handed.add(at)
  return at
}

// A copy's main pushed, never forced: whether it went.
const pushed = at => spawnSync('git', ['-C', at, 'push', '-q', 'origin', 'HEAD:main'], { stdio: ['ignore', 'ignore', 'pipe'] }).status === 0

export function pushCopy (at) {
  if (!pushed(at)) pushRefused(at)
}

// A refused push, its exception path: origin/main fetched and merged, the
// push made again, never forced; refused again, thrown.
function pushRefused (at) {
  g(at, 'fetch', '-q', 'origin', 'main')
  g(at, 'merge', '-q', '--no-edit', 'origin/main')
  if (!pushed(at)) throw new Error(`${at}: the push refused, after a merge too`)
}

export const resetCopy = at => back(at, (...args) => g(at, ...args))
