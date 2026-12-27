/** Narrow, sandbox-safe bridge for the XingShu activation form. */
import { contextBridge, ipcRenderer } from 'electron'
import { KAMI_IPC, type KamiActivateResult, type KamiGateInitialState } from './kami-ipc.ts'

contextBridge.exposeInMainWorld('xingshuKami', {
  initialState: (): Promise<KamiGateInitialState> => ipcRenderer.invoke(KAMI_IPC.initialState) as Promise<KamiGateInitialState>,
  activate: (key: string): Promise<KamiActivateResult> => ipcRenderer.invoke(KAMI_IPC.activate, key) as Promise<KamiActivateResult>,
  close: (): Promise<void> => ipcRenderer.invoke(KAMI_IPC.close) as Promise<void>,
})
