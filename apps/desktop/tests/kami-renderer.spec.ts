import { readFileSync } from 'node:fs'
import { runInContext } from 'node:vm'
import { JSDOM } from 'jsdom'
import { expect, it, onTestFinished, vi } from 'vitest'

function mount(bridge?: {
  initialState: () => Promise<{ savedKey?: string; message?: string }>
  activate: (key: string) => Promise<{ ok: boolean; message?: string }>
  close: () => Promise<void>
}) {
  const dom = new JSDOM(readFileSync(new URL('../renderer/kami.html', import.meta.url), 'utf8'), {
    runScripts: 'outside-only', url: 'https://kami.invalid/',
  })
  onTestFinished(() => dom.window.close())
  if (bridge) Object.defineProperty(dom.window, 'xingshuKami', { value: bridge })
  runInContext(readFileSync(new URL('../renderer/kami.js', import.meta.url), 'utf8'), dom.getInternalVMContext())
  const document = dom.window.document
  const input = document.getElementById('card') as HTMLInputElement
  const status = document.getElementById('status')!
  const submit = document.getElementById('submit') as HTMLButtonElement
  const label = submit.querySelector('.button-label')!
  return {
    dom, document, input, status, submit, label,
    submitKey: () => submit.form!.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true })),
    type: (value: string) => {
      input.value = value
      input.dispatchEvent(new dom.window.Event('input', { bubbles: true }))
    },
  }
}

it('refuses input with a clear message when the preload bridge is absent', async () => {
  const page = mount()
  await expect.poll(() => page.status.textContent).toBe('激活组件未能加载，请重新打开星枢')
  expect(page.status.dataset.tone).toBe('error')
  expect(page.submit.disabled).toBe(true)
})

it('loads a remembered key, validates it, and locks the form after success', async () => {
  const activate = vi.fn(async () => ({ ok: true }))
  const page = mount({ initialState: async () => ({ savedKey: 'KAMI-SAVED' }), activate, close: async () => {} })
  await expect.poll(() => page.input.value).toBe('KAMI-SAVED')
  expect(page.status.textContent).toContain('已载入本机保存的卡密')
  expect((page.document.getElementById('clear') as HTMLButtonElement).hidden).toBe(false)

  page.submitKey()
  await expect.poll(() => page.status.dataset.tone).toBe('success')
  expect(activate).toHaveBeenCalledExactlyOnceWith('KAMI-SAVED')
  expect(page.input.disabled).toBe(true)
  expect(page.submit.disabled).toBe(true)
  expect(page.label.textContent).toBe('验证成功')
  expect(page.status.textContent).toBe('验证成功，正在进入星枢工作台…')
  expect((page.document.getElementById('clear') as HTMLButtonElement).hidden).toBe(true)
})

it('shows an activation rejection without discarding the key, and supports clear and Escape', async () => {
  const activate = vi.fn(async () => ({ ok: false, message: '卡密不存在或已过期' }))
  const close = vi.fn(async () => {})
  const page = mount({ initialState: async () => ({}), activate, close })
  await expect.poll(() => page.status.textContent).toBe('')
  page.type('  KAMI-BAD  ')
  page.submitKey()
  await expect.poll(() => page.status.textContent).toBe('卡密不存在或已过期')
  expect(activate).toHaveBeenCalledExactlyOnceWith('KAMI-BAD')
  expect(page.input.readOnly).toBe(false)
  expect(page.input.disabled).toBe(false)
  expect(page.submit.disabled).toBe(false)
  expect(page.submit.form!.dataset.busy).toBe('false')

  page.type('')
  expect(page.status.textContent).toBe('')
  expect(page.status.dataset.tone).toBe('idle')
  page.type('KAMI-TO-CLEAR')
  ;(page.document.getElementById('clear') as HTMLButtonElement).click()
  expect(page.input.value).toBe('')
  page.document.dispatchEvent(new page.dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  expect(close).toHaveBeenCalledTimes(1)
})
