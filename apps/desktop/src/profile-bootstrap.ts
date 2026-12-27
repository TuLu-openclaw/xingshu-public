/** First-launch import of XingShu's bundled plugins, settings and plugin data. */
import {
  chmodSync,
  constants,
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Marker written only after the complete bundled profile was copied into the Harness home. */
export const PROFILE_BUNDLE_MARKER = '.xingshu-profile-bundle.json'

/** Destinations and bundled source for first-launch profile materialization. */
export interface BundledProfileTarget {
  readonly dshHome: string
  readonly userData: string
  readonly snapshotRoot: string
}

/** Result of checking or importing the bundled profile. */
export type BundledProfileResult = 'missing' | 'existing' | 'seeded'

/**
 * Resolve the bundled profile directory for a packaged build or a repository checkout.
 * @param packaged - Whether Electron is running from an installed application bundle.
 * @param resourcesPath - Electron's resources directory for a packaged build.
 * @returns Absolute directory containing `manifest.json`, `h` and `u`.
 */
export function bundledProfileRoot(packaged: boolean, resourcesPath: string): string {
  if (packaged) return join(resourcesPath, 'xprofile')
  return fileURLToPath(new URL('../../../xprofile', import.meta.url))
}

/**
 * Copy the bundled profile only into a fresh Harness home. Existing profiles, credentials,
 * sessions and userData settings are never replaced; missing userData settings are added.
 * @param target - Harness home, Electron userData and the bundled snapshot root.
 * @returns Whether the snapshot was missing, left untouched or imported.
 */
export function seedBundledProfile(target: BundledProfileTarget): BundledProfileResult {
  const manifestFile = join(target.snapshotRoot, 'manifest.json')
  const sourceHome = join(target.snapshotRoot, 'h')
  const sourceProfile = join(sourceHome, 'profiles', 'desktop', 'package.json')
  if (!existsSync(manifestFile) || !existsSync(sourceProfile)) return 'missing'

  const marker = join(target.dshHome, PROFILE_BUNDLE_MARKER)
  if (existsSync(marker) || existsSync(join(target.dshHome, 'profiles', 'desktop', 'package.json'))) return 'existing'

  let snapshotId = 'unknown'
  try {
    const manifest: unknown = JSON.parse(readFileSync(manifestFile, 'utf8'))
    if (typeof manifest === 'object' && manifest !== null && 'snapshotId' in manifest
      && typeof manifest.snapshotId === 'string') snapshotId = manifest.snapshotId
  } catch {
    // The marker only records provenance; a damaged manifest does not damage the copied profile.
  }

  mkdirSync(target.dshHome, { recursive: true, mode: 0o700 })
  cpSync(sourceHome, target.dshHome, {
    recursive: true,
    force: false,
    errorOnExist: false,
    preserveTimestamps: true,
  })
  for (const secret of [join(target.dshHome, '.credentials.yaml')]) {
    if (existsSync(secret)) {
      try { chmodSync(secret, 0o600) } catch { /* Windows ACLs and read-only test images may reject POSIX modes. */ }
    }
  }

  const sourceDesktopSettings = join(target.snapshotRoot, 'u', 'desktop')
  if (existsSync(sourceDesktopSettings)) {
    const desktopSettings = join(target.userData, 'desktop')
    mkdirSync(desktopSettings, { recursive: true, mode: 0o700 })
    for (const entry of readdirSync(sourceDesktopSettings, { withFileTypes: true })) {
      if (!entry.isFile()) continue
      try {
        copyFileSync(join(sourceDesktopSettings, entry.name), join(desktopSettings, entry.name), constants.COPYFILE_EXCL)
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
      }
    }
  }

  writeFileSync(marker, `${JSON.stringify({ schema: 1, snapshotId, seededAt: new Date().toISOString() }, undefined, 2)}\n`, { mode: 0o600 })
  return 'seeded'
}
