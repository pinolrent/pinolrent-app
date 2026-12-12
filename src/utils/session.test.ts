import { describe, expect, it } from 'vitest'
import { sessionRejected, sessionUndecided } from './session'

function apiError(status?: number) {
  return {
    isAxiosError: true,
    response: status === undefined ? undefined : { status },
  }
}

describe('sessionRejected', () => {
  it('trata 401 y 403 como sesión invalidada', () => {
    expect(sessionRejected(apiError(401))).toBe(true)
    expect(sessionRejected(apiError(403))).toBe(true)
  })

  it('no invalida por un fallo de red o del servidor', () => {
    expect(sessionRejected(apiError())).toBe(false)
    expect(sessionRejected(apiError(500))).toBe(false)
    expect(sessionRejected(apiError(503))).toBe(false)
  })

  it('no invalida por errores de la petición que no hablan del token', () => {
    expect(sessionRejected(apiError(400))).toBe(false)
    expect(sessionRejected(apiError(404))).toBe(false)
    expect(sessionRejected(apiError(429))).toBe(false)
  })

  it('ignora lo que no es un error de axios', () => {
    expect(sessionRejected(new Error('boom'))).toBe(false)
    expect(sessionRejected(null)).toBe(false)
  })
})

describe('sessionUndecided', () => {
  it('sin respuesta no decide nada', () => {
    expect(sessionUndecided(apiError())).toBe(true)
  })

  it('un 5xx es del servidor, no de la sesión', () => {
    expect(sessionUndecided(apiError(500))).toBe(true)
    expect(sessionUndecided(apiError(507))).toBe(true)
  })

  it('un 401 o 403 sí decide', () => {
    expect(sessionUndecided(apiError(401))).toBe(false)
    expect(sessionUndecided(apiError(403))).toBe(false)
  })

  it('cualquier error que no venga de axios deja la duda', () => {
    expect(sessionUndecided(new Error('boom'))).toBe(true)
  })
})
