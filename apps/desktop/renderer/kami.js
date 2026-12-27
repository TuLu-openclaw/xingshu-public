(() => {
  'use strict'

  const api = window.xingshuKami
  const form = document.getElementById('form')
  const shell = form.querySelector('.input-shell')
  const input = document.getElementById('card')
  const clear = document.getElementById('clear')
  const submit = document.getElementById('submit')
  const label = submit.querySelector('.button-label')
  const status = document.getElementById('status')
  const close = document.getElementById('close')
  let busy = false
  let succeeded = false

  function setStatus(message, tone) {
    status.textContent = message || ''
    status.dataset.tone = tone || 'idle'
  }

  function syncValue() {
    shell.classList.toggle('has-value', input.value.length > 0 && !input.disabled)
    clear.hidden = input.value.length === 0 || input.disabled
  }

  function setBusy(value) {
    busy = value
    form.dataset.busy = value ? 'true' : 'false'
    submit.disabled = value || succeeded
    label.textContent = value ? '正在验证…' : succeeded ? '验证成功' : '验证并进入'
    input.readOnly = value || succeeded
  }

  async function initialize() {
    if (!api || typeof api.activate !== 'function') {
      setStatus('激活组件未能加载，请重新打开星枢', 'error')
      submit.disabled = true
      return
    }
    try {
      const state = await api.initialState()
      if (state.savedKey) input.value = state.savedKey
      if (state.message) setStatus(state.message, 'error')
      else if (state.savedKey) setStatus('已载入本机保存的卡密，点击“验证并进入”继续', 'idle')
      syncValue()
      input.focus()
      input.setSelectionRange(input.value.length, input.value.length)
    } catch {
      setStatus('无法初始化验证窗口，请重新打开星枢', 'error')
    }
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    if (busy || succeeded) return
    const key = input.value.trim()
    if (!key) {
      setStatus('请输入卡密', 'error')
      input.focus()
      return
    }
    setBusy(true)
    setStatus('正在连接微验服务器验证卡密…', 'pending')
    try {
      const result = await api.activate(key)
      if (result && result.ok) {
        succeeded = true
        input.disabled = true
        setStatus('验证成功，正在进入星枢工作台…', 'success')
        syncValue()
        return
      }
      setStatus(result && result.message ? result.message : '验证失败，请稍后重试', 'error')
      input.focus()
      input.select()
    } catch {
      setStatus('验证窗口暂时不可用，请稍后重试', 'error')
    } finally {
      setBusy(false)
      if (succeeded) submit.disabled = true
      syncValue()
    }
  })

  input.addEventListener('input', () => {
    syncValue()
    if (!busy && status.dataset.tone === 'error') setStatus('', 'idle')
  })

  clear.addEventListener('click', () => {
    if (busy || succeeded) return
    input.value = ''
    syncValue()
    setStatus('', 'idle')
    input.focus()
  })

  close.addEventListener('click', () => {
    if (api && typeof api.close === 'function') {
      void api.close().catch(() => undefined)
    }
  })

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && api && typeof api.close === 'function') {
      event.preventDefault()
      void api.close().catch(() => undefined)
    }
  })

  void initialize()
})()
