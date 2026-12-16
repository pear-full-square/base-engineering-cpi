// CPI found from the working directory, not from the code's place: the
// checkout a handler runs in, or, in a task layer's worktree, the checkout
// of its git common directory; its sources/ beside it; its own
// repository's name from its origin remote (not from orgs.json); a JSON
// file read, a sources folder's manifest entries.
//   cpiOf(at = cwd)   CPI's checkout, the real path: the folder holding
//                     the git common directory of at (its .git); thrown,
//                     said, when at is in no git checkout
//   sourcesOf(cpi)    its sources/: <cpi>/sources
//   originOf(cpi)     its repository, <org>/<name>: its origin remote's
//                     URL's last two parts (.git aside); thrown, said, when
//                     it has no origin or the URL ends otherwise
//   SOURCES_JSON      the sources list, the repositories sources/code/ is
//                     cloned from, relative to CPI's root: under scripts/
//                     until cpi-switch-over
//   readJson(file)    a JSON file, parsed
//   entriesOf(folder, org)  a sources folder's organisation: its
//                     manifest's entries ({} when none)
import process from 'bare-process'
import { readFileSync, existsSync, realpathSync } from 'bare-fs'
import { read } from './run.js'

export function cpiOf (at = process.cwd()) {
  const r = read('git', ['-C', at, 'rev-parse', '--path-format=absolute', '--git-common-dir'])
  const common = String(r.stdout).trim()
  if (r.status !== 0 || !common.endsWith('/.git')) throw new Error(`${at}: not in CPI's checkout nor a task layer's worktree (${String(r.stderr ?? '').trim() || common})`)
  return realpathSync(common.slice(0, -'/.git'.length))
}

export const sourcesOf = cpi => `${cpi}/sources`

const PART = /^[A-Za-z0-9._-]+$/
export function originOf (cpi) {
  const r = read('git', ['-C', cpi, 'remote', 'get-url', 'origin'])
  const url = String(r.stdout).trim()
  if (r.status !== 0) throw new Error(`${cpi}: no origin remote (${String(r.stderr ?? '').trim()})`)
  const parts = url.replace(/\.git\/?$/, '').replace(/\/$/, '').split(/[/:]/)
  const repo = parts.slice(-2)
  if (repo.length !== 2 || !repo.every(p => PART.test(p))) throw new Error(`${cpi}: origin ${url}, not ending in <org>/<name>`)
  return repo.join('/')
}

export const SOURCES_JSON = 'scripts/sources.json'

export const readJson = f => JSON.parse(readFileSync(f, 'utf8'))

export const entriesOf = (folder, org) => existsSync(`${folder}/${org}/manifest.json`) ? readJson(`${folder}/${org}/manifest.json`).packages : {}
