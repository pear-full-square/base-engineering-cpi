// lib/run.js: a command's stdout read whole, through a file, never a pipe
// (bare-subprocess cuts a pipe's output past maxBuffer, 1 MiB, its tail
// spliced, status 0): an output of 3 MiB, a known pattern, read byte for
// byte; a command's env given; stderr piped, inherited or ignored; a
// failing command's status and stderr returned by read; run's output
// trimmed, a failure thrown, its command and stderr said; read's folder
// removed each time; inLayer on a stand-in layer; an action's own commit,
// the files given alone, pushed, again what a failed commit left and the
// push alone, a refused push
// stopped, nothing forced, on a stand-in repository with a bare origin; a
// layer's commit, every change committed, nothing new nothing. In a
// scratch folder, removed after.
import test, { hook } from 'brittle'
import process from 'bare-process'
import { writeFileSync, rmSync, readdirSync } from 'bare-fs'
import { join } from 'bare-path'
import { read, run, inLayer, commitFiles, unpushed, pushTo, pushAgain, commitLeft, commitAll } from '../../index.js'
import { put, scratch, git, repository } from '../stand-in.js'

const root = scratch('cpi-run-test-')
const env = () => Object.fromEntries(Object.keys(process.env).map(k => [k, process.env[k]]))

test('read: 3 MiB read whole, byte for byte; run whole', (t) => {
  const SIZE = 3 * 1024 * 1024
  const pattern = Buffer.alloc(SIZE + 4096)
  for (let i = 0; i < pattern.length; i++) pattern[i] = i % 251
  writeFileSync(join(root, 'pattern'), pattern)
  const big = read('head', ['-c', String(SIZE), join(root, 'pattern')])
  t.is(big.status, 0)
  t.is(big.stdout.length, SIZE)
  t.ok(Buffer.isBuffer(big.stdout) && big.stdout.equals(pattern.subarray(0, SIZE)), 'byte for byte')
  t.is(run('sh', ['-c', `head -c ${SIZE} "${root}/pattern" | wc -c`]), String(SIZE), 'run whole')
})

test('read: env given; stderr piped, ignored, inherited; a failure returned', (t) => {
  t.is(String(read('sh', ['-c', 'printf %s "$RUN_TEST"'], { env: { ...env(), RUN_TEST: 'given' } }).stdout), 'given', 'env')
  const piped = read('sh', ['-c', 'printf out; printf err >&2'])
  t.alike([String(piped.stdout), String(piped.stderr)], ['out', 'err'], 'piped')
  t.is(read('sh', ['-c', 'printf out; printf err >&2'], { stderr: 'ignore' }).stderr, null, 'ignored')
  t.is(read('sh', ['-c', 'printf out'], { stderr: 'inherit' }).stderr, null, 'inherited')
  t.is(read('true', []).stdout.length, 0, 'empty stdout')
  const failed = read('sh', ['-c', 'printf partial; printf broken >&2; exit 3'])
  t.alike([failed.status, String(failed.stdout), String(failed.stderr)], [3, 'partial', 'broken'], 'a failure: its status, stdout, stderr')
})

test('run: trimmed; a failure thrown, its command and stderr said; each folder removed', (t) => {
  const was = process.env.TMPDIR
  process.env.TMPDIR = root
  try {
    t.is(run('sh', ['-c', 'printf "  a line\\n\\n"']), 'a line')
    t.exception(() => run('sh', ['-c', 'printf broken >&2; exit 4']), /^Error: sh -c printf broken >&2; exit 4: broken$/)
    t.alike(readdirSync(root).filter(f => f.startsWith('cpi-run-')), [], 'read\'s folders removed')
  } finally {
    if (was === undefined) delete process.env.TMPDIR
    else process.env.TMPDIR = was
  }
})

