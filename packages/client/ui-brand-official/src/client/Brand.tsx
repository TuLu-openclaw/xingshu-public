import { FishLogo } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { SidebarBrandMarkOwnerProps } from '@deepseek-ai/dsh-client-ui-sidebar/client'

/**
 * Render the official mark with the presentation requested by its host surface.
 * @param props - Host-supplied mark presentation.
 * @returns the official whale mark.
 */
export function OfficialBrandMark({ size }: SidebarBrandMarkOwnerProps) {
  return <FishLogo size={size} />
}

/**
 * Render the 星枢 name without its independently slotted whale mark.
 * The small orbit marker follows the main view's conversation mode, including a
 * mode picked for a new conversation, through the theme's mode accent.
 * @returns the name wordmark.
 */
export function OfficialBrandName() {
  return (
    <span
      aria-label="星枢"
      data-xingshu-wordmark=""
      style={{
        display: 'inline-flex',
        alignItems: 'baseline',
        gap: '0.08em',
        color: 'var(--dsw-alias-label-primary, currentColor)',
        fontFamily: '"Noto Sans SC", "Microsoft YaHei", "PingFang SC", system-ui, sans-serif',
        fontSize: 27,
        fontWeight: 700,
        letterSpacing: '0.12em',
        lineHeight: 1.2,
        whiteSpace: 'nowrap',
      }}
    >
      <span>星</span>
      <span style={{ color: 'var(--dsw-brand-blue, #4d6bfe)' }}>枢</span>
      <span
        aria-hidden="true"
        data-dsh-mode-marker=""
        style={{
          width: 6,
          height: 6,
          marginLeft: 2,
          borderRadius: '50%',
          background: 'var(--dsh-mode-marker, var(--dsw-brand-blue))',
        }}
      />
    </span>
  )
}
