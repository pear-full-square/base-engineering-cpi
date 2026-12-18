// lib/prerelease.js on planning's ground: a stand-in CPI (a git checkout,
// its origin a bare repository in a scratch folder; orgs.json its own
// organisations, mod-org the modules'; its list scripts/third-party.json
// and sources/: a root of a module and a stand-in builder, its
// node_modules/ as planning's sources update leaves it, an own third-party
// repository's dependency nested; a release of the packages' organisation)
// and a stand-in layer, the current folder for each test, put back after;
// no network, no npm. builderOf: the modules organisation holding the
// builder in sources/code/, none thrown. workspaceRoot: without a layer
// copy, node_modules/ a link to the root's; with the layer's copy of the
// own third-party repository, a real folder, the root's copied in, that
// copy placed packed, its nested dependencies the root's, the name links
// absolute to sources/code/'s clones; either way the root's package.json
// its workspaces the task's, the package's module copy, the task's builder
// copy (another package's, building every package), no lockfile, sources/
// untouched; a tombstone's file removed, one not there a warn entry,
// another organisation's thrown; a carried module of another organisation
// thrown; a list naming an entry twice thrown. seedBuild: the packages'
// bundles, entries and addons, base-boot-boot's added; one not released
// thrown. preRelease: the builder's package-test.js line, parsed, its
// output captured and logged at debug; no line thrown, its output said. The builder's own assemble over the root left out (the
// builder's tests). Removed after.
import test, { hook } from 'brittle'
import process from 'bare-process'
import { readFileSync, existsSync, rmSync, lstatSync, readlinkSync, symlinkSync, readdirSync } from 'bare-fs'
import { join } from 'bare-path'
import { spawnSync } from 'bare-subprocess'
import { builderOf, workspaceRoot, seedBuild, preRelease } from '../../index.js'
import { put, scratch, cpiCheckout, standInExec } from '../stand-in.js'

const dir = scratch('cpi-prerelease-test-')
const read = f => readFileSync(f, 'utf8')
const json = f => JSON.parse(read(f))
const pj = (name, extra = {}) => JSON.stringify({ name, version: '0.0.0-development', main: 'index.js', license: 'MIT', ...extra }, null, 2) + '\n'
const list = { 'dep-a': 'latest', 'dep-own': 'github:tp-org/dep-own' }
const cpi = cpiCheckout(join(dir, 'cpi'), join(dir, 'origins'), { files: { 'scripts/third-party.json': JSON.stringify({ dependencies: list }, null, 2) + '\n' } })
const sources = join(cpi, 'sources')
const code = join(sources, 'code')
const MODX = { dependencies: { 'dep-a': 'latest', 'dep-own': 'github:tp-org/dep-own' } }
for (const [f, v] of Object.entries({
  'package.json': JSON.stringify({ name: 'cpi-sources-code', private: true, workspaces: ['mod-org/base-package-builder', 'mod-org/mod-x'], dependencies: list }, null, 2) + '\n',
  'mod-org/mod-x/package.json': JSON.stringify({ name: 'mod-x', type: 'module', ...MODX }, null, 2) + '\n',
  'mod-org/mod-x/index.js': "export default 'the clone'\n",
  'mod-org/mod-x/old.js': 'a file the task deletes\n',
  'mod-org/base-package-builder/package.json': JSON.stringify({ name: 'base-package-builder', type: 'module' }, null, 2) + '\n',
  'mod-org/base-package-builder/index.js': "export default 'the clone'\n",
  'node_modules/dep-a/package.json': pj('dep-a'),
  'node_modules/dep-a/index.js': "module.exports = 'dep-a, the root'\n",
  'node_modules/dep-own/package.json': pj('dep-own', { files: ['index.js'], dependencies: { 'dep-n': '^1.0.0' } }),
  'node_modules/dep-own/index.js': "module.exports = 'dep-own, the root'\n",
  'node_modules/dep-own/node_modules/dep-n/package.json': pj('dep-n'),
  'node_modules/dep-own/node_modules/dep-n/index.js': "module.exports = 'dep-n 1'\n",
  'release/pkg-org/manifest.json': JSON.stringify({ depends: { 'pkg-org/base-a': [] }, packages: {
    'pkg-org/base-a': { file: 'pkg-org/base-a.bundle', addons: ['a.bare'] },
    'pkg-org/base-boot-boot': { file: 'pkg-org/base-boot-boot.bundle', addons: [] },
    'pkg-org/base-c': { file: 'pkg-org/base-c.bundle', addons: [] }
  } }),
  'release/pkg-org/base-a.bundle': 'a',
  'release/pkg-org/base-boot-boot.bundle': 'boot',
  'release/pkg-org/base-c.bundle': 'c',
  'release/addons/a.bare': 'addon'
})) put(sources, f.startsWith('release/') ? f : `code/${f}`, v)
symlinkSync('../mod-org/mod-x', join(code, 'node_modules', 'mod-x'))
symlinkSync('../mod-org/base-package-builder', join(code, 'node_modules', 'base-package-builder'))
const listing = () => String(spawnSync('sh', ['-c', 'find . | sort | while read f; do if [ -L "$f" ]; then echo "$f -> $(readlink "$f")"; elif [ -f "$f" ]; then echo "$f $(sha256sum < "$f")"; else echo "$f/"; fi; done'], { cwd: sources, stdio: ['ignore', 'pipe', 'pipe'] }).stdout)
const before = listing()

