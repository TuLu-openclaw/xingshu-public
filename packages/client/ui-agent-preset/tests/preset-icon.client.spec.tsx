// @vitest-environment jsdom
/** The shipped-default mode uses the XingShu mark rather than a code glyph. */

import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { PresetIcon } from '../src/client/PresetIcon.tsx'

afterEach(cleanup)

describe('PresetIcon', () => {
  it('renders the XingShu fish mark for the default preset at the requested size', () => {
    const { container } = render(<PresetIcon id="standard" size={20} className="brand-mark" />)
    const svg = container.querySelector('svg')
    const mark = svg?.querySelector('path')

    expect(svg?.getAttribute('class')).toBe('brand-mark')
    expect(svg?.getAttribute('width')).toBe('20')
    expect(svg?.getAttribute('viewBox')).toBe('0 0 23.16 17.04')
    expect(svg?.getAttribute('aria-hidden')).toBe('true')
    expect(mark?.getAttribute('fill')).toBe('currentColor')
    expect(mark?.getAttribute('d')).toMatch(/^M22\.9168 1\.43018/)
  })

  it('keeps the generic glyph for another preset', () => {
    const { container } = render(<PresetIcon id="mine" size={20} className="generic-mark" />)
    const svg = container.querySelector('svg')

    expect(svg?.getAttribute('class')).toContain('generic-mark')
    expect(svg?.getAttribute('viewBox')).not.toBe('0 0 23.16 17.04')
  })
})
