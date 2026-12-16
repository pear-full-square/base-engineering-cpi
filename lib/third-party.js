// A root's third-party code (sources/code/node_modules/, the planning
// list's sources update's; a task's workspace links it, its own copies
// placed over it by packedCopy: lib/prerelease.js), from CPI's one central
// list, scripts/third-party.json in CPI's checkout (lib/cpi.js; under
// scripts/ until cpi-switch-over), each at its latest:
//   the list       { "dependencies": { <name>: "latest" |
//                  "npm:<real>@latest" | "github:<org>/<repo>" } }, written
//                  by hand, read here (readList): a name twice (entries
//                  clashing), or a spec of another form, thrown, named
//   npm installs   the list, in a staging folder (npm install
//                  --ignore-scripts --no-package-lock --install-links, its
//                  cache sources/npm/): resolving below within the
//                  dependents' ranges, nested where they differ; an npm
//                  tarball checked once, by npm, at its fetch against the
//                  registry's integrity, not again from the cache;
//                  node_modules/.package-lock.json removed, no lockfile kept
//   a GitHub entry its repository's default branch (the remote's HEAD),
//                  fetched over https into a cache repository,
//                  sources/npm/github/<org>/<repo>, archived from it and
//                  handed to npm as a file: dependency, installed packed
//   every package  each once (its nested node_modules/ not walked, each
//                  package there its own), what upstream carries beside
//                  the code left out:
//                  prebuilds/ but linux-x64/ and linux-arm64/ (the addons,
//                  the tarball's own linux builds); test/, tests/,
//                  __tests__/, .bin anywhere; docs, website, benchmarks,
//                  CI, lockfiles and dotfiles at its top; .node builds
//                  anywhere
//   thirdPartyList(cpi) -> the list's file, CPI's path given
//   readList(file) -> its dependencies, checked; thrown, named
//   thirdParty(deps, { code, sources, stage }) -> { packages, github, addons }
//     deps: readList's; code: the root whose node_modules/ is written
//     (replaced whole); sources: the cache's (npm/); stage: the staging
//     folder, on code's filesystem (a rename into code/), emptied before
//     and removed after, <sources>/.third-party.tmp by default
//     -> the packages installed (nested included), the GitHub entries
//     (<name>@<commit, 7>), the linux addon files kept
//   packedCopy(from, to): a folder (a task layer's copy of an own
//     third-party repository) placed at to as npm packs it, without npm:
//     its package.json's files and main, else the folders of its main and
//     types; package.json, README, LICENSE, NOTICE always; then stripped
//     as every package is
//   githubOf(spec) -> a list's GitHub entry's { repo: '<org>/<repo>' },
//     else null: the one parse of it, shared (lib/info.js: the own
//     third-party repositories)
import { existsSync, readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync, renameSync, lstatSync } from 'bare-fs'
import { run } from './run.js'

export const thirdPartyList = cpi => `${cpi}/scripts/third-party.json`
const ARCHS = ['x64', 'arm64']
const TOP = ['docs', 'doc', 'website', 'benchmark', 'benchmarks', 'bench', 'example', 'examples', '.github', '.circleci', 'coverage',
  'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml', 'npm-shrinkwrap.json', 'azure-pipelines.yml', '.travis.yml', 'appveyor.yml', '.gitlab-ci.yml']
const ANY = ['test', 'tests', '__tests__', '.bin']
const NAME = '(?:@[a-z0-9._~-]+\\/)?[a-z0-9._~-]+'
const SPEC = new RegExp(`^(?:latest|npm:${NAME}@latest|github:[A-Za-z0-9._-]+\\/[A-Za-z0-9._-]+)$`)

export function githubOf (spec) {
  const gh = /^github:([A-Za-z0-9._-]+\/[A-Za-z0-9._-]+)$/.exec(spec || '')
  return gh && { repo: gh[1] }
}

export function readList (file) {
  const text = readFileSync(file, 'utf8')
  const deps = JSON.parse(text).dependencies || {}
  // a name twice: JSON keeps the last, silently; its text says
  const keys = [...text.matchAll(/"((?:[^"\\]|\\.)*)"\s*:/g)].map(k => k[1]).filter(k => k !== 'dependencies')
  const twice = [...new Set(keys.filter((k, i) => keys.indexOf(k) !== i))]
  if (twice.length) throw new Error(`${file}: entries clashing, named twice: ${twice.join(', ')}`)
  const bad = Object.entries(deps).filter(([, v]) => !SPEC.test(String(v))).map(([n, v]) => `${n}: ${v}`)
  if (bad.length) throw new Error(`${file}: not latest, npm:<real>@latest nor github:<org>/<repo>: ${bad.join(', ')}`)
  return deps
}

// Every path of a package's own, relative, folders included (links not
// followed); its node_modules/ not (each package nested there its own).
function walkAll (dir) {
  const out = []
  const go = rel => {
    for (const n of readdirSync(rel ? `${dir}/${rel}` : dir)) {
      if (n === 'node_modules') continue
      const r = rel ? `${rel}/${n}` : n
      out.push(r)
      if (lstatSync(`${dir}/${r}`).isDirectory()) go(r)
    }
  }
  go('')
  return out
}

