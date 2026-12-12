import { View } from 'react-native'
import { Tabs } from 'expo-router'
import { NAV_ICONS } from '@/components/nav-icons'
import { TabIcon } from '@/components/TabIcon'
import { tabBarColors } from '@/components/tab-bar'
import { Sidebar } from '@/components/SideNav'
import { LoadingState } from '@/components/ui-kit'
import type { NavItem } from '@/constants/nav'
import { useAuthStore } from '@/stores/auth.store'
import { useThemeStore } from '@/stores/theme.store'
import { useBreakpoints } from '@/hooks/useBreakpoints'
import { useReduceMotion } from '@/hooks/useReduceMotion'

export interface AreaTab {
  /** Archivo dentro del grupo `(tabs)`, tal como lo ve expo-router. */
  name: string
  title: string
  icon: keyof typeof NAV_ICONS
  /** Avisos sin leer: si es 0, la pestaña no dibuja contador. */
  badge?: number
}

// Las tres áreas (comprador, vendedor, admin) son la misma pantalla: sidebar en
// escritorio, tab bar en mobile y la guarda del rol. Antes eran tres archivos de
// 96 líneas que sólo diferían en los datos; esto evita que un cambio de
// navegación llegue a dos de las tres.
export function AreaTabs({
  area,
  nav,
  tabs,
  badges,
}: {
  area: 'buyer' | 'seller' | 'admin'
  nav: NavItem[]
  tabs: AreaTab[]
  badges?: Record<string, number>
}) {
  const token = useAuthStore((s) => s.token)
  const user = useAuthStore((s) => s.user)
  const isLoaded = useAuthStore((s) => s.isLoaded)
  const theme = useThemeStore((s) => s.theme)
  const { isDesktop } = useBreakpoints()
  const reduceMotion = useReduceMotion()

  if (!isLoaded) {
    return <LoadingState />
  }

  return (
    <View className="flex-1 flex-row bg-background">
      <Sidebar items={nav} badges={badges} />
      <View className="flex-1">
        <Tabs
          screenOptions={{
            headerShown: false,
            ...(isDesktop
              ? { tabBarStyle: { display: 'none' } }
              : tabBarColors(theme)),
            // Cambiar de pestaña era un corte seco entre dos pantallas
            // completas; el fundido dura lo que el resto de la app.
            animation: reduceMotion ? 'none' : 'fade',
          }}
        >
          <Tabs.Protected
            guard={!!token && Boolean(user?.roles?.includes(area))}
          >
            {tabs.map((tab) => (
              <Tabs.Screen
                key={tab.name}
                name={tab.name}
                options={{
                  title: tab.title,
                  tabBarBadge:
                    tab.badge && tab.badge > 0 ? tab.badge : undefined,
                  tabBarIcon: ({ color }) => (
                    <TabIcon Icon={NAV_ICONS[tab.icon]} color={color} />
                  ),
                }}
              />
            ))}
          </Tabs.Protected>
        </Tabs>
      </View>
    </View>
  )
}
