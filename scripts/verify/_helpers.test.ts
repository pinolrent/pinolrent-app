import { createHmac } from 'node:crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { isoDaysFromNow, tamperedToken } from './_helpers'

describe('isoDaysFromNow', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('cuenta los días en la zona de negocio (UTC-6), no en UTC', () => {
    // 00:19 UTC del 14 de octubre en Managua todavía es el 13: contar en UTC
    // hacía que "ayer" (-1) fuera el 13, que para el API es hoy, y el check
    // de fechas pasadas del flow de reservas fallaba.
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-10-14T00:19:00Z'))
    expect(isoDaysFromNow(0)).toBe('2026-10-13')
    expect(isoDaysFromNow(-1)).toBe('2026-10-12')
    expect(isoDaysFromNow(1)).toBe('2026-10-14')
  })
})

// Firma HS256 como la que emite el API: 43 caracteres base64url.
function hs256Token(seed: number): string {
  const segment = (value: unknown) =>
    Buffer.from(JSON.stringify(value)).toString('base64url')
  const body = `${segment({ alg: 'HS256', typ: 'JWT' })}.${segment({ seed })}`
  const signature = createHmac('sha256', 'verify-secret')
    .update(body)
    .digest()
    .toString('base64url')
  return `${body}.${signature}`
}

const signatureOf = (token: string) => token.split('.').pop() ?? ''
const signatureBytes = (token: string) =>
  Buffer.from(signatureOf(token), 'base64url')

describe('tamperedToken', () => {
  it('cambia los bytes de la firma aunque el token termine en un carácter de relleno', () => {
    // El último carácter de una firma HS256 aporta solo 4 bits: 'w' y 'x'
    // decodifican a los mismos 32 bytes, así que alterar el último carácter
    // dejaba el token válido y /admin/stats contestaba 200 en vez de 401
    // (fallo intermitente, 1 de cada 16 corridas).
    let flaky = ''
    for (let seed = 0; seed < 1000 && !flaky; seed++) {
      const candidate = hs256Token(seed)
      if (candidate.endsWith('w')) flaky = candidate
    }
    expect(flaky).not.toBe('')

    const oldTamper = `${flaky.slice(0, -1)}x`
    expect(signatureBytes(oldTamper).equals(signatureBytes(flaky))).toBe(true)

    const tampered = tamperedToken(flaky)
    expect(tampered).not.toBe(flaky)
    expect(tampered.split('.').slice(0, 2)).toEqual(
      flaky.split('.').slice(0, 2)
    )
    expect(signatureBytes(tampered).equals(signatureBytes(flaky))).toBe(false)
  })
})
