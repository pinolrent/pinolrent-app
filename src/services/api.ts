import axios, {
  create,
  isAxiosError,
  type InternalAxiosRequestConfig,
} from 'axios'
import { router } from 'expo-router'
import { API_URL } from '@/constants/config'
import { useAuthStore } from '@/stores/auth.store'

declare module 'axios' {
  export interface AxiosRequestConfig {
    // Set on the session bootstrap request so the interceptor leaves the
    // 401 handling to the caller instead of racing it.
    skipAuthRefresh?: boolean
  }
}

const api = create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
})

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

const NO_RETRY_URLS = ['/auth/login', '/auth/refresh', '/auth/register']

// Solo un 401 (token inválido o reusado) o un 403 (cuenta suspendida) del
// refresh invalidan la sesión. La API responde 500 cuando el fallo es suyo:
// ahí se conserva la sesión y el error se propaga para reintentar.
function refreshInvalidatesSession(err: unknown): boolean {
  if (!isAxiosError(err)) return false
  const status = err.response?.status
  return status === 401 || status === 403
}

let refreshPromise: Promise<void> | null = null

function refreshOnce(): Promise<void> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const refreshToken = useAuthStore.getState().refreshToken
      if (!refreshToken) throw new Error('no refresh token')
      const pair = await axios
        .post<{ token: string; refresh_token: string }>(
          `${API_URL}/auth/refresh`,
          { refresh_token: refreshToken },
          {
            headers: { 'Content-Type': 'application/json' },
            timeout: 15000,
          }
        )
        .then((r) => r.data)
      await useAuthStore.getState().updateTokens(pair.token, pair.refresh_token)
    })().finally(() => {
      refreshPromise = null
    })
  }
  return refreshPromise
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config as
      (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined
    if (config?.skipAuthRefresh) {
      return Promise.reject(error)
    }
    if (
      error.response?.status === 401 &&
      config &&
      !config._retry &&
      !NO_RETRY_URLS.some((u) => config.url?.includes(u))
    ) {
      config._retry = true
      try {
        await refreshOnce()
        config.headers.Authorization = `Bearer ${useAuthStore.getState().token}`
        return api(config)
      } catch (refreshError) {
        const noRefreshToken =
          refreshError instanceof Error &&
          refreshError.message === 'no refresh token'
        if (noRefreshToken || refreshInvalidatesSession(refreshError)) {
          await useAuthStore.getState().clearAuth()
          router.replace('/(auth)/login')
        }
        if (noRefreshToken) {
          return Promise.reject(error)
        }
        return Promise.reject(refreshError)
      }
    } else if (error.response?.status === 401) {
      const url = error.config?.url ?? ''
      if (!NO_RETRY_URLS.some((u) => url.includes(u))) {
        await useAuthStore.getState().clearAuth()
        router.replace('/(auth)/login')
      }
    }
    return Promise.reject(error)
  }
)

export default api
