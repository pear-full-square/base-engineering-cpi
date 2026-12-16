// A workspace package's pre-release into workspace/build/, the same in the
// cloud's package testing (baseline, package-test) and local's integration
// (integrate): build/ seeded from sources/release/ with the bundles,
// entries and addons of the packages given (base-boot-boot's added: a test
// set boots with it), then base-package-builder's package-test.js over the
// workspace package, the workspace its root and the builder the root's (the
// task's copy, below: a task's change to the builder the one run; its
// imports by name planning's root's, through the workspace's
// node_modules). A build is only ever from the layer's repositories, never
// from sources/code/ alone (baseline, package-test, integrate). It writes
// into the package what the builder generates (its module copies,
// modules/README.md, third-party.json, test-reports/), so what is pushed is
// what is released. Its line returned, parsed (ok false: a unit failed); no
// line, thrown. The modules read from sources/code/ when run: never run
// before sources/code/ is filled (sources.sh).
// The root, the workspace (workspaceRoot): every module of sources/code/'s
// root copied to workspace/<org>/ (a module the package comes to need found
// there), each the package carries the package's copy alone (the task's
// change kept; the copy is the module's repository as is); the builder
// module (builderOf), where a package of the task carries it, the task's
// copy (the first of them, its copies equal), building every package of
// the task. The modules are the modules organisations' (CPI's orgs.json,
// lib/orgs.js): another organisation's thrown. The modules a package
// carries listed by lib/workspace.js's carried, from the current folder's
// workspace/, the layer's root.
// Its third-party code planning's (sources/code/node_modules/, as the
// planning list's sources update left it: no npm, nothing fetched in a
// task), linked; a layer's own copy of an own third-party repository (a
// list's GitHub entry, workspace/also/<org>/<repo>) placed packed over it,
// in a real folder (below). workspace/package.json the root's, its
// workspaces the task's. Nothing written in sources/.
// A file deleted from a module the package does not carry, by a tombstone:
// an empty file at workspace/tombstones/<org>/<module>/<path>, committed in
// the layer; removed after copying the module's clone, each run. A carried
// module needs none: its copy alone is the root's. Only
// <org>/<module>/<path> of a modules organisation's module in the root:
// another thrown; one whose file is not there said (a warn entry), nothing
// removed.
// CPI's path given, lib/cpi.js's cpiOf() by default.
//   builderOf(cpi) -> '<org>/base-package-builder': the modules
//     organisation holding it in sources/code/; none, thrown
//   seedBuild(build, org, packages, cpi)
//   workspaceRoot(exec, name, cpi) -> the root, the current folder's
//     workspace/
//   preRelease(exec, work, name, root, cpi) -> { package, report, ok,
//     content }; root: workspaceRoot's; the builder's output captured,
//     logged at debug (prerelease.builder), said in the error thrown when
//     it gives no line
import process from 'bare-process'
import { writeFileSync, existsSync, symlinkSync, readdirSync, lstatSync, readlinkSync, unlinkSync, renameSync } from 'bare-fs'
import { run, read } from './run.js'
import { cpiOf, sourcesOf, readJson, entriesOf } from './cpi.js'
import { orgsWith } from './orgs.js'
import { carried as carriedBy, packages } from './workspace.js'
import { packedCopy, readList, githubOf, thirdPartyList } from './third-party.js'

const BUILDER = 'base-package-builder'
export function builderOf (cpi = cpiOf()) {
  const org = orgsWith(cpi, 'modules').find(o => existsSync(`${sourcesOf(cpi)}/code/${o}/${BUILDER}`))
  if (!org) throw new Error(`${BUILDER}: in no modules organisation's folder of sources/code/ (orgs.json: ${orgsWith(cpi, 'modules').join(', ')})`)
  return `${org}/${BUILDER}`
}

export function seedBuild (build, org, packages, cpi = cpiOf()) {
  const release = `${sourcesOf(cpi)}/release`
  const released = entriesOf(release, org)
  run('rm', ['-rf', build])
  run('mkdir', ['-p', `${build}/${org}`, `${build}/addons`])
  const manifest = { packages: {}, depends: readJson(`${release}/${org}/manifest.json`).depends }
  for (const p of new Set([...packages, `${org}/base-boot-boot`])) {
    const e = released[p]
    if (!e) throw new Error(`${p}: not in the release, nothing to seed it from`)
    run('cp', [`${release}/${e.file}`, `${build}/${e.file}`])
    for (const a of e.addons) run('cp', [`${release}/addons/${a}`, `${build}/addons/${a}`])
    manifest.packages[p] = e
  }
  writeFileSync(`${build}/${org}/manifest.json`, JSON.stringify(manifest, null, 2) + '\n')
}