// The packages under a node_modules/, nested ones included.
function packagesIn (nm) {
  if (!existsSync(nm)) return []
  return readdirSync(nm).filter(n => !n.startsWith('.'))
    .flatMap(n => n.startsWith('@') ? readdirSync(`${nm}/${n}`).map(x => `${n}/${x}`) : [n])
    .map(e => `${nm}/${e}`).filter(d => lstatSync(d).isDirectory())
    .flatMap(d => [d, ...packagesIn(`${d}/node_modules`)])
}

// What was cleaned left out of a package's folder, its own (not its
// node_modules/: packagesIn lists each nested package, stripped once);
// -> its linux addon files.
function strip (dir) {
  let addons = 0
  if (existsSync(`${dir}/prebuilds`)) {
    for (const p of readdirSync(`${dir}/prebuilds`)) {
      if (ARCHS.some(a => p === `linux-${a}`)) addons += readdirSync(`${dir}/prebuilds/${p}`).filter(f => f.endsWith('.bare')).length
      else rmSync(`${dir}/prebuilds/${p}`, { recursive: true, force: true })
    }
  }
  for (const t of [...TOP, ...readdirSync(dir).filter(n => n.startsWith('.'))]) rmSync(`${dir}/${t}`, { recursive: true, force: true })
  for (const r of walkAll(dir).sort((x, y) => y.length - x.length)) {
    const base = r.split('/').at(-1)
    if (existsSync(`${dir}/${r}`) && (ANY.includes(base) || base.endsWith('.node'))) rmSync(`${dir}/${r}`, { recursive: true, force: true })
  }
  return addons
}

const ALWAYS = /^(package\.json|readme(\..*)?|licen[cs]e(\..*)?|notice(\..*)?)$/i
export function packedCopy (from, to) {
  rmSync(to, { recursive: true, force: true })
  mkdirSync(to, { recursive: true })
  run('sh', ['-c', 'cd "$1" && tar -cf - --exclude=./node_modules --exclude=./.git . | (cd "$2" && tar -xf -)', 'sh', from, to])
  const pj = JSON.parse(readFileSync(`${to}/package.json`, 'utf8'))
  const top = f => f.replace(/^\.\//, '').replace(/\/$/, '').split('/')[0]
  const keep = Array.isArray(pj.files)
    ? [...pj.files, pj.main].filter(Boolean).map(f => f.replace(/^\.\//, '').replace(/\/$/, ''))
    : [pj.main || 'index.js', pj.types || pj.typings].filter(Boolean).map(top)
  for (const n of readdirSync(to)) {
    if (ALWAYS.test(n) || keep.some(k => k === n || k.startsWith(`${n}/`))) continue
    rmSync(`${to}/${n}`, { recursive: true, force: true })
  }
  strip(to)
}

export function thirdParty (deps, { code, sources, stage = `${sources}/.third-party.tmp` }) {
  rmSync(stage, { recursive: true, force: true })
  mkdirSync(stage, { recursive: true })
  try { return place(deps, { code, npm: `${sources}/npm`, stage }) } finally { rmSync(stage, { recursive: true, force: true }) }
}

function place (deps, { code, npm, stage }) {
  const out = { packages: 0, github: [], addons: 0 }
  const specs = {}
  for (const [name, spec] of Object.entries(deps).sort(([a], [b]) => a < b ? -1 : 1)) {
    const gh = githubOf(spec)
    if (!gh) { specs[name] = spec; continue }
    // its default branch, the remote's HEAD
    const repo = `${npm}/github/${gh.repo}`
    if (!existsSync(repo)) run('git', ['init', '-q', '--bare', repo])
    run('git', ['-C', repo, 'fetch', '-q', '--depth', '1', `https://github.com/${gh.repo}`, 'HEAD'])
    const commit = run('git', ['-C', repo, 'rev-parse', 'FETCH_HEAD'])
    const at = `${stage}/github/${gh.repo}`
    mkdirSync(at, { recursive: true })
    run('git', ['-C', repo, 'archive', '-o', `${at}.tar`, commit])
    run('tar', ['-xf', `${at}.tar`, '-C', at])
    specs[name] = `file:${at}`
    out.github.push(`${name}@${commit.slice(0, 7)}`)
  }
  const root = `${stage}/root`
  const nm = `${root}/node_modules`
  mkdirSync(root, { recursive: true })
  writeFileSync(`${root}/package.json`, JSON.stringify({ name: 'cpi-third-party', private: true, dependencies: specs }, null, 2) + '\n')
  if (Object.keys(specs).length) run('npm', ['install', '--prefix', root, '--ignore-scripts', '--no-package-lock', '--install-links', '--no-audit', '--no-fund', '--no-update-notifier', '--cache', npm])
  mkdirSync(nm, { recursive: true })
  rmSync(`${nm}/.package-lock.json`, { force: true })
  rmSync(`${nm}/.bin`, { recursive: true, force: true })
  for (const dir of packagesIn(nm)) {
    out.packages++
    out.addons += strip(dir)
  }
  rmSync(`${code}/node_modules`, { recursive: true, force: true })
  mkdirSync(code, { recursive: true })
  renameSync(nm, `${code}/node_modules`)
  return out
}
