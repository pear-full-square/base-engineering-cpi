// The packages of a root (sources/code/, a task's workspace), read from its
// folders, CPI's own: nothing listed in code.
//   orgsOf(root) -> [org...], sorted: the root's folders holding packages,
//     those with an entry whose package.json carries a package's fields,
//     docs, template or signoff (haiccing/base-docs-package, "package.json");
//     a fact of the folders a root holds, never the organisations (those
//     lib/orgs.js's, orgsWith)
//   listOf(root, pkg) -> [package...]: a package's list, its
//     mrepo/packages/.layer.json's packages; none without one
//   isPackage(package.json) -> whether it carries a package's fields
//   listedPackages(code, listed) -> [<org>/<package>...], sorted: the
//     repositories listed (sources.json's code) whose clone in code/ has a
//     package.json carrying a package's fields; the list haicc's download
//     takes (sources.js) and publish.js --split
//   isActive(dir) -> whether: its package.json's status `active`
//   packagesHere(root, keep) -> [<org>/<package>...]: the active packages of
//     the root's organisations, each folder's sorted (keep: (org, package,
//     package.json) -> whether); every other package at its last release,
//     not considered
//   platformsOf(sources) -> [<os>-<arch>...]: the platforms, a sources
//     folder's haicc pins' (haicc/pins, BARE_PLATFORMS='<os>-<arch> ...'),
//     in their order
import { readdirSync, existsSync, statSync, readFileSync } from 'bare-fs'
import { readJson } from './cpi.js'

export const isPackage = pj => 'docs' in pj || 'template' in pj || 'signoff' in pj

export const orgsOf = root => readdirSync(root).sort()
  .filter(o => o !== 'node_modules' && statSync(`${root}/${o}`).isDirectory())
  .filter(o => readdirSync(`${root}/${o}`).some(p => existsSync(`${root}/${o}/${p}/package.json`) && isPackage(readJson(`${root}/${o}/${p}/package.json`))))

export function listOf (root, pkg) {
  const f = `${root}/${pkg}/mrepo/packages/.layer.json`
  return existsSync(f) ? readJson(f).packages ?? [] : []
}

export const listedPackages = (code, listed) => listed.filter(r => existsSync(`${code}/${r}/package.json`) && isPackage(readJson(`${code}/${r}/package.json`))).sort()

export const isActive = dir => existsSync(`${dir}/package.json`) && readJson(`${dir}/package.json`).status === 'active'

export const packagesHere = (root, keep = () => true) => orgsOf(root).flatMap(org => readdirSync(`${root}/${org}`).sort()
  .filter(p => isActive(`${root}/${org}/${p}`) && keep(org, p, readJson(`${root}/${org}/${p}/package.json`)))
  .map(p => `${org}/${p}`))

export const platformsOf = sources => /^BARE_PLATFORMS='([^']*)'$/m.exec(readFileSync(`${sources}/haicc/pins`, 'utf8'))[1].split(' ')
