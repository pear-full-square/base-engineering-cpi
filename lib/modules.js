// Two folders compared as is (a module's copies, test.js; a carried module
// against its repository, push.js, update.js, integrate.js; a workspace
// package against its main, integrate.js): CPI's own walk and filter,
// reading into the repositories as they are, what is not the repository's
// left out (haiccing/base-docs-package, "Modules"): node_modules and .git
// anywhere, what a run leaves at a module's top, a record/ or a log.
// The one file comparison:
//   differing(a, b) -> [path, ...], sorted: each file in one folder and not
//     the other, or in both and not equal (its link's text, its exec bit
//     or, a file's, its bytes)
//   same(a, b) -> none differing
import { readFileSync, readdirSync, lstatSync, readlinkSync, existsSync } from 'bare-fs'

// Not the repository's ((relative path, base name) -> whether).
const skip = (r, base) => base === 'node_modules' || base === '.git' || r === 'record' || r === 'log'

// Every file under a folder (relative paths, sorted), with its kind: a
// link's text, a file's exec bit.
function walk (root) {
  const out = []
  const visit = rel => {
    for (const name of readdirSync(rel ? `${root}/${rel}` : root).sort()) {
      const r = rel ? `${rel}/${name}` : name
      if (skip(r, name)) continue
      const st = lstatSync(`${root}/${r}`)
      if (st.isSymbolicLink()) out.push({ path: r, link: readlinkSync(`${root}/${r}`) })
      else if (st.isDirectory()) visit(r)
      else out.push({ path: r, exec: (st.mode & 0o111) !== 0 })
    }
  }
  if (existsSync(root)) visit('')
  return out
}

export function differing (a, b) {
  const files = d => new Map(walk(d).map(f => [f.path, f]))
  const x = files(a)
  const y = files(b)
  return [...new Set([...x.keys(), ...y.keys()])].sort().filter(p => {
    const f = x.get(p)
    const g = y.get(p)
    return !(f && g && f.link === g.link && f.exec === g.exec && (f.link !== undefined || readFileSync(`${a}/${p}`).equals(readFileSync(`${b}/${p}`))))
  })
}

export const same = (a, b) => differing(a, b).length === 0
