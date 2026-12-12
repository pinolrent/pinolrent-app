import { useEffect } from 'react'
import { AppState, Platform, type AppStateStatus } from 'react-native'
import { Slot } from 'expo-router'
import {
  QueryClient,
  QueryClientProvider,
  focusManager,
  onlineManager,
} from '@tanstack/react-query'
import NetInfo from '@react-native-community/netinfo'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaListener } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import { Uniwind } from 'uniwind'
import { useFonts } from 'expo-font'
import {
  BarlowSemiCondensed_500Medium,
  BarlowSemiCondensed_600SemiBold,
} from '@expo-google-fonts/barlow-semi-condensed'
import { GluestackUIProvider } from '../components/ui/gluestack-ui-provider'
import { THEME_COLORS } from '@/constants/theme-colors'
import { useAuthStore } from '@/stores/auth.store'
import { useThemeStore } from '@/stores/theme.store'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import '../global.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
    },
  },
})

// React Query no adivina el ciclo de vida de la app: sin estas dos conexiones el
// sondeo de no leídas seguía pidiendo red con la app en segundo plano y, al
// volver, la pantalla mostraba datos viejos hasta el staleTime. Con el foco
// conectado, volver a la app refresca lo que esté vencido.
focusManager.setEventListener((handleFocus) => {
  const subscription = AppState.addEventListener(
    'change',
    (status: AppStateStatus) => {
      handleFocus(status === 'active')
    }
  )
  return () => subscription.remove()
})

// Sin red, una consulta no debe esperar los 15 s del timeout para fallar.
onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((state) => {
    setOnline(Boolean(state.isConnected))
  })
)

export default function RootLayout() {
  const loadFromStorage = useAuthStore((s) => s.loadFromStorage)
  const loadTheme = useThemeStore((s) => s.loadTheme)
  const theme = useThemeStore((s) => s.theme)
  const themeLoaded = useThemeStore((s) => s.isLoaded)
  // Sin las fuentes la app se dibuja igual, con la sans del sistema: si la
  // carga falla no se queda en una pantalla en blanco.
  const [fontsLoaded, fontError] = useFonts({
    BarlowSemiCondensed_500Medium,
    BarlowSemiCondensed_600SemiBold,
  })

  useEffect(() => {
    loadFromStorage().catch(() => {
      useAuthStore.setState({ isLoaded: true })
    })
    loadTheme()
    // Las acciones de zustand son estables: el arreglo vacío es correcto y
    // agregarlas solo evita que el linter las reclame.
  }, [loadFromStorage, loadTheme])

  useEffect(() => {
    // El build web sirve su shell por defecto en inglés; el idioma del
    // documento decide comillas, guionado y pronunciación. El shell propio
    // (+html) solo se usa en el modo de exportación estático.
    if (Platform.OS !== 'web') return
    const doc = (
      globalThis as {
        document?: { documentElement?: { lang?: string } }
      }
    ).document
    if (doc?.documentElement) doc.documentElement.lang = 'es'
  }, [])

  if (!themeLoaded || (!fontsLoaded && !fontError)) return null

  return (
    <SafeAreaListener
      onChange={({ insets }) => {
        Uniwind.updateInsets(insets)
      }}
    >
      <GestureHandlerRootView
        style={{ flex: 1, backgroundColor: THEME_COLORS[theme].background }}
      >
        <QueryClientProvider client={queryClient}>
          <GluestackUIProvider mode={theme}>
            <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
            <ErrorBoundary>
              <Slot />
            </ErrorBoundary>
          </GluestackUIProvider>
        </QueryClientProvider>
      </GestureHandlerRootView>
    </SafeAreaListener>
  )
}
