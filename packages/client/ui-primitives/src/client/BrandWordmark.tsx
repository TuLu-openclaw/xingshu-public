import type { IconProps } from './icons/props.ts'
import css from './BrandWordmark.module.css'

/** Display options for the 星枢 brand wordmark. */
export interface BrandWordmarkProps extends IconProps {
  /** Whether to include the leading orbit mark; defaults to true. */
  includeMark?: boolean | undefined
  /**
   * Color of the mode marker; defaults to blue. `mode` follows the main view's conversation mode
   * through `--dsh-mode-marker` and marks the dot with `data-dsh-mode-marker`.
   */
  tone?: ReleaseTone | 'mode' | undefined
  /** Stack the name and marker in a narrow sidebar. */
  layout?: 'inline' | 'stacked' | undefined
}

/** Mode colors are supplied by the theme's brand tokens. */
export type ReleaseTone = 'blue' | 'yellow' | 'red' | 'green'

const FONT_FAMILY = '"Noto Sans SC", "Microsoft YaHei", "PingFang SC", system-ui, sans-serif'

/**
 * Render the 星枢 wordmark as theme-aware vector text and an orbit mark.
 * @param props.size - height in px; width follows the selected layout.
 * @param props.className - extra class for layout placement.
 * @param props.includeMark - whether to include the leading orbit mark.
 * @param props.tone - theme color token, or `mode` for the live conversation mode color.
 * @param props.layout - inline lockup or stacked sidebar lockup.
 * @returns decorative SVG wordmark art.
 */
export function BrandWordmark({ size = 24, className, includeMark = true, tone = 'blue', layout = 'inline' }: BrandWordmarkProps) {
  const stacked = layout === 'stacked'
  const width = stacked ? 92 : includeMark ? 82 : 56
  const height = stacked ? 40 : 24
  const marker = tone === 'mode' ? 'var(--dsh-mode-marker, var(--dsw-brand-blue))' : `var(--dsw-brand-${tone})`
  const ink = tone === 'mode' ? 'var(--dsh-mode-marker-ink, var(--dsw-brand-blue-ink))' : `var(--dsw-brand-${tone}-ink)`
  return (
    <svg
      width={size * width / height}
      height={size}
      className={className}
      viewBox={`0 0 ${width} ${height}`}
      fill="none"
      aria-hidden="true"
      data-xingshu-wordmark=""
    >
      {includeMark && (
        <g transform={stacked ? 'translate(13 13)' : 'translate(12 12)'}>
          <circle r="8" stroke={marker} strokeWidth="1.4" strokeOpacity="0.3" fill="none" />
          <circle r="2.8" fill={marker} />
          <circle cx="7.6" cy="-5.2" r="1.4" fill={ink} />
        </g>
      )}
      <g transform={stacked ? 'translate(44 27)' : `translate(${includeMark ? 28 : 0} 0)`}>
        <text
          x="0"
          y="0"
          textAnchor={stacked ? 'middle' : 'start'}
          fill="currentColor"
          fontFamily={FONT_FAMILY}
          fontSize={stacked ? 24 : 20}
          fontWeight="700"
          letterSpacing={stacked ? 0.12 : 1.5}
        >星枢</text>
        <circle
          className={css.marker}
          cx={stacked ? 27 : 49}
          cy={stacked ? -18 : 5.5}
          r="3"
          fill={marker}
          data-dsh-mode-marker={tone === 'mode' ? '' : undefined}
        />
      </g>
    </svg>
  )
}
