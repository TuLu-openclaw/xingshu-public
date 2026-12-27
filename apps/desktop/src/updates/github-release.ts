/** Update discovery is disabled for XingShu builds; only bundled content is used. */
import { Provider, type ProviderRuntimeOptions } from 'electron-updater/out/providers/Provider.js'
import type { CustomPublishOptions, UpdateInfo } from 'builder-util-runtime'
import type { AppUpdater, ResolvedUpdateFileInfo } from 'electron-updater'

export function installerUpdateInfo(_document: unknown, _installedVersion: string,
  _platform: ProviderRuntimeOptions['platform'], _arch: string): UpdateInfo {
  throw new Error('desktop update: update discovery is disabled in this build')
}

export function feedUpdateInfo(_document: unknown, _installedVersion: string,
  _platform: ProviderRuntimeOptions['platform'], _arch: string): UpdateInfo | undefined {
  return undefined
}

export class GithubInstallerProvider extends Provider<UpdateInfo> {
  constructor(_options: CustomPublishOptions, _updater: AppUpdater, runtime: ProviderRuntimeOptions) {
    super({ ...runtime, isUseMultipleRangeRequest: false })
  }
  override async getLatestVersion(): Promise<UpdateInfo> {
    throw new Error('desktop update: update discovery is disabled in this build')
  }
  override resolveFiles(info: UpdateInfo): ResolvedUpdateFileInfo[] {
    return info.files.map(file => ({ url: new URL(file.url), info: file }))
  }
}
