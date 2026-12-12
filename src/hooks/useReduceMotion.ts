import { useSyncExternalStore } from 'react'
import { AccessibilityInfo } from 'react-native'
import { useReducedMotion } from 'react-native-reanimated'

// Reanimated lee la preferencia del sistema al arrancar la app y la devuelve
// de forma sincrónica: con eso, quien pidió movimiento reducido no ve ni el
// primer frame animado. AccessibilityInfo cubre web y los cambios posteriores,
// pero es asincrónico, así que su respuesta se guarda en un store de módulo:
// cada FormError o EmptyState de una lista pedía su propia consulta.
let cached = false
let requested = false
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  if (!requested) {
    requested = true
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (enabled === cached) return
        cached = enabled
        listeners.forEach((notify) => notify())
      })
      .catch(() => {
        // Sin respuesta de la plataforma se queda el valor de Reanimated.
      })
  }
  return () => {
    listeners.delete(listener)
  }
}

function getSnapshot() {
  return cached
}

function getServerSnapshot() {
  return false
}

// El valor inicial importa: `entering` de Reanimated se lee al montar y no se
// vuelve a aplicar en los re-renders, así que arrancar en `true` dejaba a toda
// la app sin animaciones de entrada.
export function useReduceMotion(): boolean {
  const fromReanimated = useReducedMotion()
  const fromAccessibility = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  )
  return fromReanimated || fromAccessibility
}
