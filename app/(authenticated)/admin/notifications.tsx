import { useState } from 'react'
import { View } from 'react-native'
import { Bell } from 'lucide-react-native'
import { useAdminNotifications } from '@/hooks/useAdmin'
import { getApiErrorMessage } from '@/utils/errors'
import { AdminListScreen } from '@/components/AdminListScreen'
import { AdminNotificationRow } from '@/components/admin-rows'
import { FilterPills } from '@/components/admin-list'
import { AppButton, AppCard } from '@/components/ui-kit'
import { AppInput } from '@/components/fields'
import { useBreakpoints } from '@/hooks/useBreakpoints'
import { NOTIFICATION_LABELS } from '@/constants/notification-ui'
import { NOTIFICATION_KINDS } from '@/types/notification'
import type { NotificationKind } from '@/types/notification'
import type { AdminNotificationFilters } from '@/types/admin'

const KIND_OPTIONS: { value: NotificationKind | ''; label: string }[] = [
  { value: '', label: 'Todas' },
  ...NOTIFICATION_KINDS.map((kind) => ({
    value: kind as NotificationKind,
    label: NOTIFICATION_LABELS[kind as NotificationKind],
  })),
]

const UNREAD_OPTIONS = [
  { value: '', label: 'Todas' },
  { value: 'unread', label: 'Sin leer' },
] as const

export default function AdminNotificationsScreen() {
  const { isPhone } = useBreakpoints()
  const [kind, setKind] = useState<NotificationKind | ''>('')
  const [userId, setUserId] = useState('')
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [filters, setFilters] = useState<AdminNotificationFilters>({})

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
  } = useAdminNotifications(filters)

  const entries = data?.pages.flatMap((page) => page.items) ?? []
  const total = data?.pages[0]?.total ?? 0
  const loadMore = () => {
    void fetchNextPage()
  }

  const applyFilters = (
    next: {
      kind?: NotificationKind | ''
      unread?: boolean
    } = {}
  ) => {
    const parsed = Number(userId.trim())
    setFilters({
      kind: (next.kind ?? kind) || undefined,
      user_id: userId.trim() && Number.isFinite(parsed) ? parsed : undefined,
      unread: (next.unread ?? unreadOnly) || undefined,
    })
  }

  const clearFilters = () => {
    setKind('')
    setUserId('')
    setUnreadOnly(false)
    setFilters({})
  }
  const hasFilters = Boolean(filters.kind || filters.user_id || filters.unread)

  return (
    <AdminListScreen
      title="Notificaciones"
      subtitle={
        isLoading ? undefined : `${entries.length} de ${total} en total`
      }
      filters={
        <AppCard>
          <View className={isPhone ? 'gap-3' : 'flex-row items-end gap-3'}>
            <View className="flex-1">
              <AppInput
                label="Cuenta (id)"
                placeholder="Ej. 3"
                keyboardType="number-pad"
                value={userId}
                onChangeText={setUserId}
                onSubmitEditing={() => applyFilters()}
              />
            </View>
            <AppButton onPress={() => applyFilters()}>Filtrar</AppButton>
          </View>
          <FilterPills
            label="Filtrar por evento"
            options={KIND_OPTIONS}
            value={kind}
            onChange={(next) => {
              setKind(next)
              applyFilters({ kind: next })
            }}
          />
          <FilterPills
            label="Filtrar por lectura"
            options={UNREAD_OPTIONS}
            value={unreadOnly ? 'unread' : ''}
            onChange={(next) => {
              setUnreadOnly(next === 'unread')
              applyFilters({ unread: next === 'unread' })
            }}
          />
        </AppCard>
      }
      loading={isLoading}
      loadingLabel="Cargando las notificaciones"
      error={
        isError
          ? getApiErrorMessage(error, 'Error al cargar las notificaciones')
          : null
      }
      retrying={isRefetching}
      onRetry={() => refetch()}
      items={entries}
      keyExtractor={(entry) => String(entry.id)}
      renderRow={(entry, index) => (
        <AdminNotificationRow
          notification={entry}
          first={index === 0}
          last={index === entries.length - 1}
        />
      )}
      empty={{
        icon: Bell,
        title: hasFilters
          ? 'No hay notificaciones con ese filtro'
          : 'Todavía no hay notificaciones',
        description: hasFilters
          ? 'Probá con otro tipo, otra cuenta o con «todas».'
          : 'Cada evento de reserva deja una notificación para el usuario.',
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
