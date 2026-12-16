// A task layer's records, from its root (the current folder):
// workspace/bases.json (each repository's commit its copy was taken from:
// the packages, their modules, the additional repositories), the packages
// (workspace/<org>/<name>), the additional repositories
// (workspace/also/<org>/<name>); the step list and log, steps.md and
// steps.jsonl, lib/layer.js's LIST and LOG. CPI's scripts' lib/layer.js,
// the name taken here by lib/layer.js.
//   bases(), setBase(name, commit)
//   ALSO: the additional repositories' folder, workspace/also
//   packages(cpi) -> ['<org>/<name>', ...], the task's packages: workspace/'s
//     folders but those holding none (the additional repositories, the
//     root's modules, a folder each modules organisation of CPI's orgs.json,
//     lib/orgs.js, CPI's path given, lib/cpi.js's cpiOf() by default; the
//     links, the build, the tombstones)
//   isSetUp(name, cpi) -> whether name, <org>/<name>, is a package of the
//     task set up: its folder workspace/<org>/<name> there, not one holding
//     no package (packages's), its base recorded in workspace/bases.json;
//     with or without its package.json (a new package's repository, empty
//     but its LICENSE)
//   carried(pkg, at) -> ['<org>/<name>', ...], the modules a package carries
//     (workspace/<pkg>/modules/<org>/<name>; none without modules/)
//   additional(at) -> ['<org>/<name>', ...] (workspace/also/<org>/<name>)
//     each from the working tree, or with at, a commit, from its tree
//     (git ls-tree -d; push, the signed-off commit), one result: folders
//     only (a linked folder none, git listing no link as a folder), names
//     without a ., sorted; none where the path is not there
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync, lstatSync } from 'bare-fs'
import { spawnSync } from 'bare-subprocess'
import { git } from './run.js'
import { cpiOf } from './cpi.js'
import { orgsWith } from './orgs.js'

const BASES = 'workspace/bases.json'
export const ALSO = 'workspace/also'

export const bases = () => existsSync(BASES) ? JSON.parse(readFileSync(BASES, 'utf8')) : {}
export function setBase (name, commit) {
  const b = bases()
  b[name] = commit
  writeFileSync(BASES, JSON.stringify(Object.fromEntries(Object.entries(b).sort()), null, 2) + '\n')
}

// workspace/'s folders that hold no package: the additional repositories,
// the root's modules (each modules organisation's folder) and links, the
// build, the tombstones.
const outOf = cpi => ['also', ...orgsWith(cpi, 'modules'), 'build', 'tombstones', 'node_modules']
export function packages (cpi = cpiOf()) {
  if (!existsSync('workspace')) return []
  const out = outOf(cpi)
  return readdirSync('workspace').filter(o => !out.includes(o) && !o.includes('.') && statSync(`workspace/${o}`).isDirectory())
    .flatMap(o => readdirSync(`workspace/${o}`).map(n => `${o}/${n}`)).filter(p => existsSync(`workspace/${p}/package.json`)).sort()
}

export function isSetUp (name, cpi = cpiOf()) {
  const [org] = name.split('/')
  return !outOf(cpi).includes(org) && existsSync(`workspace/${name}`) && lstatSync(`workspace/${name}`).isDirectory() && Boolean(bases()[name])
}

// A folder's subfolders, not links, names without a ., none without it:
// in the working tree, or at a commit (at).
const folders = (path, at) => (!at
  ? existsSync(path) ? readdirSync(path).filter(n => lstatSync(`${path}/${n}`).isDirectory()) : []
  : spawnSync('git', ['cat-file', '-e', `${at}:${path}`]).status === 0
    ? git('ls-tree', '-d', '--name-only', `${at}:${path}`).split('\n').filter(Boolean)
    : []).filter(n => !n.includes('.'))
// <org>/<name> under a folder, from the organisations given; sorted.
const listed = (path, orgs, at) => orgs.flatMap(o => folders(`${path}/${o}`, at).map(n => `${o}/${n}`)).sort()

export const carried = (pkg, at) => {
  const path = `workspace/${pkg}/modules`
  return listed(path, folders(path, at).filter(o => o !== 'node_modules'), at)
}

export const additional = at => listed(ALSO, folders(ALSO, at), at)
