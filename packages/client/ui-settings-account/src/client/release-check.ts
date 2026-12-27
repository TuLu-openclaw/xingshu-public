/** Release polling is disabled in XingShu builds. */
import type { ReleaseNotice } from './release-status.ts'

/**
 * Report that this build has no public release channel. No network request is made.
 * @param _fetcher - Unused transport retained for API compatibility.
 * @param _current - Unused running product version.
 * @param _options - Unused caller cancellation and timeout settings.
 * @returns An offline notice for any legacy caller.
 */
export async function checkRelease(_fetcher: typeof fetch, _current: string, _options: {
  signal: AbortSignal
  timeoutMs: number
  manual?: boolean
}): Promise<ReleaseNotice> {
  return { phase: 'offline', message: 'update-checks-disabled' }
}
