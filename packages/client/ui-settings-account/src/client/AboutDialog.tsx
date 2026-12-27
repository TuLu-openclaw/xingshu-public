/** Installed XingShu product identity. */
import { FishLogo, IconCloseOutlineRegular, Modal } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { AccountMenuProps } from './AccountMenu.tsx'
import css from './AboutDialog.module.css'

function formatWhen(value: string | undefined, unknown: string, t: AccountMenuProps['t']): string {
  const text = value === undefined || value === '' ? unknown : value
  const time = Date.parse(text)
  if (Number.isNaN(time)) return text
  const date = new Date(time)
  const pad = (part: number) => String(part).padStart(2, '0')
  return t('aboutUtcTime', { time: `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}` })
}

/**
 * Display the installed product, version, build time, and license.
 * @param props - Localized labels and dismissal callback.
 * @returns The about dialog.
 */
export function AboutDialog({ t, close, open = true }: {
  t: AccountMenuProps['t']
  close: () => void
  open?: boolean
  openUpdates?: (() => Promise<void>) | undefined
}) {
  const version = process.env.DSH_CLIENT_FORK_VERSION ?? process.env.DSH_CLIENT_UPSTREAM_VERSION
  const edition = t('aboutEdition')
  return <Modal open={open} onClose={close} headless title={t('about')} enter="fade" className={css.dialog ?? ''}>
    <button type="button" className={css.close} aria-label={t('close')} onClick={close}>
      <IconCloseOutlineRegular size={16} />
    </button>
    <section className={css.panel} aria-label={t('aboutIdentity')}>
      <div className={css.glow} aria-hidden="true" />
      <header className={css.hero}>
        <div className={css.logo}><FishLogo size={64} /></div>
        <span className={css.edition}>{edition}</span>
        <h2 className={css.product}>{t('productName')}</h2>
        <p className={css.slogan}>{t('aboutSlogan')}</p>
      </header>
      <dl className={css.build}>
        <div className={css.versionRow}>
          <dt>{t('forkVersion')}</dt>
          <dd className={css.version}>{version === undefined || version === '' ? t('developmentBuild') : version}</dd>
        </div>
        <div className={css.metaRow}>
          <dt>{t('aboutBuiltOn')}</dt>
          <dd>{formatWhen(process.env.DSH_CLIENT_BUILD_TIME, t('unknownBuild'), t)}</dd>
        </div>
      </dl>
      <footer className={css.footer}>
        <span>{t('license')}</span>
        <span>{t('licenseName')}</span>
      </footer>
    </section>
  </Modal>
}