// The layer: base-a carrying mod-x, base-b the builder.
const layer = join(dir, 'layer')
const work = join(layer, 'workspace')
const pkgJson = (name, modules) => JSON.stringify({ name, modules, status: 'active' }, null, 2) + '\n'
for (const [f, v] of Object.entries({
  'pkg-org/base-a/package.json': pkgJson('base-a', ['mod-org/mod-x']),
  'pkg-org/base-a/modules/mod-org/mod-x/package.json': JSON.stringify({ name: 'mod-x', type: 'module', ...MODX }, null, 2) + '\n',
  'pkg-org/base-a/modules/mod-org/mod-x/index.js': "export default 'base-a'\n",
  'pkg-org/base-b/package.json': pkgJson('base-b', ['mod-org/base-package-builder']),
  'pkg-org/base-b/modules/mod-org/base-package-builder/package.json': JSON.stringify({ name: 'base-package-builder', type: 'module' }, null, 2) + '\n',
  'pkg-org/base-b/modules/mod-org/base-package-builder/index.js': "export default 'the task copy'\n"
})) put(work, f, v)
const inLayer = fn => { const here = process.cwd(); process.chdir(layer); try { return fn() } finally { process.chdir(here) } }
const nm = join(work, 'node_modules')
const common = (t, what) => {
  const top = json(join(work, 'package.json'))
  t.alike([top.dependencies, top.workspaces], [list, ['mod-org/base-package-builder', 'mod-org/mod-x']], `${what}: the root's package.json, its workspaces`)
  t.is(existsSync(join(work, 'package-lock.json')), false, `${what}: no lockfile`)
  t.ok(listing() === before, `${what}: sources/ untouched`)
}

