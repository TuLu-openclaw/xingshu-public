import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'

const installer = fileURLToPath(new URL('../installer/', import.meta.url))

it('keeps native installer C++ sources independent of the compiler code page', () => {
  const sources = readdirSync(installer).filter(name => /\.(?:h|cpp)$/u.test(name))
  expect(sources).toContain('brand.h')
  const nonAscii = sources.flatMap(name => [...readFileSync(join(installer, name))]
    .flatMap((byte, index) => byte > 0x7f ? [`${name}:${index}`] : []))
  expect(nonAscii).toEqual([])
})

it('explicitly compiles the native installer window frame as UTF-8', () => {
  const preparation = readFileSync(new URL('../scripts/prepare-windows-installer.ps1', import.meta.url), 'utf8')
  expect(preparation).toMatch(/cl \/nologo \/utf-8 /u)
})
