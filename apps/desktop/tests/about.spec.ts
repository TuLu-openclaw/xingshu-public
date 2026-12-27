import { afterEach, expect, it, vi } from 'vitest'
import { desktopAboutDetails } from '../src/about.ts'
import { en, zh } from '../src/locale.ts'

afterEach(() => { vi.unstubAllEnvs() })

it.each([[en, 'Not recorded'], [zh, '未记录']] as const)('presents only the XingShu version and license without source identities', (messages, unknown) => {
  vi.stubEnv('DSH_CLIENT_UPSTREAM_COMMIT', '9c2670d3bce5275e0d1610272958121af87787bb')
  const result = desktopAboutDetails({
    dshUncensored: { version: '1.0.0', upstreamVersion: '0.2.1', upstreamCommit: '3f321d32bfe382212a8ed8785c1d47a5a300aa23', author: 'WaterRun' },
    dshBuildCommit: 'abcd123', dshBuildDate: '2026-10-23T08:00:00Z',
  }, '0.2.1', messages)
  expect(result).toBe('星枢 1.0.0\nGPL-3.0-or-later')
  for (const hidden of ['WaterRun', 'github.com', 'Uncensored', '3f321d32', 'abcd123', '2026-10-23']) {
    expect(result).not.toContain(hidden)
  }
  vi.stubEnv('DSH_CLIENT_FORK_VERSION', '')
  expect(desktopAboutDetails({}, '', messages)).toBe(`星枢 ${unknown}\nGPL-3.0-or-later`)
})

it('uses the sealed calendar build instead of the manifest baseline or ambient version', () => {
  vi.stubEnv('DSH_CLIENT_FORK_VERSION', '9.9.9')
  const result = desktopAboutDetails({ dshDisplayVersion: '2026.12.28.0', dshUncensored: { version: '2026.1114.1', upstreamVersion: '0.2.2-rc.3' } }, '2026.1114.2', zh)
  expect(result).toBe('星枢 2026.12.28.0\nGPL-3.0-or-later')
  expect(result).not.toContain('2026.1114.1')
  expect(result).not.toContain('DeepSeek Harness')
})

it('uses the manifest fork version when no calendar build is sealed', () => {
  const result = desktopAboutDetails({ dshUncensored: { version: '2026.1228.1' } }, '0.2.1', en)
  expect(result).toBe('星枢 2026.12.28.1\nGPL-3.0-or-later')
})

it('ignores inherited author, REA, payload and Seep source metadata before the renderer is ready', () => {
  const result = desktopAboutDetails({ dshBuildTime: '2026-11-02T07:00:00Z', dshUncensored: {
    version: '0.1.0', upstreamVersion: '0.2.2-alpha.2', author: 'WaterRun',
    rea: { version: '6.8.0', commit: '160d821ac9a0', repository: 'https://github.com/morluto/rea' },
    kuna: { version: '1.1000', license: 'Apache-2.0' },
    payloads: { count: 24, commit: '22a2a5f0a3016efd5ecf83d77512d5db2d01ce0a', repository: 'https://github.com/swisskyrepo/PayloadsAllTheThings' },
    seep: { commit: '8d28320793ed566b04634259217769cb9d5945de', repository: 'https://github.com/angusdevgo/Seep-Reverse-Lab' },
  } }, '0.1.0', zh)
  expect(result).toBe('星枢 0.1.0\nGPL-3.0-or-later')
  for (const text of ['WaterRun', 'REA', 'Kuna', 'Payloads', 'Seep', 'github.com', '160d821ac9a0']) {
    expect(result).not.toContain(text)
  }
})
