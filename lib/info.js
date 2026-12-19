// Info and code (base-docs-hdlc, "Validation", "Code and info"): of a
// repository's change in the layer, what is code. The change: the layer's
// copy against its repository at its base (workspace/bases.json), the
// commit it was copied from. Info: a page written by hand (*.md), a
// LICENSE, and package.json's description, status, pending, signoff. Code:
// everything else, code and its set-up, and what a build generates
// (modules/, test-reports/). The additional repositories whose code may
// change (base-docs-hdlc, "Validation", "The flow": no build, no release of
// their own), never reported: CPI, its repository from its origin
// (lib/cpi.js); and the own third-party repositories, every GitHub entry
// of CPI's one list (scripts/third-party.json, lib/third-party.js's
// thirdPartyList, its entries as githubOf parses them); and the builder
// package, base-package-builder in an organisation of the packages
// (lib/orgs.js), any of its code (codeAllowed). CPI's path given,
// lib/cpi.js's cpiOf() by default; the layer the current folder.
//   ownThirdParty(list) -> the own third-party repositories, <org>/<name>,
//     sorted; list the list's file, CPI's by default
//   carriesCode(repo, cpi, list) -> whether the repository's code may
//     change, every path of it: CPI (the list not read), or an own
//     third-party one
//   codeAllowed(repo, path, cpi, list) -> whether a path's code may change:
//     the repository's code may (carriesCode), or the builder package's,
//     any path of it
//   codeOf(path, before, after) -> whether the change is code
//   baseRepo(repo, commit, cpi) -> a git repository holding the commit:
//     cloud, sources/code/<repo> (CPI, its own checkout); local, its own
//     copy (lib/repos.js, cloned when not there); the commit fetched there
//     when it is missing (objects only: its checkout as it is), git's empty
//     tree, a new repository's base (lib/repos.js's EMPTY_TREE), never:
//     every repository holds it; throws when there is none
//   changesAgainst(repoAt, base, sub, at = null) -> [{ path, before,
//     after }]: the layer's folder sub, its working tree (untracked files
//     included, what the layer ignores left out) or at the layer's commit
//     at, against the repository repoAt at its base; modules/node_modules/
//     left out (not in an additional repository's copy); path relative to
//     the folder; before and after null where the file is not, package.json's
//     its text, another's '' (its path decides)
//   codeAgainst(repoAt, base, sub, at = null) -> the paths that are code
//   additionalCode(repos, bases, { at, repoOf, cpi, list }) -> [{ repo,
//     code }], the additional repositories' (workspace/also/<repo>) with
//     code not allowed (codeAllowed), each against its base; those whose
//     code may change
//     (carriesCode) left out first, their base never read; repoOf
//     baseRepo unless given, list CPI's; a repository with no base throws
// Paths and contents compared by their blob ids, a symlink's its link
// text, as git stores it; a file's mode not.
import { existsSync, lstatSync } from 'bare-fs'
import { spawnSync } from 'bare-subprocess'
import { read } from './run.js'
import { cpiOf, sourcesOf, originOf, readJson } from './cpi.js'
import { isLocal, root, copyOf } from './repos.js'
import { githubOf, thirdPartyList } from './third-party.js'
import { orgsWith } from './orgs.js'

export function ownThirdParty (list = thirdPartyList(cpiOf())) {
  return [...new Set(Object.values(readJson(list).dependencies || {}).map(s => githubOf(s)?.repo).filter(Boolean))].sort()
}
export const carriesCode = (repo, cpi = cpiOf(), list = thirdPartyList(cpi)) => repo === originOf(cpi) || ownThirdParty(list).includes(repo)
const BUILDER = 'base-package-builder'
export const codeAllowed = (repo, path, cpi = cpiOf(), list = thirdPartyList(cpi)) => orgsWith(cpi, 'packages').some(o => repo === `${o}/${BUILDER}`) || carriesCode(repo, cpi, list)
const INFO_KEYS = ['description', 'status', 'pending', 'signoff']
const SKIP = p => p.startsWith('modules/node_modules/')

export function codeOf (path, before, after) {
  if (path.startsWith('modules/') || path.startsWith('test-reports/')) return true
  if (path.endsWith('.md') || path.split('/').pop() === 'LICENSE') return false
  if (path !== 'package.json' || before === null || after === null) return true
  // catch: a package.json that does not parse, its change code
  const plain = t => { try { const j = JSON.parse(t); for (const k of INFO_KEYS) delete j[k]; return JSON.stringify(j) } catch { return null } }
  const a = plain(before)
  return a === null || a !== plain(after)
}

