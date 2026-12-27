/** Installed-build update status. Public release discovery is disabled in XingShu. */
export type ReleasePhase = 'checking' | 'latest' | 'available' | 'unpublished' | 'failed' | 'offline'
export type ReleaseSeverity = 'patch' | 'minor' | 'major'
export interface ReleaseRecord { readonly version: string; readonly prerelease: boolean; readonly url: string }
export interface ReleaseNotice {
  readonly phase: ReleasePhase
  readonly severity?: ReleaseSeverity
  readonly version?: string
  readonly url?: string
  readonly message?: string
  readonly retryAt?: number
}
export const FORK_RELEASES_URL = 'https://xingshu.invalid/'
export function assertForkReleaseUrl(_url: string): void {
  throw new Error('update discovery is disabled in this build')
}
export function classifyReleases(_current: string, _releases: readonly ReleaseRecord[]): ReleaseNotice {
  return { phase: 'offline', message: 'update-checks-disabled' }
}
export async function loadForkRelease(
  _fetchImpl: typeof fetch, _current: string, _options: { signal?: AbortSignal; timeoutMs: number },
): Promise<ReleaseNotice> {
  return { phase: 'offline', message: 'update-checks-disabled' }
}
