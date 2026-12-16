// A package's sign-off: one key of its package.json's signoff written (package,
// integration, regression), the file's layout kept;
// and the same into a package's repository, in local's copy (lib/repos.js,
// CPI's path given), committed and pushed.
//   writeSignoff(file, key, value): thrown, said, where the file has no
//     signoff or no such key
//   pushSignoff({ repo, key, value, message, dry, cpi }) -> the commit made,
//     or null when the value was there already; pushed unless dry (then the
//     copy back to origin/main)
import { readFileSync, writeFileSync } from 'bare-fs'
import { run } from './run.js'
import { cpiOf } from './cpi.js'
import { copyOf, pushCopy, resetCopy } from './repos.js'

export function writeSignoff (file, key, value) {
  const text = readFileSync(file, 'utf8')
  const at = text.search(/"signoff":\s*\{/)
  if (at < 0) throw new Error(`${file}: no signoff`)
  const head = text.slice(0, at)
  const tail = text.slice(at)
  const re = new RegExp(`("${key}":\\s*)(\\{[^}]*\\}|null)`)
  if (!re.test(tail)) throw new Error(`${file}: no signoff.${key}`)
  const line = value === null ? 'null' : `{ ${Object.entries(value).map(([k, v]) => `"${k}": ${JSON.stringify(v)}`).join(', ')} }`
  writeFileSync(file, head + tail.replace(re, `$1${line}`))
}

export function pushSignoff ({ repo, key, value, message, dry, cpi = cpiOf() }) {
  const at = copyOf(repo, cpi)
  writeSignoff(`${at}/package.json`, key, value)
  if (!run('git', ['-C', at, 'status', '--porcelain'])) return null
  run('git', ['-C', at, 'commit', '-q', '-am', message])
  const commit = run('git', ['-C', at, 'rev-parse', 'HEAD'])
  if (dry) resetCopy(at); else pushCopy(at)
  return commit
}