// A command's output, read whole (lib/run.js); a failure thrown.
const out = (cmd, args) => {
  const r = read(cmd, args)
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')}: ${String(r.stderr ?? '').trim()}`)
  return String(r.stdout)
}
// A base held: its tree, a commit's or the empty tree itself.
const has = (at, commit) => spawnSync('git', ['-C', at, 'cat-file', '-e', `${commit}^{tree}`]).status === 0

export function baseRepo (repo, commit, cpi = cpiOf()) {
  const local = isLocal(cpi)
  const at = local ? `${root(cpi)}/${repo}` : repo === originOf(cpi) ? cpi : `${sourcesOf(cpi)}/code/${repo}`
  if (!existsSync(at)) {
    if (!local) throw new Error(`${repo}: not in sources/code/ (sources.json, sources.sh)`)
    copyOf(repo, cpi)
  }
  if (!has(at, commit)) {
    const shallow = out('git', ['-C', at, 'rev-parse', '--is-shallow-repository']).trim() === 'true'
    out('git', ['-C', at, 'fetch', '-q', '--no-tags', ...(shallow ? ['--depth', '1'] : []), 'origin', commit])
    if (!has(at, commit)) throw new Error(`${repo}: its base ${commit} not in ${at}`)
  }
  return at
}

// A tree's files, path -> blob id: `git ls-tree -r -z`'s lines.
const treeOf = text => new Map(text.split('\0').filter(Boolean).map(l => { const [meta, path] = l.split('\t'); return [path, meta.split(' ')[2]] }))

// The layer's folder: at a commit, its tree; else its working tree, each
// file's blob id computed (git hash-object, a few hundred at a time; a
// symlink's from its link text, not what it points to).
// catch: a path listed but gone, not there
const lstat = p => { try { return lstatSync(p) } catch { return null } }
function layerFiles (sub, at) {
  if (at) return treeOf(out('git', ['ls-tree', '-r', '-z', `${at}:${sub}`]))
  const paths = [...new Set(out('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', sub]).split('\0').filter(Boolean))]
    .map(p => [p, lstat(p)]).filter(([, st]) => st)
  const files = new Map()
  for (const [p] of paths.filter(([, st]) => st.isSymbolicLink())) {
    files.set(p.slice(sub.length + 1), out('sh', ['-c', 'readlink -n -- "$1" | git hash-object --stdin', 'sh', p]).trim())
  }
  const plain = paths.filter(([, st]) => !st.isSymbolicLink()).map(([p]) => p)
  for (let k = 0; k < plain.length; k += 200) {
    const part = plain.slice(k, k + 200)
    const ids = out('git', ['hash-object', '--', ...part]).trim().split('\n')
    part.forEach((p, i) => files.set(p.slice(sub.length + 1), ids[i]))
  }
  return files
}

export function changesAgainst (repoAt, base, sub, at = null) {
  const was = treeOf(out('git', ['-C', repoAt, 'ls-tree', '-r', '-z', base]))
  const now = layerFiles(sub, at)
  const text = (side, p) => side === 'base' ? out('git', ['-C', repoAt, 'show', `${base}:${p}`])
    : at ? out('git', ['show', `${at}:${sub}/${p}`]) : out('cat', [`${sub}/${p}`])
  return [...new Set([...was.keys(), ...now.keys()])].sort().filter(p => !SKIP(p) && was.get(p) !== now.get(p))
    .map(path => ({
      path,
      before: !was.has(path) ? null : path === 'package.json' ? text('base', path) : '',
      after: !now.has(path) ? null : path === 'package.json' ? text('layer', path) : ''
    }))
}

export const codeAgainst = (repoAt, base, sub, at = null) => changesAgainst(repoAt, base, sub, at).filter(c => codeOf(c.path, c.before, c.after)).map(c => c.path)

export function additionalCode (repos, bases, { at = null, repoOf, cpi = cpiOf(), list = thirdPartyList(cpi) } = {}) {
  const repoAt = repoOf || ((r, base) => baseRepo(r, base, cpi))
  return repos.filter(r => !carriesCode(r, cpi, list)).map(r => {
    if (!bases[r]) throw new Error(`${r}: no base in workspace/bases.json`)
    return { repo: r, code: codeAgainst(repoAt(r, bases[r]), bases[r], `workspace/also/${r}`, at).filter(p => !codeAllowed(r, p, cpi, list)) }
  }).filter(x => x.code.length)
}