export function workspaceRoot (exec, name, cpi = cpiOf()) {
  const code = `${sourcesOf(cpi)}/code`
  const work = `${process.cwd()}/workspace`
  const pkg = `${work}/${name}`
  const modules = orgsWith(cpi, 'modules')
  const carried = carriedBy(name)
  const other = [...new Set(carried.map(m => m.split('/')[0]))].filter(o => !modules.includes(o))
  if (other.length) throw new Error(`${name}: modules of ${other.join(', ')}; only the modules organisations' (${modules.join(', ')}) are built here`)
  const top = readJson(`${code}/package.json`)
  for (const o of modules) run('rm', ['-rf', `${work}/${o}`])
  for (const m of top.workspaces) {
    run('mkdir', ['-p', `${work}/${m}`])
    run('sh', ['-c', `cp -a "${code}/${m}/." "${work}/${m}/" && rm -rf "${work}/${m}/.git"`])
  }
  // The task's builder, building every package of the task: the copy of
  // the first package carrying it (the package's own, where it does).
  const builder = builderOf(cpi)
  const builderIn = [name, ...packages(cpi).filter(p => p !== name)].find(p => carriedBy(p).includes(builder))
  // A carried module the package's copy alone, not on top of its clone:
  // the copy is the module's repository as is.
  const copies = carried.map(m => [m, `${pkg}/modules/${m}`])
  if (builderIn && !carried.includes(builder)) copies.push([builder, `${work}/${builderIn}/modules/${builder}`])
  for (const [m, from] of copies) {
    run('rm', ['-rf', `${work}/${m}`])
    run('mkdir', ['-p', `${work}/${m}`])
    run('cp', ['-a', `${from}/.`, `${work}/${m}/`])
  }
  const workspaces = [...new Set([...top.workspaces, ...copies.map(([m]) => m)])].sort()
  const graves = run('sh', ['-c', `[ -d "${work}/tombstones" ] && cd "${work}/tombstones" && find . -type f | sed 's|^\\./||' || true`]).split('\n').filter(Boolean)
  for (const g of graves) {
    const [org, mod, ...rest] = g.split('/')
    if (!modules.includes(org) || !rest.length || !workspaces.includes(`${org}/${mod}`)) throw new Error(`tombstones/${g}: not <org>/<module>/<path> of a modules organisation's module here`)
    if (existsSync(`${work}/${g}`)) run('rm', ['-rf', `${work}/${g}`])
    else exec.log('warn', 'prerelease.tombstone', `tombstones/${g}: no such file, nothing removed`)
  }
  writeFileSync(`${work}/package.json`, JSON.stringify({ ...top, name: 'cpi-workspace-root', description: 'Written by base-engineering-cpi\'s lib/prerelease.js: the root package-test\'s and integrate\'s pre-release builds from.', workspaces }, null, 2) + '\n')
  run('rm', ['-rf', `${work}/node_modules`, `${work}/package-lock.json`])
  // The third-party code planning's root's (sources/code/node_modules/), as
  // it is: linked; but where the layer has its own copy of a list's GitHub
  // entry (workspace/also/<org>/<repo>), node_modules/ a real folder, the
  // root's copied in, its module name links absolute to sources/code/'s
  // clones (as through the link), that copy placed packed over the root's
  // (lib/third-party.js's packedCopy), its dependencies the root's as they
  // are (the root's nested node_modules/ of it kept).
  const list = readList(thirdPartyList(cpi))
  const own = Object.entries(list).map(([n, sp]) => [n, githubOf(sp)?.repo]).filter(([, r]) => r && existsSync(`${work}/also/${r}/package.json`))
  if (!own.length) run('ln', ['-sfn', `${code}/node_modules`, `${work}/node_modules`])
  else {
    const nm = `${work}/node_modules`
    run('mkdir', ['-p', nm])
    run('cp', ['-a', `${code}/node_modules/.`, `${nm}/`])
    for (const n of readdirSync(nm)) for (const e of n.startsWith('@') ? readdirSync(`${nm}/${n}`).map(x => `${n}/${x}`) : [n]) {
      const at = `${nm}/${e}`
      if (!lstatSync(at).isSymbolicLink()) continue
      const to = readlinkSync(at)
      unlinkSync(at)
      symlinkSync(absolute(`${code}/node_modules/${e}`.split('/').slice(0, -1).join('/'), to), at)
    }
    for (const [n, r] of own) {
      const at = `${nm}/${n}`
      const nested = existsSync(`${at}/node_modules`)
      const aside = `${nm}/.${n.replace('/', '-')}.nested`
      if (nested) renameSync(`${at}/node_modules`, aside)
      packedCopy(`${work}/also/${r}`, at)
      if (nested) renameSync(aside, `${at}/node_modules`)
    }
  }
  return work
}

// A relative link's target from its folder, absolute.
const absolute = (dir, to) => `${dir}/${to}`.split('/').reduce((out, p) => p === '..' ? out.slice(0, -1) : p === '.' ? out : [...out, p], []).join('/')

export function preRelease (exec, work, name, root, cpi = cpiOf()) {
  const pre = read(process.execPath, [`${root}/${builderOf(cpi)}/package-test.js`, `${work}/${name}`, `--out=${work}/build`, `--root=${root}`, '--force'])
  const lines = String(pre.stdout).trim().split('\n')
  const line = lines.at(-1)
  const said = [...lines.slice(0, -1), ...String(pre.stderr ?? '').trim().split('\n')].filter(Boolean).join('\n')
  if (said) exec.log('debug', 'prerelease.builder', said)
  try { return JSON.parse(line) } catch (err) { throw new Error(`${name}: the pre-release failed (exit ${pre.status}): ${line}${said ? `; the builder said: ${said}` : ''}`, { cause: err }) }
}
