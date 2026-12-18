// Commands run, their output read whole. bare-subprocess's spawnSync reads
// a pipe into a buffer of maxBuffer bytes and, past it, cuts and splices
// the output and still returns the child's status (0): a length check never
// sees it. So stdout is never read from a pipe here: written to a file, in
// a folder of its own (mkdtempSync, removed after), and read back whole.
//   read(cmd, args, { env, stderr }) -> { status, stdout, stderr }: stdout a
//     Buffer, whole; stderr 'pipe' (default: a Buffer, a pipe's, maxBuffer
//     its room), 'inherit' or 'ignore' (null); env the command's, else the
//     process's; never throws for the command (one that cannot start:
//     status null)
//   run(cmd, args, { env, stderr }) -> stdout as a string, trimmed: read's;
//     a non-zero status thrown, its command and its stderr said: the work
//     cannot be done
//   git(...args) -> run('git', args)
//   inLayer(at = cwd): thrown unless at is a task layer's root (its branch
//     task/<label>, its steps.md)
// An action's own commit, a library call: the files it wrote, only them,
// committed with the message given, then pushed to origin's branch; run
// again with its change committed and not pushed, the push alone:
//   commitFiles(at, files, message) -> the commit made, its short hash
//   unpushed(at, branch) -> HEAD's commits not on origin/<branch> as last
//     fetched, their count
//   pushTo(at, branch): HEAD pushed to origin's branch; a refused push apart
//     (pushStopped): thrown, said, nothing forced, nothing merged
//   pushAgain(at, branch) -> HEAD's commits not on origin/<branch>, pushed
//     (pushTo), their count; none, nothing run
//   commitLeft(at, files, message) -> the files given that differ from
//     HEAD (a commit failed after they were written) committed with the
//     message (commitFiles): the commit made, or null, none differing
// A task layer's commit, a library call (cpi/task/commit): what is new
// there, every change, committed:
//   commitAll(at, message) -> every change in the working tree, its new
//     and deleted files among them (what the checkout ignores left out),
//     committed with the message: the commit made, its short hash; null,
//     nothing new, nothing committed
import process from 'bare-process'
import { spawnSync } from 'bare-subprocess'
import { mkdtempSync, openSync, closeSync, readFileSync, rmSync, existsSync } from 'bare-fs'

export function read (cmd, args, { env, stderr = 'pipe' } = {}) {
  const dir = mkdtempSync(`${process.env.TMPDIR || '/tmp'}/cpi-run-`)
  try {
    const file = `${dir}/stdout`
    const fd = openSync(file, 'w')
    let r
    try {
      r = spawnSync(cmd, args, { stdio: ['ignore', fd, stderr], ...(env ? { env } : {}) })
    } finally { closeSync(fd) }
    return { status: r.status, stdout: readFileSync(file), stderr: stderr === 'pipe' && r.stderr ? r.stderr : null }
  } finally { rmSync(dir, { recursive: true }) }
}

export function run (cmd, args, opts = {}) {
  const r = read(cmd, args, opts)
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')}: ${String(r.stderr ?? '').trim()}`)
  return String(r.stdout).trim()
}

export const git = (...args) => run('git', args)

export function inLayer (at = process.cwd()) {
  const branch = String(read('git', ['-C', at, 'symbolic-ref', '--short', 'HEAD']).stdout).trim()
  if (!branch.startsWith('task/') || !existsSync(`${at}/steps.md`)) throw new Error(`${at}: not a task layer's root`)
}

export function commitFiles (at, files, message) {
  run('git', ['-C', at, 'add', '--', ...files])
  run('git', ['-C', at, 'commit', '-q', '-m', message, '--', ...files])
  return run('git', ['-C', at, 'rev-parse', '--short', 'HEAD'])
}

export const unpushed = (at, branch) => Number(run('git', ['-C', at, 'rev-list', '--count', `refs/remotes/origin/${branch}..HEAD`]))

export function pushTo (at, branch) {
  const r = read('git', ['-C', at, 'push', '-q', 'origin', `HEAD:${branch}`])
  if (r.status !== 0) pushStopped(at, branch, r)
}

// A refused push, its exception path: stopped, the commits kept, not
// pushed; nothing forced, nothing merged (origin's branch moved on or
// refusing: brought together by hand, then the push alone, run again).
function pushStopped (at, branch, r) {
  const n = unpushed(at, branch)
  throw new Error(`${at}: the push to origin's ${branch} refused, stopped, nothing forced: ${n} ${n === 1 ? 'commit' : 'commits'} not pushed, the push alone when run again (${String(r.stderr ?? '').trim()})`)
}

export function pushAgain (at, branch) {
  const n = unpushed(at, branch)
  if (n) pushTo(at, branch)
  return n
}

export function commitLeft (at, files, message) {
  if (!run('git', ['-C', at, 'status', '--porcelain', '--', ...files])) return null
  return commitFiles(at, files, message)
}

export function commitAll (at, message) {
  run('git', ['-C', at, 'add', '-A'])
  if (!run('git', ['-C', at, 'status', '--porcelain'])) return null
  run('git', ['-C', at, 'commit', '-q', '-m', message])
  return run('git', ['-C', at, 'rev-parse', '--short', 'HEAD'])
}
