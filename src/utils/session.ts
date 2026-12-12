import { isAxiosError } from 'axios'

// Clasificación única de los fallos que deciden si una sesión sigue viva. La
// comparten el interceptor (al renovar el token) y `auth.store` (al validar lo
// guardado): mientras fueron dos criterios distintos hubo casos donde uno
// limpiaba las credenciales y el otro las conservaba.
//
// Un 401 (token inválido o reusado) y un 403 (cuenta suspendida) son
// definitivos: la API ya dijo que esas credenciales no sirven. Cualquier otra
// cosa —sin respuesta, timeout, 5xx, 429— no dice nada de la sesión, así que
// las credenciales se conservan y el usuario reintenta.

export function sessionRejected(error: unknown): boolean {
  if (!isAxiosError(error)) return false
  const status = error.response?.status
  return status === 401 || status === 403
}

// Fallo del que no se puede concluir nada: la red no contestó o contestó la
// API por un problema suyo.
export function sessionUndecided(error: unknown): boolean {
  if (!isAxiosError(error)) return true
  const status = error.response?.status
  return status === undefined || status >= 500
}