test('inLayer: a task layer\'s root passes; another branch, or no steps.md, thrown', (t) => {
  const layer = join(root, 'layer')
  git(root, 'init', '-q', '-b', 'task/x', layer)
  t.exception(() => inLayer(layer), /layer: not a task layer's root/, 'no steps.md')
  put(layer, 'steps.md', '# Steps\n')
  t.execution(() => inLayer(layer), 'task/x, its steps.md')
  git(layer, 'checkout', '-q', '-b', 'main')
  t.exception(() => inLayer(layer), /not a task layer's root/, 'on main')
})

// A stand-in repository with a bare origin, commits made by the library
// as the test's user, unsigned.
function repo (name) {
  const dir = join(root, name)
  repository(dir, join(root, `${name}-origins`), 'org/repo', { 'a.md': 'a\n', 'b.md': 'b\n' })
  for (const [k, v] of [['user.name', 'test'], ['user.email', 'test@example.invalid'], ['commit.gpgsign', 'false']]) git(dir, 'config', k, v)
  return dir
}

test('commitFiles, pushTo: the files given alone committed, the message given, and pushed; unpushed none after', (t) => {
  const dir = repo('commit')
  put(dir, 'a.md', 'a, changed\n')
  put(dir, 'b.md', 'b, changed, not the action\'s\n')
  put(dir, 'new/c.md', 'c, new\n')
  const commit = commitFiles(dir, ['a.md', 'new/c.md'], 'the message given')
  t.is(commit, git(dir, 'rev-parse', '--short', 'HEAD'), 'its short hash')
  t.is(git(dir, 'log', '-1', '--format=%s'), 'the message given')
  t.alike(git(dir, 'show', '--name-only', '--format=', 'HEAD').split('\n'), ['a.md', 'new/c.md'], 'the files given alone')
  t.is(git(dir, 'status', '--porcelain'), 'M b.md', 'the other file left as it was')
  t.is(unpushed(dir, 'main'), 1)
  pushTo(dir, 'main')
  t.is(unpushed(dir, 'main'), 0, 'pushed')
  t.is(git(dir, 'rev-parse', 'origin/main'), git(dir, 'rev-parse', 'HEAD'))
  t.is(pushAgain(dir, 'main'), 0, 'again, nothing to push, nothing run')
})

test('pushTo: a refused push stopped, said, nothing forced, nothing merged; pushAgain the push alone once it goes', (t) => {
  const dir = repo('refused')
  const other = join(root, 'refused-other')
  git(root, 'clone', '-q', join(root, 'refused-origins', 'org/repo.git'), other)
  put(other, 'a.md', 'a, by another writer\n')
  git(other, 'commit', '-q', '-am', 'another writer')
  git(other, 'push', '-q', 'origin', 'HEAD:main')
  const theirs = git(other, 'rev-parse', 'HEAD')
  put(dir, 'b.md', 'b, the action\'s\n')
  const commit = commitFiles(dir, ['b.md'], 'the action\'s')
  t.exception(() => pushTo(dir, 'main'), /refused, stopped, nothing forced: 1 commit not pushed, the push alone when run again/)
  t.is(git(dir, 'rev-parse', '--short', 'HEAD'), commit, 'the commit kept, nothing merged')
  t.is(git(other, 'ls-remote', 'origin', 'main').split('\t')[0], theirs, 'origin\'s main as the other writer left it, not forced')
  t.exception(() => pushAgain(dir, 'main'), /refused, stopped/, 'again, refused again')
  git(dir, 'pull', '-q', '--rebase', 'origin', 'main')
  t.is(pushAgain(dir, 'main'), 1, 'brought together by hand, the push alone')
  t.is(git(dir, 'ls-remote', 'origin', 'main').split('\t')[0], git(dir, 'rev-parse', 'HEAD'))
})

test('commitLeft: the files given that differ from HEAD committed, the message given; none differing, null', (t) => {
  const dir = repo('left')
  t.is(commitLeft(dir, ['a.md'], 'm'), null, 'none differing, nothing run')
  put(dir, 'a.md', 'a, left by a failed commit\n')
  put(dir, 'b.md', 'b, not given\n')
  const commit = commitLeft(dir, ['a.md'], 'the message given')
  t.is(commit, git(dir, 'rev-parse', '--short', 'HEAD'))
  t.alike(git(dir, 'show', '--name-only', '--format=%s', 'HEAD').split('\n').filter(Boolean), ['the message given', 'a.md'])
  t.is(git(dir, 'status', '--porcelain'), 'M b.md')
})

test('commitAll: every change committed, new, changed and deleted files, the message given; what is ignored left out; nothing new, null', (t) => {
  const dir = repo('all')
  t.is(commitAll(dir, 'm'), null, 'nothing new, nothing committed')
  const before = git(dir, 'rev-parse', 'HEAD')
  put(dir, 'a.md', 'a, changed\n')
  rmSync(join(dir, 'b.md'))
  put(dir, 'new/c.md', 'c, new\n')
  put(dir, '.gitignore', 'ignored/\n')
  put(dir, 'ignored/d.md', 'ignored\n')
  const commit = commitAll(dir, 'Step plan: the message given')
  t.is(commit, git(dir, 'rev-parse', '--short', 'HEAD'), 'its short hash')
  t.is(git(dir, 'rev-parse', 'HEAD~1'), before, 'one commit')
  t.alike(git(dir, 'show', '--name-status', '--format=%s', 'HEAD').split('\n').filter(Boolean), ['Step plan: the message given', 'A\t.gitignore', 'M\ta.md', 'D\tb.md', 'A\tnew/c.md'])
  t.is(git(dir, 'status', '--porcelain'), '', 'nothing left but what is ignored')
  t.is(commitAll(dir, 'm'), null, 'again, nothing new')
})

hook('removed after', () => rmSync(root, { recursive: true, force: true }))
