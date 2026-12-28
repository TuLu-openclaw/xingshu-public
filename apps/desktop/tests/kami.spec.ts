import { createHash } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'
import { buildKamiRequest, normalizeKami, rc4Transform, verifyKami } from '../src/kami.ts'

const RC4_KEY = 'd0a0331047d2ab11d7deafbb9fad96a1'
const APP_KEY = 'd68Xg8R697RRXgMx'

/** Server-side response encoder used only to exercise the real RC4 transport. */
function encodeResponse(value: unknown): string {
  const plain = typeof value === 'string' ? value : JSON.stringify(value)
  return Buffer.from(rc4Transform(Buffer.from(plain, 'utf8'), Buffer.from(RC4_KEY, 'utf8'))).toString('hex')
}

function responseFetch(payload: string, status = 200): { fetch: typeof fetch; calls: ReturnType<typeof vi.fn> } {
  const calls = vi.fn()
  const fakeFetch: typeof fetch = (async (...args: Parameters<typeof fetch>) => {
    calls(...args)
    return new Response(payload, { status, headers: { 'content-type': 'text/plain' } })
  }) as typeof fetch
  return { fetch: fakeFetch, calls }
}

describe('XingShu micro-verification client', () => {
  it('implements the standard RC4 keystream and round-trips bytes', () => {
    const plain = Buffer.from('Plaintext', 'utf8')
    const key = Buffer.from('Key', 'utf8')
    const encrypted = rc4Transform(plain, key)
    expect(Buffer.from(encrypted).toString('hex').toUpperCase()).toBe('BBF316E8D940AF0AD3')
    expect(Buffer.from(rc4Transform(encrypted, key)).toString('utf8')).toBe('Plaintext')
  })

  it('builds a signed, encrypted kmlogon request with the documented field order', () => {
    const { url, body } = buildKamiRequest('XS-CARD-123', 'xs-test-device', { nowSeconds: 1_700_000_000, value: 42 })
    expect(body).toBe('')
    expect(url.origin + url.pathname).toBe('https://wy.llua.cn/api/')
    expect(url.searchParams.get('id')).toBe('kmlogon')
    expect(url.searchParams.get('app')).toBe('21636')
    const data = url.searchParams.get('data')
    expect(data).toMatch(/^[0-9a-f]+$/u)
    const plain = Buffer.from(rc4Transform(Buffer.from(data!, 'hex'), Buffer.from(RC4_KEY, 'utf8'))).toString('utf8')
    expect(plain.startsWith('kami=XS-CARD-123&markcode=xs-test-device&t=1700000000&sign=')).toBe(true)
    const fields = new URLSearchParams(plain)
    expect([...fields.keys()]).toEqual(['kami', 'markcode', 't', 'sign', 'value'])
    const expectedSign = createHash('md5').update(`kami=XS-CARD-123&markcode=xs-test-device&t=1700000000&${APP_KEY}`).digest('hex')
    expect(fields.get('sign')).toBe(expectedSign)
    expect(fields.get('value')).toBe('42')
  })

  it('accepts a server-decoded success payload and sends only POST parameters', async () => {
    const { fetch, calls } = responseFetch(encodeResponse({ code: 200, msg: { vip: '月卡', endtime: '2027-01-01 00:00:00' } }))
    const result = await verifyKami('  XS-CARD-123  ', {
      markcode: 'xs-test-device', fetch, nowMillis: () => 1_700_000_000_123,
      request: { nowSeconds: 1_700_000_000, value: 7 },
    })
    expect(result).toEqual({ ok: true, verifiedAt: 1_700_000_000_123 })
    expect(calls).toHaveBeenCalledOnce()
    const [url, init] = calls.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('id=kmlogon')
    expect(url).toContain('app=21636')
    expect(init.method).toBe('POST')
    expect(init.body).toBe('')
  })

  it('accepts a numeric code returned as a decimal string', async () => {
    const { fetch } = responseFetch(encodeResponse({ code: '200', msg: 'ok' }))
    await expect(verifyKami('XS-CARD-123', { fetch })).resolves.toMatchObject({ ok: true })
  })

  it('accepts the kmlogon success code 78562 with its structured entitlement payload', async () => {
    const { fetch, calls } = responseFetch(encodeResponse({
      code: 78562,
      msg: {
        id: 12592679,
        kmtype: 'longuse',
        token: 'XS-TEST-TOKEN',
        note: '',
        ktype: 'code',
        vip: 4102243200,
      },
      time: 1_700_000_000,
      check: 'XS-TEST-CHECK',
    }))
    const result = await verifyKami('XS-CARD-123', {
      markcode: 'xs-test-device', fetch, nowMillis: () => 1_700_000_000_123,
      request: { nowSeconds: 1_700_000_000, value: 7 },
    })
    expect(result).toEqual({ ok: true, verifiedAt: 1_700_000_000_123 })
    expect(calls).toHaveBeenCalledOnce()
  })

  it('accepts the kmlogon success code when returned as a decimal string', async () => {
    const { fetch } = responseFetch(encodeResponse({
      code: '78562',
      msg: { id: 1, kmtype: 'longuse', token: 'XS-TEST-TOKEN', vip: 4102243200 },
      time: 1_700_000_000,
      check: 'XS-TEST-CHECK',
    }))
    await expect(verifyKami('XS-CARD-123', { fetch })).resolves.toMatchObject({ ok: true })
  })

  it('reports a rejected card using the service message', async () => {
    const { fetch } = responseFetch(encodeResponse({ code: 149, msg: '卡密不存在', time: 1_700_000_000 }))
    const result = await verifyKami('XS-TEST-INVALID-0000', { fetch, nowMillis: () => 1_700_000_000_000 })
    expect(result).toEqual({ ok: false, kind: 'rejected', code: 149, message: '卡密不存在' })
  })

  it('does not treat a network failure as activation', async () => {
    const offline: typeof fetch = async () => { throw new TypeError('fetch failed') }
    const result = await verifyKami('XS-CARD-123', { fetch: offline })
    expect(result).toMatchObject({ ok: false, kind: 'network' })
    expect(result.ok).toBe(false)
  })

  it.each([
    ['HTTP error', ''],
    ['non-hex response', '<html>gateway error</html>'],
    ['odd-length hex', 'abc'],
    ['decrypted non-JSON', encodeResponse('not-json')],
    ['missing code', encodeResponse({ msg: 'unexpected' })],
  ])('reports a service failure for %s', async (_label, payload) => {
    const { fetch } = responseFetch(payload, _label === 'HTTP error' ? 502 : 200)
    const result = await verifyKami('XS-CARD-123', { fetch })
    expect(result).toMatchObject({ ok: false, kind: 'service' })
  })

  it('rejects empty and control-character input before sending a request', async () => {
    expect(normalizeKami('   ')).toMatchObject({ ok: false, kind: 'input' })
    expect(normalizeKami('XS\u0000CARD')).toMatchObject({ ok: false, kind: 'input' })
    const { fetch, calls } = responseFetch(encodeResponse({ code: 200 }))
    const result = await verifyKami('   ', { fetch })
    expect(result).toMatchObject({ ok: false, kind: 'input' })
    expect(calls).not.toHaveBeenCalled()
  })
})
