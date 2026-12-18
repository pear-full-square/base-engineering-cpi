// lib/repos.js on local's ground: a scratch tree, <tree>/<org>/<name>, a
// stand-in CPI in it at <tree>/<its repository> (its origin a bare
// repository in a scratch folder, its name read from it), a repository's
// copy there, its origin a bare one; never GitHub (no copy cloned here:
// copyOf's clone from GitHub left out, local's runs). isLocal: CPI in the
// tree, not outside it; root, thrown outside it; copyOf: synced with its
// origin, local changes, another branch or commits not on GitHub thrown,
// named, nothing reset; an empty clone, the empty tree; pushCopy, a
// refused push apart, merged and pushed again; resetCopy back; a run
// that stops (a child Bare, its throw answered as the dispatcher answers
// one, exit 1) leaves the copy it was handed back, an empty one empty
// again, one ending (exit 0) its commit. Removed after.
import test, { hook } from 'brittle'
import process from 'bare-process'
import { rmSync, readdirSync, writeFileSync } from 'bare-fs'
import { join } from 'bare-path'
import { spawnSync } from 'bare-subprocess'
import { isLocal, root, copyOf, pushCopy, resetCopy, mainOf, EMPTY_TREE } from '../../index.js'
import { put, scratch, git, repository, cpiCheckout } from '../stand-in.js'

const dir = scratch('cpi-repos-test-')
const origins = join(dir, 'origins')
const tree = join(dir, 'tree')
const cpi = cpiCheckout(join(tree, 'test-org', 'cpi-z'), origins)
const repo = 'pkg-org/base-docs-z'
const work = join(dir, 'work')
const base = repository(work, origins, repo, { 'README.md': '# z\n' })
const copy = join(tree, repo)
git(dir, 'clone', '-q', join(origins, `${repo}.git`), copy)
const EMPTY = 'pkg-org/base-docs-empty'
git(dir, 'init', '-q', '--bare', '-b', 'main', join(origins, `${EMPTY}.git`))
const empty = join(tree, EMPTY)
git(dir, 'clone', '-q', join(origins, `${EMPTY}.git`), empty)
const moveOn = (text) => { git(work, 'pull', '-q', '--ff-only', 'origin', 'main'); put(work, 'README.md', text); git(work, 'commit', '-q', '-am', text.trim()); git(work, 'push', '-q', 'origin', 'main'); return git(work, 'rev-parse', 'HEAD') }

test('isLocal, root: CPI at <tree>/<its repository>; elsewhere not, root thrown', (t) => {
  t.is(isLocal(cpi), true, 'in the tree')
  t.is(root(cpi), tree)
  const other = cpiCheckout(join(dir, 'elsewhere'), join(dir, 'origins-elsewhere'))
  t.is(isLocal(other), false, 'not in a tree')
  t.exception(() => root(other), /elsewhere: not at <root>\/test-org\/cpi-z, local's tree of copies; local only/)
  t.exception(() => copyOf(repo, other), /local only/, 'no copy outside the tree')
})

test('copyOf: synced with origin/main; local changes, another branch, commits not on GitHub thrown, nothing reset', (t) => {
  const moved = moveOn('# z, moved on\n')
  t.is(copyOf(repo, cpi), copy)
  t.is(git(copy, 'rev-parse', 'HEAD'), moved, 'fast-forwarded')
  put(copy, 'x.md', 'x\n')
  t.exception(() => copyOf(repo, cpi), /pkg-org\/base-docs-z \(.*\): local changes; not touched/)
  rmSync(join(copy, 'x.md'))
  git(copy, 'checkout', '-q', '-b', 'other')
  t.exception(() => copyOf(repo, cpi), /not on main; not touched/)
  git(copy, 'checkout', '-q', 'main')
  git(copy, 'branch', '-q', '-D', 'other')
  put(copy, 'x.md', 'x\n')
  git(copy, 'add', '-A')
  git(copy, '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-q', '-m', 'local')
  t.exception(() => copyOf(repo, cpi), /commits not on GitHub; not touched/)
  t.is(git(copy, 'log', '-1', '--format=%s'), 'local', 'never reset')
  git(copy, 'reset', '-q', '--hard', 'origin/main')
})

test('pushCopy: the push; a refused push apart, merged and pushed again, never forced; resetCopy back', (t) => {
  const at = copyOf(repo, cpi)
  const commit = message => { git(at, '-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-q', '--allow-empty', '-m', message); return git(at, 'rev-parse', 'HEAD') }
  const one = commit('one')
  pushCopy(at)
  t.is(git(work, 'ls-remote', 'origin', 'main').split(/\s/)[0], one, 'pushed')
  moveOn('# z, elsewhere\n')
  commit('two')
  pushCopy(at)
  t.is(git(at, 'rev-list', '--count', 'origin/main..HEAD'), '0', 'merged, pushed')
  t.ok(git(at, 'log', '--format=%s', '-3').includes('two'), 'its commit there')
  t.is(git(work, 'ls-remote', 'origin', 'main').split(/\s/)[0], git(at, 'rev-parse', 'HEAD'), 'the merge pushed, origin\'s commit kept in it')
  commit('three')
  resetCopy(at)
  t.is(git(at, 'rev-parse', 'HEAD'), git(at, 'rev-parse', 'origin/main'), 'reset to origin/main')
  t.not(base, git(at, 'rev-parse', 'HEAD'))
})

test('an empty repository: its copy an empty clone, the empty tree; a run that stops, the copy back; one ending, its commit kept', (t) => {
  t.is(copyOf(EMPTY, cpi), empty)
  t.is(mainOf(empty), EMPTY_TREE, 'main unborn: the empty tree')
  const child = join(dir, 'child.mjs')
  const index = new URL('../../index.js', import.meta.url).href
  // the child: the copy taken, a commit in it, then stopped (a throw,
  // answered as the dispatcher answers one: its exit code 1) or ended
  writeFileSync(child, [
    `import { copyOf, run } from '${index}'`,
    'try {',
    '  const at = copyOf(Bare.argv[2], Bare.argv[3])',
    "  run('sh', ['-c', 'cd \"$1\" && echo a > a.md && git add -A && git -c user.name=t -c user.email=t@example.invalid commit -q -m a', 'sh', at])",
    "  if (Bare.argv[4] === 'stop') throw new Error('stopped')",
    '} catch (err) { console.error(err.message); Bare.exitCode = 1 }',
    ''
  ].join('\n'))
  const runChild = how => spawnSync(process.execPath, [child, EMPTY, cpi, how], { stdio: ['ignore', 'pipe', 'pipe'] })
  const stopped = runChild('stop')
  t.not(stopped.status, 0, 'a run stopping')
  t.alike([mainOf(empty), readdirSync(empty), git(empty, 'status', '--porcelain')], [EMPTY_TREE, ['.git'], ''], 'the copy empty again')
  const ended = runChild('end')
  t.is(ended.status, 0, 'a run ending')
  t.not(mainOf(empty), EMPTY_TREE, 'its commit kept')
  t.exception(() => copyOf(EMPTY, cpi), /commits not on GitHub; not touched/)
  t.is(git(dir, 'ls-remote', join(origins, `${EMPTY}.git`)), '', 'never pushed')
})

hook('removed after', () => rmSync(dir, { recursive: true, force: true }))
