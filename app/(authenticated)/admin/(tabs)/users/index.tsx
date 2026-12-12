import { useState } from 'react'
import { View } from 'react-native'
import { useRouter } from 'expo-router'
import { Users } from 'lucide-react-native'
import { useAdminUsers } from '@/hooks/useAdmin'
import { getApiErrorMessage } from '@/utils/errors'
import { AdminListScreen } from '@/components/AdminListScreen'
import { AdminUserRow } from '@/components/admin-rows'
import { FilterPills } from '@/components/admin-list'
import { AppButton, AppCard } from '@/components/ui-kit'
import { AppInput } from '@/components/fields'
import { useBreakpoints } from '@/hooks/useBreakpoints'
import { ROLE_LABELS } from '@/constants/admin-ui'
import type { Role } from '@/types/auth'
import type { AdminUserFilters } from '@/types/admin'

const ROLE_OPTIONS: { value: Role | ''; label: string }[] = [
  { value: '', label: 'Todas' },
  ...(['buyer', 'seller', 'admin'] as const).map((role) => ({
    value: role,
    label: ROLE_LABELS[role],
  })),
]

export default function AdminUsersScreen() {
  const router = useRouter()
  const { isPhone } = useBreakpoints()
  const [search, setSearch] = useState('')
  const [role, setRole] = useState<Role | ''>('')
  const [filters, setFilters] = useState<AdminUserFilters>({})
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
  } = useAdminUsers(filters)

  const users = data?.pages.flatMap((page) => page.items) ?? []
  const total = data?.pages[0]?.total ?? 0
  const loadMore = () => {
    void fetchNextPage()
  }

  const applyFilters = () => {
    const q = search.trim()
    setFilters({ q: q || undefined, role: role || undefined })
  }

  const clearFilters = () => {
    setSearch('')
    setRole('')
    setFilters({})
  }
  const hasFilters = Boolean(filters.q || filters.role)

  return (
    <AdminListScreen
      title="Usuarios"
      subtitle={isLoading ? undefined : `${users.length} de ${total} en total`}
      filters={
        <AppCard>
          <View className={isPhone ? 'gap-3' : 'flex-row items-end gap-3'}>
            <View className="flex-1">
              <AppInput
                label="Email o id exacto"
                placeholder="vende@ejemplo.com"
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="search"
                value={search}
                onChangeText={setSearch}
                onSubmitEditing={applyFilters}
              />
            </View>
            <AppButton onPress={applyFilters}>Buscar</AppButton>
          </View>
          <FilterPills
            label="Filtrar por rol"
            options={ROLE_OPTIONS}
            value={role}
            onChange={(next) => {
              setRole(next)
              const q = search.trim()
              setFilters({ q: q || undefined, role: next || undefined })
            }}
          />
        </AppCard>
      }
      loading={isLoading}
      loadingVariant="card"
      loadingLabel="Cargando las cuentas"
      error={
        isError
          ? getApiErrorMessage(error, 'Error al cargar las cuentas')
          : null
      }
      retrying={isRefetching}
      onRetry={() => refetch()}
      items={users}
      keyExtractor={(user) => String(user.id)}
      renderRow={(user, index) => (
        <AdminUserRow
          first={index === 0}
          last={index === users.length - 1}
          user={user}
          onPress={() => router.push(`/(authenticated)/admin/users/${user.id}`)}
        />
      )}
      empty={{
        icon: Users,
        title: hasFilters
          ? 'Ninguna cuenta coincide'
          : 'Todavía no hay cuentas',
        description: hasFilters
          ? 'Probá con otro texto o con otro rol.'
          : 'Las cuentas que se registren van a aparecer acá.',
        action: hasFilters ? (
          <AppButton variant="outline" onPress={clearFilters}>
            Limpiar filtros
          </AppButton>
        ) : null,
      }}
      pagination={{
        hasNextPage: Boolean(hasNextPage),
        isFetchingNextPage,
        isFetchNextPageError,
        onLoadMore: loadMore,
      }}
    />
  )
}
