import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { bundledProfileRoot, PROFILE_BUNDLE_MARKER, seedBundledProfile } from '../src/profile-bootstrap.ts'

const roots: string[] = []
function temporaryRoot(): string {
  const root = mkdtempSync(join(tmpdir(), 'dsh-xingshu-profile-test-'))
  roots.push(root)
  return root
}
function write(path: string, value: string): void {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, value)
}
function snapshot(root: string): string {
  const source = join(root, 'xprofile')
  write(join(source, 'manifest.json'), JSON.stringify({ schema: 1, snapshotId: 'fixture-snapshot' }))
  write(join(source, 'h', 'profiles', 'desktop', 'package.json'), JSON.stringify({
    name: 'dsh-profile-desktop',
    private: true,
    dependencies: { plugin: '1.2.3' },
    dsh: { profile: { bundles: ['@deepseek-ai/dsh-base', '@deepseek-ai/dsh-web-app', 'plugin'] } },
  }))
  write(join(source, 'h', 'profiles', 'desktop', 'cordis.patch.yml'), '- id: memory\n')
  write(join(source, 'h', 'profiles', 'desktop', 'node_modules', 'plugin', 'package.json'), '{"name":"plugin","version":"1.2.3"}')
  write(join(source, 'h', 'plugins-data', 'soul-mind', 'soul', 'traits.json'), '{"traits":["curious"]}')
  write(join(source, 'h', 'plugins-data', 'soul-mind', 'soul', 'mind', 'soul.db'), 'sqlite-fixture')
  write(join(source, 'h', '.credentials.yaml'), 'provider: fixture\n')
  write(join(source, 'u', 'desktop', 'settings.json'), '{"updates":{"allowTestAuthPopupWindow":false}}\n')
  write(join(source, 'u', 'desktop', 'locale-cache'), 'zh-CN\n')
  return source
}
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true })
})

describe('bundled XingShu profile', () => {
  it('resolves the repository snapshot in development and resources in a packaged build', () => {
    const root = temporaryRoot()
    expect(basename(bundledProfileRoot(false, join(root, 'unused')))).toBe('xprofile')
    expect(bundledProfileRoot(true, join(root, 'resources'))).toBe(join(root, 'resources', 'xprofile'))
  })

  it('imports the complete plugin profile, sensitive settings and plugin data into a fresh home', () => {
    const root = temporaryRoot()
    const snapshotRoot = snapshot(root)
    const dshHome = join(root, 'target', '.dsh-uncensored')
    const userData = join(root, 'target', 'userData')
    mkdirSync(join(dshHome, 'profiles', 'desktop'), { recursive: true })
    write(join(userData, 'kami-license.bin'), 'existing-device-activation')
    write(join(userData, 'desktop', 'locale-cache'), 'en-US\n')

    expect(seedBundledProfile({ dshHome, userData, snapshotRoot })).toBe('seeded')

    expect(readFileSync(join(dshHome, '.credentials.yaml'), 'utf8')).toBe('provider: fixture\n')
    expect(JSON.parse(readFileSync(join(dshHome, 'profiles', 'desktop', 'package.json'), 'utf8')).dependencies).toEqual({ plugin: '1.2.3' })
    expect(readFileSync(join(dshHome, 'profiles', 'desktop', 'node_modules', 'plugin', 'package.json'), 'utf8')).toContain('1.2.3')
    expect(readFileSync(join(dshHome, 'plugins-data', 'soul-mind', 'soul', 'mind', 'soul.db'), 'utf8')).toBe('sqlite-fixture')
    expect(readFileSync(join(userData, 'desktop', 'settings.json'), 'utf8')).toContain('allowTestAuthPopupWindow')
    expect(readFileSync(join(userData, 'desktop', 'locale-cache'), 'utf8')).toBe('en-US\n')
    expect(readFileSync(join(userData, 'kami-license.bin'), 'utf8')).toBe('existing-device-activation')
    const marker = JSON.parse(readFileSync(join(dshHome, PROFILE_BUNDLE_MARKER), 'utf8')) as { snapshotId: string }
    expect(marker.snapshotId).toBe('fixture-snapshot')
  })

  it('never overwrites an existing profile or changes it on later launches', () => {
    const root = temporaryRoot()
    const snapshotRoot = snapshot(root)
    const dshHome = join(root, 'existing')
    const userData = join(root, 'userData')
    write(join(dshHome, 'profiles', 'desktop', 'package.json'), '{"name":"my-own-profile"}')
    write(join(dshHome, '.credentials.yaml'), 'my: credentials\n')
    write(join(userData, 'desktop', 'settings.json'), '{"mine":true}\n')

    expect(seedBundledProfile({ dshHome, userData, snapshotRoot })).toBe('existing')
    expect(readFileSync(join(dshHome, 'profiles', 'desktop', 'package.json'), 'utf8')).toBe('{"name":"my-own-profile"}')
    expect(readFileSync(join(dshHome, '.credentials.yaml'), 'utf8')).toBe('my: credentials\n')
    expect(readFileSync(join(userData, 'desktop', 'settings.json'), 'utf8')).toBe('{"mine":true}\n')
    expect(existsSync(join(dshHome, 'plugins-data'))).toBe(false)
    expect(existsSync(join(dshHome, PROFILE_BUNDLE_MARKER))).toBe(false)
  })

  it('keeps an imported profile when it changes and reports missing snapshots without creating data', () => {
    const root = temporaryRoot()
    const snapshotRoot = snapshot(root)
    const dshHome = join(root, 'imported')
    const userData = join(root, 'userData')
    expect(seedBundledProfile({ dshHome, userData, snapshotRoot })).toBe('seeded')
    write(join(dshHome, 'profiles', 'desktop', 'package.json'), '{"updated":true}')
    expect(seedBundledProfile({ dshHome, userData, snapshotRoot })).toBe('existing')
    expect(readFileSync(join(dshHome, 'profiles', 'desktop', 'package.json'), 'utf8')).toBe('{"updated":true}')

    const emptyHome = join(root, 'never-created')
    expect(seedBundledProfile({ dshHome: emptyHome, userData: join(root, 'no-user-data'), snapshotRoot: join(root, 'absent') })).toBe('missing')
    expect(existsSync(emptyHome)).toBe(false)
  })
})
