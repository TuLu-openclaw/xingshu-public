/** Web-localized copy for the four shipped presets and declared copy for every other row. */

import { describe, expect, it } from 'vitest'
import { de, en, es, fr, ja, presetDisplayText, pt, ru, zh } from '../src/client/locales.ts'
import { guideEn, guideEs, guideFr, guideJa, guideZh } from '../src/client/guide-locales.ts'

const translate = (bundle: typeof en) => (key: keyof typeof en): string => bundle[key]

describe('preset display copy', () => {
  it.each([
    ['standard', 'presetStandardName', 'presetStandardDescription'],
    ['ptc', 'presetPtcName', 'presetPtcDescription'],
    ['minimal', 'presetMinimalName', 'presetMinimalDescription'],
    ['cordis', 'presetCordisName', 'presetCordisDescription'],
  ] as const)('localizes the shipped %s preset in English, Chinese, and Japanese', (id, nameKey, descriptionKey) => {
    const preset = { id }

    expect(presetDisplayText(preset, translate(en)))
      .toEqual({ name: en[nameKey], description: en[descriptionKey] })
    expect(presetDisplayText(preset, translate(zh)))
      .toEqual({ name: zh[nameKey], description: zh[descriptionKey] })
    expect(presetDisplayText(preset, translate(ja)))
      .toEqual({ name: ja[nameKey], description: ja[descriptionKey] })
  })

  it.each(Object.entries({ en, zh, ja, es, fr, de, ru, pt }))('names the default mode 星枢 in %s', (_locale, bundle) => {
    expect(bundle.presetStandardName).toBe('星枢')
  })

  it('uses the XingShu name in the localized guides', () => {
    const text = (value: string | readonly string[]) => typeof value === 'string' ? value : value.join('\n')
    expect(text(guideEn.guideStandardExplanation)).toContain('星枢 is the general mode')
    expect(text(guideEn.guidePtcExplanation)).toContain('Compared with 星枢 mode')
    expect(text(guideZh.guideStandardExplanation)).toContain('星枢适合开发')
    expect(text(guideZh.guideMinimalUsage)).toContain('分别用星枢模式和极简模式')
    expect(text(guideJa.guideStandardIntro)).toContain('星枢モード')
    expect(text(guideEs.guidePtcExplanation)).toContain('modo 星枢')
    expect(text(guideFr.guidePtcExplanation)).toContain('mode 星枢')
  })

  it('keeps declared metadata untranslated for named and unknown presets', () => {
    const fileCopy = { name: '我的标准', description: '团队自己的 preset。' }

    expect(presetDisplayText({ id: 'standard', ...fileCopy }, translate(en)))
      .toEqual(fileCopy)
    expect(presetDisplayText({ id: 'deployment-extra', ...fileCopy }, translate(en)))
      .toEqual(fileCopy)
    expect(presetDisplayText({ id: 'bare' }, translate(en)))
      .toEqual({ name: 'bare' })
  })
})
