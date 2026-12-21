// lib/info.js on the cloud's ground: a stand-in CPI (a git checkout, its
// origin a bare repository in a scratch folder, not in local's tree, its
// own list scripts/third-party.json and sources/code/ with a repository's
// clone), a stand-in layer (task/x) with the repository's copy as set up
// and its base, the current folder for each test, put back after. The copy
// at its base unchanged (a symlink in it); changed in info and in code,
// both told, in the working tree and at a commit; the own third-party
// repositories, the list's GitHub entries (an npm entry, an alias, a spec
// with a commit none); theirs code allowed, no base asked for, CPI's (its
// origin's name) not, never an additional repository; the builder
// package's (base-package-builder in an organisation of the packages) code
// allowed, any path of it; a repository with no base thrown; the base
// repository: the clone in sources/code/, a commit missing fetched, one
// not cloned thrown, CPI's own checkout none. Removed after.
import test, { hook } from 'brittle'
import process from 'bare-process'
import { rmSync, symlinkSync } from 'bare-fs'
import { join } from 'bare-path'
import { codeOf, codeAgainst, changesAgainst, additionalCode, ownThirdParty, carriesCode, codeAllowed, baseRepo, thirdPartyList } from '../../index.js'
import { put, scratch, git, repository, cpiCheckout } from '../stand-in.js'

const root = scratch('cpi-info-test-')
const origins = join(root, 'origins')
const own = 'mod-org/p2p-z'
const LIST = { dependencies: {
  'p2p-z': `github:${own}`,
  'p2p-z-again': `github:${own}`,
  'avsc-z': 'github:tp-org/avsc-z',
  'short-z': 'github:tp-org/short-z#d7d154d',
  'npm-z': 'latest',
  'fs-z': 'npm:bare-node-fs@latest'
} }
const cpi = cpiCheckout(join(root, 'cpi'), origins, { files: { 'scripts/third-party.json': JSON.stringify(LIST, null, 2) + '\n' } })
const list = thirdPartyList(cpi)

// The repository, pkg-org/base-docs-z: its work, its origin, its clone in
// sources/code/.
const repo = 'pkg-org/base-docs-z'
const BASE = {
  'README.md': '# base-docs-z\n\nOne.\n',
  LICENSE: 'MIT\n',
  'package.json': '{\n  "name": "base-docs-z",\n  "description": "z",\n  "version": "1.0.0"\n}\n',
  'index.js': 'export default 1\n',
  'docs/page.md': '# A page\n'
}
const work = join(root, 'work')
repository(work, origins, repo, BASE)
symlinkSync('docs/page.md', join(work, 'link.md'))
git(work, 'add', '-A')
git(work, 'commit', '-q', '-m', 'a link')
git(work, 'push', '-q', 'origin', 'main')
const base = git(work, 'rev-parse', 'HEAD')
const clone = join(cpi, 'sources', 'code', repo)
git(root, 'clone', '-q', join(origins, `${repo}.git`), clone)

// The layer: the copy as set up, its base recorded.
const layer = join(root, 'layer')
git(root, 'init', '-q', '-b', 'task/x', layer)
const sub = `workspace/also/${repo}`
for (const [f, v] of Object.entries(BASE)) put(layer, `${sub}/${f}`, v)
symlinkSync('docs/page.md', join(layer, sub, 'link.md'))
git(layer, 'add', '-A')
git(layer, 'commit', '-q', '-m', 'set up')
const inLayer = fn => { const here = process.cwd(); process.chdir(layer); try { return fn() } finally { process.chdir(here) } }

test('changesAgainst, codeAgainst: at its base none; info and code told, the working tree and a commit', (t) => inLayer(() => {
  t.alike(changesAgainst(clone, base, sub), [], 'at its base, a symlink in it')
  t.alike(changesAgainst(clone, base, sub, 'HEAD'), [], 'at its base, at a commit')
  put(layer, `${sub}/README.md`, '# base-docs-z\n\nOne, said again.\n')
  put(layer, `${sub}/package.json`, '{\n  "name": "base-docs-z",\n  "description": "z, said again",\n  "version": "1.0.0"\n}\n')
  put(layer, `${sub}/docs/new.md`, '# New\n')
  t.alike(changesAgainst(clone, base, sub).map(c => c.path), ['README.md', 'docs/new.md', 'package.json'], 'info changed: its changes')
  t.alike(codeAgainst(clone, base, sub), [], 'info changed: no code')
  put(layer, `${sub}/index.js`, 'export default 2\n')
  put(layer, `${sub}/lib/more.js`, 'export const x = 1\n')
  rmSync(join(layer, sub, 'LICENSE'))
  put(layer, `${sub}/package.json`, '{\n  "name": "base-docs-z",\n  "description": "z",\n  "version": "1.0.1"\n}\n')
  t.alike(codeAgainst(clone, base, sub), ['index.js', 'lib/more.js', 'package.json'], 'code told, a package.json\'s version among it')
  git(layer, 'add', '-A')
  git(layer, 'commit', '-q', '-m', 'code')
  t.alike(codeAgainst(clone, base, sub, git(layer, 'rev-parse', 'HEAD')), ['index.js', 'lib/more.js', 'package.json'], 'at a commit')
}))

