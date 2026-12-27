/** IPC names shared by the XingShu activation gate and its sandboxed preload. */
export const KAMI_IPC = {
  activate: 'xingshu:kami:activate',
  initialState: 'xingshu:kami:initial',
  close: 'xingshu:kami:close',
} as const

/** Credentials the gate renderer needs before the first render. */
export interface KamiGateInitialState {
  savedKey: string
  message: string
}

/** Result of one activation attempt, safe to send to the gate renderer. */
export type KamiActivateResult = { ok: true } | { ok: false; message: string }
