// lib/signoff.js: writeSignoff on a package.json (a key written, its
// layout kept, null; no signoff, or no such key, thrown, nothing written);
// pushSignoff on local's ground (a scratch tree, a stand-in CPI in it, a
// package's copy, its origin a bare repository; never GitHub): a dry run
// committed then the copy back, its origin untouched; the run pushed;
// again, the value there, nothing. Removed after.
import test, { hook } from 'brittle'
import { readFileSync, rmSync } from 'bare-fs'
import { join } from 'bare-path'
import { writeSignoff, pushSignoff } from '../../index.js'
import { put, scratch, git, repository, cpiCheckout } from '../stand-in.js'

const dir = scratch('cpi-signoff-test-')
const PJ = '{\n  "name": "base-z",\n  "signoff": {\n    "package": null,\n    "integration": { "date": "2026-01-01", "commit": "a" },\n    "regression": null\n  },\n  "status": "active"\n}\n'

test('writeSignoff: a key written, the layout kept; null; no signoff or no key thrown', (t) => {
  const f = join(dir, 'package.json')
  put(dir, 'package.json', PJ)
  writeSignoff(f, 'package', { date: '2026-12-16', commit: 'abc' })
  t.is(readFileSync(f, 'utf8'), PJ.replace('"package": null', '"package": { "date": "2026-12-16", "commit": "abc" }'), 'written, the rest as it was')
  writeSignoff(f, 'integration', null)
  t.ok(readFileSync(f, 'utf8').includes('"integration": null,'), 'null')
  put(dir, 'none.json', '{ "name": "x" }\n')
  t.exception(() => writeSignoff(join(dir, 'none.json'), 'package', null), /none\.json: no signoff/)
  t.exception(() => writeSignoff(f, 'other', null), /package\.json: no signoff\.other/)
})

test('pushSignoff: a dry run committed, the copy back; pushed; again, nothing', (t) => {
  const origins = join(dir, 'origins')
  const tree = join(dir, 'tree')
  const cpi = cpiCheckout(join(tree, 'test-org', 'cpi-z'), origins)
  const repo = 'pkg-org/base-z'
  const base = repository(join(dir, 'work'), origins, repo, { 'package.json': PJ })
  const copy = join(tree, repo)
  git(dir, 'clone', '-q', join(origins, `${repo}.git`), copy)
  git(copy, 'config', 'user.name', 't')
  git(copy, 'config', 'user.email', 't@example.invalid')
  const remote = () => git(copy, 'ls-remote', 'origin', 'main').split(/\s/)[0]
  const value = { date: '2026-12-16', commit: 'abc' }
  const dry = pushSignoff({ repo, key: 'package', value, message: 'signed off', dry: true, cpi })
  t.ok(dry && dry !== base, 'a dry run: its commit')
  t.alike([git(copy, 'rev-parse', 'HEAD'), remote()], [base, base], 'the copy back, its origin untouched')
  const made = pushSignoff({ repo, key: 'package', value, message: 'signed off', dry: false, cpi })
  t.alike([remote(), git(copy, 'log', '-1', '--format=%s')], [made, 'signed off'], 'pushed')
  t.is(pushSignoff({ repo, key: 'package', value, message: 'signed off', dry: false, cpi }), null, 'again, the value there: nothing')
})

hook('removed after', () => rmSync(dir, { recursive: true, force: true }))