test('codeOf: pages, a LICENSE and package.json\'s info keys info; the rest code', (t) => {
  t.alike([codeOf('a.md', '', ''), codeOf('x/LICENSE', '', ''), codeOf('modules/a.md', '', ''), codeOf('test-reports/r.md', '', ''), codeOf('a.js', '', '')], [false, false, true, true, true])
  t.is(codeOf('package.json', '{"a":1,"pending":[]}', '{"a":1,"pending":["x"]}'), false, 'its pending: info')
  t.is(codeOf('package.json', '{"a":1}', '{"a":2}'), true, 'another key: code')
  t.is(codeOf('package.json', 'not json', '{"a":1}'), true, 'not parsing: code')
  t.is(codeOf('package.json', null, '{"a":1}'), true, 'new: code')
})

test('ownThirdParty, carriesCode: the list\'s GitHub entries; CPI not among them', (t) => {
  t.alike(ownThirdParty(list), [own, 'tp-org/avsc-z'], 'the GitHub entries, an alias and a spec with a commit none')
  t.alike(['test-org/cpi-z', own, 'tp-org/avsc-z', 'tp-org/short-z', 'npm-z', repo].map(r => carriesCode(r, cpi, list)), [false, true, true, false, false, false], 'CPI by its origin not among them')
  t.is(carriesCode(own, cpi), true, 'the list CPI\'s by default')
})

test('codeAllowed: the repository\'s code may change, or the builder package\'s, any path of it', (t) => {
  t.alike(['test-org/cpi-z', own, 'pkg-org/base-package-builder', 'mod-org/base-package-builder', 'pkg-org/base-package-builder-z', repo].map(r => codeAllowed(r, 'index.js', cpi, list)), [false, true, true, false, false, false], 'CPI\'s not')
  t.alike(['index.js', 'test/run.js', 'package.json'].map(p => codeAllowed('pkg-org/base-package-builder', p, cpi, list)), [true, true, true], 'any path of the builder package')
})

test('additionalCode: the own third-party ones\' allowed, no base asked, CPI\'s not; the builder package\'s code allowed; no base thrown; the base the clone\'s', (t) => inLayer(() => {
  const builder = 'pkg-org/base-package-builder'
  for (const [f, v] of Object.entries({ ...BASE, 'index.js': 'export default 2\n', 'test/run.js': '// run\n' })) put(layer, `workspace/also/${builder}/${f}`, v)
  const bases = { [repo]: base, [builder]: base }
  t.alike(additionalCode(['tp-org/avsc-z', builder, repo], bases, { repoOf: () => clone, cpi, list }), [{ repo, code: ['index.js', 'lib/more.js', 'package.json'] }], 'a repoOf given, the own third-party one\'s no base asked, the builder package\'s code allowed')
  const cpiCopy = 'workspace/also/test-org/cpi-z'
  for (const [f, v] of Object.entries({ ...BASE, 'scripts/x.js': '// code\n' })) put(layer, `${cpiCopy}/${f}`, v)
  t.alike(additionalCode(['test-org/cpi-z'], { 'test-org/cpi-z': base }, { repoOf: () => clone, cpi, list }), [{ repo: 'test-org/cpi-z', code: ['scripts/x.js'] }], 'CPI\'s code not allowed, its base asked')
  t.exception(() => additionalCode(['test-org/cpi-z'], bases, { repoOf: () => clone, cpi, list }), /test-org\/cpi-z: no base in workspace\/bases\.json/, 'CPI\'s base asked, none')
  rmSync(join(layer, cpiCopy), { recursive: true, force: true })
  t.alike(additionalCode([repo], bases, { cpi }), [{ repo, code: ['index.js', 'lib/more.js', 'package.json'] }], 'the base repository the clone in sources/code/, the list CPI\'s')
  t.exception(() => additionalCode(['pkg-org/base-docs-w'], bases, { repoOf: () => clone, cpi, list }), /pkg-org\/base-docs-w: no base in workspace\/bases\.json/, 'no base')
}))

test('baseRepo: the clone in sources/code/, a missing commit fetched; one not cloned thrown', (t) => {
  put(work, 'later.md', '# later\n')
  git(work, 'add', '-A')
  git(work, 'commit', '-q', '-m', 'later')
  git(work, 'push', '-q', 'origin', 'main')
  const later = git(work, 'rev-parse', 'HEAD')
  t.is(baseRepo(repo, later, cpi), clone, 'the clone')
  t.is(git(clone, 'cat-file', '-t', later), 'commit', 'the commit fetched there')
  t.is(git(clone, 'rev-parse', 'HEAD'), base, 'its checkout as it was')
  t.exception(() => baseRepo('test-org/cpi-z', git(cpi, 'rev-parse', 'HEAD'), cpi), /test-org\/cpi-z: not in sources\/code\//, 'CPI: not its own checkout, none in sources/code/')
  t.exception(() => baseRepo('pkg-org/none', base, cpi), /pkg-org\/none: not in sources\/code\//, 'not cloned')
  t.exception(() => baseRepo(repo, '0123456789012345678901234567890123456789', cpi), /pkg-org\/base-docs-z/, 'a commit not there thrown')
})

hook('removed after', () => rmSync(root, { recursive: true, force: true }))
