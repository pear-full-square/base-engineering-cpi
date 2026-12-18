// lib/modules.js's differing(a, b) and same(a, b), on two scratch folders,
// a module and its copy: the same, none differing (a file, a nested one, an
// executable, a symlink); what is not the repository's left out
// (node_modules and .git anywhere, a top-level record/ or log), a nested
// record/ or log not; then each difference told, its path differing: a
// file's bytes, one more file (either side), an exec bit, a symlink's
// text, a file where a symlink was; several at once, sorted. Removed after.
import test, { hook } from 'brittle'
import { writeFileSync, rmSync, mkdirSync, chmodSync, symlinkSync } from 'bare-fs'
import { join } from 'bare-path'
import { same, differing } from '../../index.js'
import { scratch } from '../stand-in.js'

const write = (dir, files) => { for (const [p, t] of Object.entries(files)) { mkdirSync(`${dir}/${p}`.slice(0, `${dir}/${p}`.lastIndexOf('/')), { recursive: true }); writeFileSync(`${dir}/${p}`, t) } }
const FILES = { 'index.js': 'export default 1\n', 'lib/a.js': 'export const a = 1\n', 'bin/run.sh': '#!/bin/sh\n' }
const root = scratch('cpi-modules-test-')

test('differing, same: a copy the same; what is not the repository\'s left out; each difference told', (t) => {
  // A module and its copy, built alike.
  const made = d => {
    write(d, FILES)
    chmodSync(`${d}/bin/run.sh`, 0o755)
    symlinkSync('lib/a.js', `${d}/a.js`)
    return d
  }
  const a = made(join(root, 'a'))
  const b = made(join(root, 'b'))
  t.alike([same(a, b), differing(a, b)], [true, []], 'the same')

  // Not the repository's, left out: only in one of them, still the same.
  write(a, { 'node_modules/x/index.js': 'x\n', '.git/HEAD': 'ref\n', 'lib/node_modules/y/index.js': 'y\n', 'lib/.git': 'gitdir: x\n', 'record/r.json': '{}\n', log: 'a run\n' })
  t.alike([same(a, b), differing(a, b)], [true, []], 'node_modules and .git anywhere, a top-level record/ and log left out')
  // A record/ or a log below the top is the module's.
  write(a, { 'lib/log': 'kept\n', 'lib/record/r.json': '{}\n' })
  t.alike([same(a, b), differing(a, b)], [false, ['lib/log', 'lib/record/r.json']], 'a nested log and record/ told')
  rmSync(`${a}/lib/log`)
  rmSync(`${a}/lib/record`, { recursive: true })

  // Each difference told, then put back.
  write(b, { 'lib/a.js': 'export const a = 2\n' })
  t.alike([same(a, b), differing(a, b)], [false, ['lib/a.js']], 'a file\'s bytes')
  write(b, { 'lib/a.js': FILES['lib/a.js'] })
  write(b, { 'lib/b.js': 'export const b = 1\n' })
  t.alike([same(a, b), differing(a, b)], [false, ['lib/b.js']], 'one more file')
  t.alike([same(b, a), differing(b, a)], [false, ['lib/b.js']], 'one more file, the other way')
  // Several at once, sorted.
  write(b, { 'index.js': 'export default 2\n' })
  t.alike(differing(a, b), ['index.js', 'lib/b.js'], 'several, sorted')
  write(b, { 'index.js': FILES['index.js'] })
  rmSync(`${b}/lib/b.js`)
  chmodSync(`${b}/bin/run.sh`, 0o644)
  t.alike([same(a, b), differing(a, b)], [false, ['bin/run.sh']], 'an exec bit')
  chmodSync(`${b}/bin/run.sh`, 0o755)
  rmSync(`${b}/a.js`)
  symlinkSync('index.js', `${b}/a.js`)
  t.alike([same(a, b), differing(a, b)], [false, ['a.js']], 'a symlink\'s text')
  rmSync(`${b}/a.js`)
  write(b, { 'a.js': 'lib/a.js' })
  t.alike([same(a, b), differing(a, b)], [false, ['a.js']], 'a file where a symlink was')
  rmSync(`${b}/a.js`)
  symlinkSync('lib/a.js', `${b}/a.js`)
  t.alike([same(a, b), differing(a, b)], [true, []], 'put back, the same')
})

hook('removed after', () => rmSync(root, { recursive: true, force: true }))
