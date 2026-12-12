import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Car } from 'lucide-react-native'
import { useAdminCars } from '@/hooks/useAdmin'
import { useTransientNotice } from '@/hooks/useTransientNotice'
import { getApiErrorMessage } from '@/utils/errors'
import { AdminListScreen } from '@/components/AdminListScreen'
import { AdminCarRow } from '@/components/admin-rows'
import { FilterPills } from '@/components/admin-list'
import { AppButton, AppCard } from '@/components/ui-kit'
import { AppInput } from '@/components/fields'
import { useBreakpoints } from '@/hooks/useBreakpoints'
import type { AdminCarFilters } from '@/types/admin'

const ACTIVE_OPTIONS = [
  { value: '', label: 'Todos' },
  { value: 'active', label: 'Activos' },
  { value: 'inactive', label: 'Inactivos' },
] as const

type ActiveFilter = 'active' | 'inactive' | ''

export default function AdminCarsScreen() {
  const router = useRouter()
  const { isPhone } = useBreakpoints()
  const { deleted } = useLocalSearchParams<{ deleted?: string }>()
  const [notice, setNotice] = useTransientNotice()
  const [search, setSearch] = useState('')
  const [active, setActive] = useState<ActiveFilter>('')
  const [filters, setFilters] = useState<AdminCarFilters>({})

  useEffect(() => {
    if (deleted) setNotice('Auto eliminado')
  }, [deleted, setNotice])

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
  } = useAdminCars(filters)

  const cars = data?.pages.flatMap((page) => page.items) ?? []
  const total = data?.pages[0]?.total ?? 0
  const loadMore = () => {
    void fetchNextPage()
  }

  const applyFilters = (nextActive: ActiveFilter = active) => {
    const q = search.trim()
    setFilters({
      q: q || undefined,
      active:
        nextActive === 'active'
          ? true
          : nextActive === 'inactive'
            ? false
            : undefined,
    })
  }

  const clearFilters = () => {
    setSearch('')
    setActive('')
    setFilters({})
  }
  const hasFilters = Boolean(filters.q) || filters.active !== undefined

  return (
    <AdminListScreen
      title="Autos"
      subtitle={isLoading ? undefined : `${cars.length} de ${total} en total`}
      notice={notice}
      filters={
        <AppCard>
          <View className={isPhone ? 'gap-3' : 'flex-row items-end gap-3'}>
            <View className="flex-1">
              <AppInput
                label="Buscar"
                placeholder="Nombre o id exacto"
                returnKeyType="search"
                value={search}
                onChangeText={setSearch}
                onSubmitEditing={() => applyFilters()}
              />
            </View>
            <AppButton onPress={() => applyFilters()}>Buscar</AppButton>
          </View>
          <FilterPills
            label="Filtrar por estado"
            options={ACTIVE_OPTIONS}
            value={active}
            onChange={(next) => {
              setActive(next)
              applyFilters(next)
            }}
          />
        </AppCard>
      }
      loading={isLoading}
      loadingLabel="Cargando los autos"
      error={
        isError ? getApiErrorMessage(error, 'Error al cargar los autos') : null
      }
      retrying={isRefetching}
      onRetry={() => refetch()}
      items={cars}
      keyExtractor={(car) => String(car.id)}
      renderRow={(car, index) => (
        <AdminCarRow
          first={index === 0}
          last={index === cars.length - 1}
          car={car}
          onPress={() => router.push(`/(authenticated)/admin/cars/${car.id}`)}
        />
      )}
      empty={{
        icon: Car,
        title: hasFilters ? 'Ningún auto coincide' : 'Todavía no hay autos',
        description: hasFilters
          ? 'Probá con otro texto o cambió el filtro de estado.'
          : 'Los autos que publiquen los vendedores aparecen acá.',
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
