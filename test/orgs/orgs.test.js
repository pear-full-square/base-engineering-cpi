// lib/orgs.js: the organisations by role, from a stand-in CPI's orgs.json (a
// folder with the list alone, never CPI's own): each role's organisations
// in the list's order; a list not there, not JSON, or not of the form
// refused, said. Removed after.
import test, { hook } from 'brittle'
import { rmSync } from 'bare-fs'
import { ORGS, ROLES, readOrgs, orgsWith } from '../../index.js'
import { put, scratch } from '../stand-in.js'

const LIST = {
  haiccing: { role: 'packages' },
  splectral: { role: 'packages' },
  'pear-full-square': { role: 'modules' },
  'bare-for-pear': { role: 'third-party' }
}

const dirs = []
function cpi (text) {
  const dir = scratch('cpi-orgs-')
  dirs.push(dir)
  if (text !== undefined) put(dir, ORGS, typeof text === 'string' ? text : JSON.stringify(text, null, 2))
  return dir
}

test('orgsWith: each role\'s organisations, in the list\'s order; readOrgs: the list as written', (t) => {
  const dir = cpi(LIST)
  t.alike(ROLES, ['packages', 'modules', 'third-party'])
  t.alike(orgsWith(dir, 'packages'), ['haiccing', 'splectral'], 'the packages and their releases')
  t.alike(orgsWith(dir, 'modules'), ['pear-full-square'])
  t.alike(orgsWith(dir, 'third-party'), ['bare-for-pear'], 'the third-party forks')
  t.alike(readOrgs(dir), LIST)
  t.alike(orgsWith(cpi({ haiccing: { role: 'packages' } }), 'modules'), [], 'a role with no organisation, none')
})

test('readOrgs: a list not there, not JSON, or not of the form refused, said', (t) => {
  t.exception(() => readOrgs(cpi()), /no orgs\.json/, 'not there')
  t.exception(() => orgsWith(cpi(), 'packages'), /no orgs\.json/, 'not there, by role')
  t.exception(() => readOrgs(cpi('{ "haiccing": ')), /orgs\.json: not JSON/)
  t.exception(() => readOrgs(cpi('["haiccing"]')), /not an object of organisations/)
  t.exception(() => readOrgs(cpi('null')), /not an object of organisations/)
  t.exception(() => readOrgs(cpi({ Haiccing: { role: 'packages' } })), /Haiccing: not an organisation's name/)
  t.exception(() => readOrgs(cpi({ haiccing: 'packages' })), /haiccing: not \{ "role": \.\.\. \}/, 'a role not in its object')
  t.exception(() => readOrgs(cpi({ haiccing: { role: 'packages', name: 'x' } })), /haiccing: not \{ "role": \.\.\. \}/, 'more than its role')
  t.exception(() => readOrgs(cpi({ haiccing: {} })), /haiccing: not \{ "role": \.\.\. \}/, 'no role')
  t.exception(() => readOrgs(cpi({ haiccing: { role: 'releases' } })), /haiccing: role releases, not one of packages, modules, third-party/)
})

hook('removed after', () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }) })
