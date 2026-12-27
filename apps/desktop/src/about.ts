/** Display metadata sealed into the installed application's manifest. */
import { displayProductVersion } from '@deepseek-ai/dsh-product-version'
import type { DesktopMessages } from './locale.ts'
import { formatDesktopMessage } from './locale.ts'

/**
 * Format distribution and source identity without guessing missing metadata.
 * @param manifest - Parsed installed package metadata.
 * @param version - Installed Desktop shell version.
 * @param messages - Active Desktop dictionary.
 * @returns Localized about-dialog details.
 */
export function desktopAboutDetails(manifest: unknown, version: string, messages: DesktopMessages): string {
  const record = typeof manifest === 'object' && manifest !== null ? manifest as Record<string, unknown> : {}
  const fork = typeof record.dshUncensored === 'object' && record.dshUncensored !== null
    ? record.dshUncensored as Record<string, unknown> : {}
  const text = (value: unknown) => typeof value === 'string' && value !== '' ? value : messages.aboutUnknown
  return formatDesktopMessage(messages.aboutDetails, {
    fork: displayProductVersion(text(record.dshDisplayVersion ?? fork.version ?? process.env.DSH_CLIENT_FORK_VERSION ?? version)),
    license: 'GPL-3.0-or-later',
  })
}