test('builderOf: the modules organisation holding it in sources/code/; none thrown', (t) => {
  t.is(builderOf(cpi), 'mod-org/base-package-builder')
  const other = cpiCheckout(join(dir, 'other'), join(dir, 'origins-other'))
  t.exception(() => builderOf(other), /base-package-builder: in no modules organisation's folder of sources\/code\/ \(orgs\.json: mod-org\)/)
})

test('workspaceRoot: no layer copy, node_modules a link; mod-x the package\'s copy, the builder the task\'s', (t) => inLayer(() => {
  const exec = standInExec()
  t.is(workspaceRoot(exec, 'pkg-org/base-a', cpi), work)
  t.is(lstatSync(nm).isSymbolicLink() && readlinkSync(nm), join(code, 'node_modules'), 'a link to the root\'s')
  t.alike([read(join(work, 'mod-org/mod-x/index.js')), read(join(work, 'mod-org/base-package-builder/index.js'))], ["export default 'base-a'\n", "export default 'the task copy'\n"])
  t.is(existsSync(join(work, 'mod-org/mod-x/old.js')), false, 'the package\'s copy alone')
  t.alike(exec.entries, [], 'nothing said')
  common(t, 'no layer copy')
}))

test('workspaceRoot: the layer\'s copy of the own third-party repository placed packed', (t) => inLayer(() => {
  for (const [f, v] of Object.entries({
    'package.json': pj('dep-own', { files: ['index.js'], dependencies: { 'dep-n': '^1.0.0' } }),
    'index.js': "module.exports = 'dep-own, the layer'\n",
    'extra.js': '\n',
    'test/a.js': '\n',
    LICENSE: 'MIT\n'
  })) put(work, `also/tp-org/dep-own/${f}`, v)
  workspaceRoot(standInExec(), 'pkg-org/base-a', cpi)
  t.ok(lstatSync(nm).isDirectory() && !lstatSync(nm).isSymbolicLink(), 'a real folder')
  t.alike([read(join(nm, 'dep-a/index.js')), read(join(nm, 'dep-own/index.js')), ['extra.js', 'test', 'LICENSE', 'package.json'].map(f => existsSync(join(nm, 'dep-own', f)))], ["module.exports = 'dep-a, the root'\n", "module.exports = 'dep-own, the layer'\n", [false, false, true, true]], 'dep-a the root\'s, dep-own the layer\'s packed')
  t.is(read(join(nm, 'dep-own/node_modules/dep-n/index.js')), "module.exports = 'dep-n 1'\n", 'its dependencies the root\'s')
  t.alike([readlinkSync(join(nm, 'mod-x')), readlinkSync(join(nm, 'base-package-builder'))], [join(code, 'mod-org/mod-x'), join(code, 'mod-org/base-package-builder')], 'the name links absolute to sources/code/\'s clones')
  t.alike(readdirSync(nm).filter(n => n.startsWith('.')), [], 'nothing aside left')
  common(t, 'a layer copy')
  rmSync(join(work, 'also'), { recursive: true })
}))

test('workspaceRoot: base-b, its own builder copy, mod-x the clone; tombstones', (t) => inLayer(() => {
  put(work, 'tombstones/mod-org/mod-x/old.js', '')
  put(work, 'tombstones/mod-org/mod-x/gone.js', '')
  const exec = standInExec()
  workspaceRoot(exec, 'pkg-org/base-b', cpi)
  t.alike([read(join(work, 'mod-org/base-package-builder/index.js')), read(join(work, 'mod-org/mod-x/index.js'))], ["export default 'the task copy'\n", "export default 'the clone'\n"])
  t.is(existsSync(join(work, 'mod-org/mod-x/old.js')), false, 'a tombstone\'s file removed')
  t.alike(exec.entries, [{ level: 'warn', event: 'prerelease.tombstone', line: 'tombstones/mod-org/mod-x/gone.js: no such file, nothing removed' }], 'one not there, said')
  common(t, 'base-b')
  put(work, 'tombstones/pkg-org/x/f.js', '')
  t.exception(() => workspaceRoot(standInExec(), 'pkg-org/base-b', cpi), /tombstones\/pkg-org\/x\/f\.js: not <org>\/<module>\/<path> of a modules organisation's module here/, 'another organisation\'s tombstone')
  rmSync(join(work, 'tombstones'), { recursive: true })
}))

test('workspaceRoot: a module of another organisation, a list naming an entry twice, thrown', (t) => inLayer(() => {
  put(work, 'pkg-org/base-c/package.json', pkgJson('base-c', ['pkg-org/m']))
  put(work, 'pkg-org/base-c/modules/pkg-org/m/index.js', 'm\n')
  t.exception(() => workspaceRoot(standInExec(), 'pkg-org/base-c', cpi), /pkg-org\/base-c: modules of pkg-org; only the modules organisations' \(mod-org\) are built here/)
  rmSync(join(work, 'pkg-org/base-c'), { recursive: true })
  const was = read(join(cpi, 'scripts/third-party.json'))
  put(cpi, 'scripts/third-party.json', '{\n  "dependencies": {\n    "dep-a": "latest",\n    "dep-a": "latest"\n  }\n}\n')
  try {
    t.exception(() => workspaceRoot(standInExec(), 'pkg-org/base-a', cpi), /entries clashing, named twice: dep-a/)
  } finally { put(cpi, 'scripts/third-party.json', was) }
}))

test('seedBuild: the packages\' bundles, entries, addons, base-boot-boot added; one not released thrown', (t) => {
  const build = join(dir, 'build')
  seedBuild(build, 'pkg-org', ['pkg-org/base-a'], cpi)
  const m = json(join(build, 'pkg-org/manifest.json'))
  t.alike([Object.keys(m.packages), m.depends], [['pkg-org/base-a', 'pkg-org/base-boot-boot'], { 'pkg-org/base-a': [] }])
  t.alike([read(join(build, 'pkg-org/base-a.bundle')), read(join(build, 'addons/a.bare')), existsSync(join(build, 'pkg-org/base-c.bundle'))], ['a', 'addon', false])
  t.exception(() => seedBuild(build, 'pkg-org', ['pkg-org/base-x'], cpi), /pkg-org\/base-x: not in the release, nothing to seed it from/)
})

test('preRelease: the builder\'s line parsed, its output logged at debug; no line thrown, its output said', (t) => {
  const root = join(dir, 'root')
  put(root, 'mod-org/base-package-builder/package-test.js', "console.log('building')\nconsole.error('a note')\nconsole.log(JSON.stringify({ package: Bare.argv[2], ok: true, args: Bare.argv.slice(3) }))\n")
  const exec = standInExec()
  const r = preRelease(exec, work, 'pkg-org/base-a', root, cpi)
  t.alike([r.package, r.ok, r.args], [join(work, 'pkg-org/base-a'), true, [`--out=${work}/build`, `--root=${root}`, '--force']])
  t.alike(exec.entries, [{ level: 'debug', event: 'prerelease.builder', line: 'building\na note' }], 'its output, its stdout but the line and its stderr, at debug')
  put(root, 'mod-org/base-package-builder/package-test.js', "console.log('no line')\nconsole.error('it broke')\nBare.exitCode = 1\n")
  const failed = standInExec()
  t.exception(() => preRelease(failed, work, 'pkg-org/base-a', root, cpi), /pkg-org\/base-a: the pre-release failed \(exit 1\): no line; the builder said: it broke/, 'said in the error')
  t.alike(failed.entries, [{ level: 'debug', event: 'prerelease.builder', line: 'it broke' }], 'logged too')
})

hook('removed after', () => rmSync(dir, { recursive: true, force: true }))
