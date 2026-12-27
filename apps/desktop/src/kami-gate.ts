/**
 * Native activation gate for XingShu.
 *
 * The gate runs in the main process before normal desktop initialization.
 * Secrets, validation, and persistence live here; the renderer is a plain,
 * sandboxed form that can only ask the main process to verify a card.
 */
import { app, BrowserWindow, ipcMain, safeStorage, type IpcMainInvokeEvent } from 'electron'
import { randomUUID } from 'node:crypto'
import { chmod, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { KAMI_IPC, type KamiActivateResult, type KamiGateInitialState } from './kami-ipc.ts'
import { normalizeKami, verifyKami } from './kami.ts'

interface PersistedKami {
  version: 1
  protected: boolean
  value: string
}

interface PersistedDevice {
  version: 1
  markcode: string
}

function kamiStorePath(directory: string): string {
  return join(directory, 'xingshu-kami.json')
}

function deviceStorePath(directory: string): string {
  return join(directory, 'xingshu-device.json')
}

async function writePrivateJson(path: string, value: unknown): Promise<void> {
  await mkdir(dirname(path), { recursive: true })
  const temporary = `${path}.${process.pid}.${randomUUID()}.tmp`
  await writeFile(temporary, JSON.stringify(value), { encoding: 'utf8', mode: 0o600 })
  await rename(temporary, path)
  await chmod(path, 0o600).catch(() => undefined)
}

async function loadSavedKami(directory: string): Promise<string | undefined> {
  let parsed: unknown
  try {
    parsed = JSON.parse(await readFile(kamiStorePath(directory), 'utf8')) as unknown
  } catch {
    return undefined
  }
  if (typeof parsed !== 'object' || parsed === null || !('version' in parsed) || parsed.version !== 1
    || !('protected' in parsed) || typeof parsed.protected !== 'boolean' || !('value' in parsed) || typeof parsed.value !== 'string') {
    return undefined
  }
  try {
    const stored = parsed as unknown as PersistedKami
    if (stored.protected) {
      if (!safeStorage.isEncryptionAvailable()) return undefined
      return safeStorage.decryptString(Buffer.from(stored.value, 'base64'))
    }
    return Buffer.from(stored.value, 'base64').toString('utf8')
  } catch {
    return undefined
  }
}

async function saveKami(directory: string, key: string): Promise<void> {
  let record: PersistedKami
  if (safeStorage.isEncryptionAvailable()) {
    record = { version: 1, protected: true, value: safeStorage.encryptString(key).toString('base64') }
  } else {
    // Some Linux desktops expose no keyring. Keep the key usable with a
    // user-only file instead of silently dropping activation on restart.
    record = { version: 1, protected: false, value: Buffer.from(key, 'utf8').toString('base64') }
  }
  await writePrivateJson(kamiStorePath(directory), record)
}

/** Generate a stable, non-personal device marker and persist it before first use. */
async function loadOrCreateMarkcode(directory: string): Promise<string> {
  try {
    const parsed = JSON.parse(await readFile(deviceStorePath(directory), 'utf8')) as unknown
    if (typeof parsed === 'object' && parsed !== null && 'version' in parsed && parsed.version === 1
      && 'markcode' in parsed && typeof parsed.markcode === 'string' && /^[0-9a-z-]{8,80}$/u.test(parsed.markcode)) {
      return parsed.markcode
    }
  } catch {
    // First launch, or an unusable marker that will be replaced below.
  }
  const marker = `xs-${randomUUID()}`
  const record: PersistedDevice = { version: 1, markcode: marker }
  await writePrivateJson(deviceStorePath(directory), record)
  return marker
}

interface GateOptions {
  directory: string
  markcode: string
  savedKey: string
  initialMessage: string
}

function openKamiGate(options: GateOptions): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    const parent = BrowserWindow.getAllWindows()[0]
    const window = new BrowserWindow({
      width: 500,
      height: 640,
      useContentSize: true,
      show: false,
      frame: false,
      transparent: false,
      resizable: false,
      maximizable: false,
      fullscreenable: false,
      center: true,
      title: '星枢 · 卡密验证',
      backgroundColor: '#08101c',
      ...(parent === undefined || parent.isDestroyed() ? {} : { parent }),
      webPreferences: {
        preload: fileURLToPath(new URL('./preload-kami.cjs', import.meta.url)),
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true,
        webSecurity: true,
        devTools: !app.isPackaged,
      },
    })
    let settled = false
    let activating = false
    const settle = (allowed: boolean): void => {
      if (settled) return
      settled = true
      resolve(allowed)
    }
    const assertSender = (event: IpcMainInvokeEvent): void => {
      if (settled || event.sender !== window.webContents || event.senderFrame !== window.webContents.mainFrame) {
        throw new Error('xingshu activation gate: rejected an action from an unowned frame')
      }
    }
    ipcMain.removeHandler(KAMI_IPC.initialState)
    ipcMain.removeHandler(KAMI_IPC.activate)
    ipcMain.removeHandler(KAMI_IPC.close)
    ipcMain.handle(KAMI_IPC.initialState, (event): KamiGateInitialState => {
      assertSender(event)
      return { savedKey: options.savedKey, message: options.initialMessage }
    })
    ipcMain.handle(KAMI_IPC.activate, async (event, value: unknown): Promise<KamiActivateResult> => {
      assertSender(event)
      if (activating) return { ok: false, message: '正在验证，请稍候' }
      if (typeof value !== 'string') return { ok: false, message: '请输入卡密' }
      const normalized = normalizeKami(value)
      if (!normalized.ok) return { ok: false, message: normalized.message }
      activating = true
      try {
        const result = await verifyKami(normalized.key, { markcode: options.markcode })
        if (settled || window.isDestroyed()) return { ok: false, message: '验证窗口已关闭' }
        if (!result.ok) return { ok: false, message: result.message }
        await saveKami(options.directory, normalized.key).catch(() => {
          console.warn('xingshu activation: verified card could not be persisted; continuing for this session')
        })
        settle(true)
        setImmediate(() => { if (!window.isDestroyed()) window.close() })
        return { ok: true }
      } finally {
        activating = false
      }
    })
    ipcMain.handle(KAMI_IPC.close, (event): void => {
      assertSender(event)
      if (!window.isDestroyed()) window.close()
    })
    const dispose = (): void => {
      ipcMain.removeHandler(KAMI_IPC.initialState)
      ipcMain.removeHandler(KAMI_IPC.activate)
      ipcMain.removeHandler(KAMI_IPC.close)
    }
    window.once('closed', () => {
      dispose()
      settle(false)
    })
    window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    window.webContents.on('will-navigate', (event) => { event.preventDefault() })
    window.once('ready-to-show', () => { if (!window.isDestroyed()) window.show() })
    void window.loadFile(join(app.getAppPath(), 'renderer', 'kami.html')).catch((error: unknown) => {
      console.error('xingshu activation: failed to load the gate renderer', error)
      dispose()
      if (!window.isDestroyed()) window.destroy()
      settle(false)
    })
  })
}

/**
 * Check a remembered card automatically, or show the activation window.
 * Only a server-accepted (code 200) card, or a successful activation in this
 * call, allows desktop initialization to continue.
 * @returns true when the user has a valid activation for this launch.
 */
export async function requireKamiActivation(): Promise<boolean> {
  const directory = app.getPath('userData')
  const markcode = await loadOrCreateMarkcode(directory)
  let saved = await loadSavedKami(directory)
  let initialMessage = ''
  if (saved !== undefined) {
    const remembered = await verifyKami(saved, { markcode })
    if (remembered.ok) return true
    if (remembered.kind === 'rejected') {
      saved = undefined
      await rm(kamiStorePath(directory), { force: true }).catch(() => undefined)
    }
    initialMessage = remembered.kind === 'rejected'
      ? `${remembered.message}，请重新输入`
      : remembered.message
  }
  return openKamiGate({
    directory,
    markcode,
    savedKey: saved ?? '',
    initialMessage,
  })
}
