/** Rebuild installer artwork from the application's canonical dark whale vector. */
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import sharp from 'sharp'
import { renderInstallerStory } from './render-installer-animation.ts'

/**
 * Compose the installer brand strip. The tile above the wordmark is drawn by the native page, so the
 * strip carries the identity text only.
 * @param appearance - Installer palette.
 * @param scale - One or two physical pixels per logical pixel.
 * @returns A PNG with opaque background and 星枢 identity.
 */
export async function renderInstallerBrand(appearance: 'light' | 'dark', scale: 1 | 2): Promise<Buffer> {
  const width = 600, height = 196
  const dark = appearance === 'dark'
  const background = dark ? '#151517' : '#ffffff', ink = dark ? '#f7f8fa' : '#0f1115'
  const secondary = dark ? '#8ea2ff' : '#4d6bfe'
  const artwork = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
<rect width="100%" height="100%" fill="${background}"/>
<g text-anchor="middle">
<text x="300" y="122" font-family="'Microsoft YaHei', 'PingFang SC', 'Noto Sans CJK SC', sans-serif" font-size="68" font-weight="700" letter-spacing="14" fill="${ink}">星枢</text>
<text x="300" y="166" font-family="'Segoe UI', Arial, sans-serif" font-size="16" font-weight="600" letter-spacing="5.5" fill="${secondary}">XINGSHU DESKTOP</text>
</g></svg>`
  return sharp(Buffer.from(artwork), { density: 72 * scale }).resize(width * scale, height * scale).png().toBuffer()
}

/**
 * Compose the white whale glyph for the uninstaller's identity header.
 * @param icon - Repository-owned application SVG.
 * @returns A transparent PNG of the glyph in its native 23.16 by 17.04 proportions.
 */
export async function renderInstallerWhale(icon: Buffer): Promise<Buffer> {
  const glyph = /<path d="([^"]+)" transform="[^"]+" fill="#fff"\/>/u.exec(icon.toString('utf8'))
  if (!glyph) throw new Error('installer artwork: icon.svg no longer exposes the whale glyph path')
  const artwork = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="118" viewBox="0 0 23.16 17.04"><path d="${glyph[1]}" fill="#fff"/></svg>`
  return sharp(Buffer.from(artwork), { density: 288 }).resize(160, 118).png().toBuffer()
}

/**
 * Compose the NSIS uninstall sidebar. The native pages replace the stock uninstaller pages, but
 * electron-builder still embeds this bitmap for the MUI page definitions.
 * @param icon - Repository-owned application SVG.
 * @returns A PNG with opaque background and 星枢 identity.
 */
export async function renderUninstallerSidebar(icon: Buffer): Promise<Buffer> {
  const width = 164, height = 314
  const artwork = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
<rect width="100%" height="100%" fill="#151517"/>
<image x="30" y="38" width="104" height="104" href="data:image/svg+xml;base64,${icon.toString('base64')}"/>
<g text-anchor="middle">
<text x="82" y="194" font-family="'Microsoft YaHei', 'PingFang SC', 'Noto Sans CJK SC', sans-serif" font-size="42" font-weight="700" letter-spacing="6" fill="#f7f8fa">星枢</text>
<text x="82" y="226" font-family="'Segoe UI', Arial, sans-serif" font-size="15" font-weight="600" letter-spacing="4" fill="#b9bec8">XINGSHU</text>
</g>
<rect x="66" y="244" width="32" height="2" rx="1" fill="#6f88ff"/>
<text x="82" y="268" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="11" font-weight="600" letter-spacing="3" fill="#8f98a8">DESKTOP</text>
</svg>`
  return sharp(Buffer.from(artwork), { density: 72 }).resize(width, height).png().toBuffer()
}

/** Regenerate all committed installer bitmap sizes from the vector source. */
async function main(): Promise<void> {
  const icon = await readFile(new URL('../resources/icon.svg', import.meta.url))
  const assets = new URL('../installer/assets/', import.meta.url)
  for (const appearance of ['light', 'dark'] as const) {
    for (const scale of [1, 2] as const) {
      const name = `brand${appearance === 'dark' ? '-dark' : ''}${scale === 2 ? '-2x' : ''}.png`
      await writeFile(new URL(name, assets), await renderInstallerBrand(appearance, scale))
    }
  }
  await writeFile(new URL('tile-story.png', assets), await renderInstallerStory(icon))
  await writeFile(new URL('whale.png', assets), await renderInstallerWhale(icon))
  await writeFile(new URL('uninstaller-sidebar.png', assets), await renderUninstallerSidebar(icon))
  console.log(`星枢 installer artwork: ${fileURLToPath(assets)}`)
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await main()
