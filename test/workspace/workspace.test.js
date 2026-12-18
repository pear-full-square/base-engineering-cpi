// lib/workspace.js, from a stand-in layer's root (a git repository on
// task/x, the current folder for each test, put back after), a stand-in
// CPI's orgs.json (organisations of their own): bases(), setBase(), sorted,
// none without the file; isSetUp(), a package of the task set up, its
// folder and its base, a LICENSE-only one among them; packages(),
// workspace/'s folders but the additional repositories, the modules organisations' (orgs.json), the
// build, the tombstones and node_modules; carried(pkg, at) and
// additional(at), the working tree's and a commit's, one result (folders
// only, a linked folder none, names without a ., node_modules left out,
// sorted), a later change in the first only, none where the path is not.
// Removed after.
import test, { hook } from 'brittle'
import process from 'bare-process'
import { readFileSync, rmSync, symlinkSync } from 'bare-fs'
import { join } from 'bare-path'
import { bases, setBase, packages, isSetUp, carried, additional, ALSO } from '../../index.js'
import { put, scratch, git, cpiCheckout } from '../stand-in.js'

const root = scratch('cpi-workspace-test-')
const cpi = cpiCheckout(join(root, 'cpi'), join(root, 'origins'))
const lists = join(root, 'layer')
git(root, 'init', '-q', '-b', 'task/x', lists)
const commit = message => { git(lists, 'add', '-A'); git(lists, 'commit', '-q', '-m', message); return git(lists, 'rev-parse', 'HEAD') }
const inLayer = fn => { const here = process.cwd(); process.chdir(lists); try { return fn() } finally { process.chdir(here) } }

put(lists, 'workspace/pkg-org/base-b/LICENSE', 'MIT\n')
const none = commit('none')
const mods = 'workspace/pkg-org/base-a/modules'
for (const [f, v] of Object.entries({
  'workspace/pkg-org/base-a/package.json': '{}\n',
  'workspace/pkg-org/base-b/package.json': '{}\n',
  'workspace/pkg-org/notes/README.md': 'no package.json\n',
  'workspace/mod-org/x/package.json': '{}\n',
  'workspace/build/pkg-org/package.json': '{}\n',
  'workspace/tombstones/mod-org/x/f': '',
  'workspace/also/pkg-org/base-docs-z/package.json': '{}\n',
  [`${mods}/mod-org/x/index.js`]: 'x\n',
  [`${mods}/mod-org/x-y/index.js`]: 'x-y\n',
  [`${mods}/mod-org/NOTES.md`]: 'a file\n',
  [`${mods}/mod-org/.hidden/f`]: 'h\n',
  [`${mods}/pkg-org/m/index.js`]: 'm\n',
  [`${mods}/node_modules/n/index.js`]: 'n\n',
  [`${mods}/.cache/c/f`]: 'c\n',
  [`${mods}/README.md`]: 'a file\n',
  'workspace/also/pkg-org/base-docs-z/README.md': 'z\n',
  'workspace/also/test-org/cpi-z/README.md': 'cpi\n'
})) put(lists, f, v)
const signed = commit('signed')
put(lists, `${mods}/mod-org/w/index.js`, 'w\n')
put(lists, 'workspace/also/pkg-org/base-docs-w/README.md', 'w\n')
symlinkSync('x', join(lists, mods, 'mod-org', 'linked'))

test('bases, setBase: none without the file; set, sorted, kept', (t) => inLayer(() => {
  t.alike(bases(), {}, 'none')
  setBase('pkg-org/base-b', 'b1')
  setBase('pkg-org/base-a', 'a1')
  setBase('pkg-org/base-b', 'b2')
  t.alike(bases(), { 'pkg-org/base-a': 'a1', 'pkg-org/base-b': 'b2' })
  t.is(readFileSync(join(lists, 'workspace/bases.json'), 'utf8'), '{\n  "pkg-org/base-a": "a1",\n  "pkg-org/base-b": "b2"\n}\n', 'sorted, its layout')
  t.is(ALSO, 'workspace/also')
}))

test('isSetUp: a package of the task set up, its folder and its base, with or without its package.json; not one absent, without a base, a module or an additional repository', (t) => inLayer(() => {
  put(lists, 'workspace/pkg-org/base-new/LICENSE', 'MIT\n')
  for (const n of ['pkg-org/base-new', 'pkg-org/base-x', 'mod-org/x', 'pkg-org/base-docs-z']) setBase(n, 'c1')
  t.alike(['pkg-org/base-a', 'pkg-org/base-new'].map(n => isSetUp(n, cpi)), [true, true], 'set up, a LICENSE-only one among them')
  t.alike(['pkg-org/base-x', 'pkg-org/notes', 'mod-org/x', 'pkg-org/base-docs-z', 'pkg-org/base-aa'].map(n => isSetUp(n, cpi)), [false, false, false, false, false], 'absent, without a base, a module, an additional repository, mistyped')
  rmSync(join(lists, 'workspace/pkg-org/base-new'), { recursive: true })
  put(lists, 'workspace/bases.json', JSON.stringify({ 'pkg-org/base-a': 'a1', 'pkg-org/base-b': 'b2' }, null, 2) + '\n')
}))

test('packages: the task\'s, the modules organisations\' folder (orgs.json), the build, the tombstones, also left out', (t) => inLayer(() => {
  t.alike(packages(cpi), ['pkg-org/base-a', 'pkg-org/base-b'])
}))

test('carried, additional: the working tree\'s and a commit\'s, one result', (t) => inLayer(() => {
  t.alike(carried('pkg-org/base-a'), ['mod-org/w', 'mod-org/x', 'mod-org/x-y', 'pkg-org/m'], 'the working tree: folders only, the linked one none, names without a ., node_modules left out; sorted')
  t.alike(carried('pkg-org/base-b'), [], 'no modules/')
  t.alike(additional(), ['pkg-org/base-docs-w', 'pkg-org/base-docs-z', 'test-org/cpi-z'], 'additional, the working tree')
  t.alike(carried('pkg-org/base-a', signed), ['mod-org/x', 'mod-org/x-y', 'pkg-org/m'], 'at a commit')
  t.alike([carried('pkg-org/base-b', signed), carried('pkg-org/base-a', none)], [[], []], 'at a commit, no modules/ there')
  t.alike(additional(signed), ['pkg-org/base-docs-z', 'test-org/cpi-z'], 'additional, at a commit')
  t.alike(additional(none), [], 'no workspace/also/ there')
}))

hook('removed after', () => rmSync(root, { recursive: true, force: true }))
