// The organisations of the account CPI's sources come from, each with its
// role, read from CPI's orgs.json, at its root: the one source of the
// organisations, orgsWith wherever the handlers mean them, their names
// written nowhere in the code (orgsOf, the folders sources/code/ holds, a
// fact of sources/, never the organisations).
//   ORGS              the list's file, orgs.json, at CPI's root
//   ROLES             the roles: packages (the packages and their
//                     releases), modules, third-party (the third-party forks)
//   readOrgs(cpi)     CPI's list read and checked, CPI's path given:
//                     { <org>: { role } }; thrown, said, when not there, not
//                     JSON, or an organisation's name or role not of the form
//   orgsWith(cpi, role)  the organisations of a role, one of ROLES, in the
//                     list's order: [org, ...]
import { readFileSync, existsSync } from 'bare-fs'
import { join } from 'bare-path'

export const ORGS = 'orgs.json'
export const ROLES = ['packages', 'modules', 'third-party']
const NAME = /^[a-z0-9][a-z0-9-]*$/

export function readOrgs (cpi) {
  const file = join(cpi, ORGS)
  if (!existsSync(file)) throw new Error(`${cpi}: no ${ORGS}`)
  let orgs
  try {
    orgs = JSON.parse(readFileSync(file, 'utf8'))
  } catch (e) {
    throw new Error(`${file}: not JSON (${e.message})`, { cause: e })
  }
  if (orgs === null || typeof orgs !== 'object' || Array.isArray(orgs)) throw new Error(`${file}: not an object of organisations`)
  for (const [org, v] of Object.entries(orgs)) {
    if (!NAME.test(org)) throw new Error(`${file}: ${org}: not an organisation's name`)
    if (v === null || typeof v !== 'object' || Array.isArray(v) || Object.keys(v).join() !== 'role') throw new Error(`${file}: ${org}: not { "role": ... }`)
    if (!ROLES.includes(v.role)) throw new Error(`${file}: ${org}: role ${v.role}, not one of ${ROLES.join(', ')}`)
  }
  return orgs
}

export function orgsWith (cpi, role) {
  return Object.entries(readOrgs(cpi)).filter(([, v]) => v.role === role).map(([org]) => org)
}
