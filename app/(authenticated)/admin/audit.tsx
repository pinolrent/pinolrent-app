import { useState } from 'react'
import { View } from 'react-native'
import { History } from 'lucide-react-native'
import { useAdminAudit } from '@/hooks/useAdmin'
import { getApiErrorMessage } from '@/utils/errors'
import { AdminListScreen } from '@/components/AdminListScreen'
import { AdminAuditRow } from '@/components/admin-rows'
import { FilterPills } from '@/components/admin-list'
import { AppButton, AppCard } from '@/components/ui-kit'
import { AppInput } from '@/components/fields'
import { useBreakpoints } from '@/hooks/useBreakpoints'
import {
  ADMIN_ACTIONS,
  type AdminAction,
  type AdminAuditFilters,
} from '@/types/admin'
import { AUDIT_ACTION_LABELS } from '@/constants/admin-ui'

const ACTION_OPTIONS: { value: AdminAction | ''; label: string }[] = [
  { value: '', label: 'Todas' },
  ...ADMIN_ACTIONS.map((action) => ({
    value: action,
    label: AUDIT_ACTION_LABELS[action],
  })),
]

export default function AdminAuditScreen() {
  const { isPhone } = useBreakpoints()
  const [action, setAction] = useState<AdminAction | ''>('')
  const [actorId, setActorId] = useState('')
  const [filters, setFilters] = useState<AdminAuditFilters>({})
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
  } = useAdminAudit(filters)

  const entries = data?.pages.flatMap((page) => page.items) ?? []
  const total = data?.pages[0]?.total ?? 0
  const loadMore = () => {
    void fetchNextPage()
  }

  const applyFilters = (
    nextAction: AdminAction | '' = action,
    nextActor: string = actorId
  ) => {
    const parsed = Number(nextActor.trim())
    setFilters({
      action: nextAction || undefined,
      actor_id:
        nextActor.trim() && Number.isFinite(parsed) ? parsed : undefined,
    })
  }

  const clearFilters = () => {
    setAction('')
    setActorId('')
    setFilters({})
  }
  const hasFilters = Boolean(filters.action || filters.actor_id)

  return (
    <AdminListScreen
      title="Auditoría"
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
                value={actorId}
                onChangeText={setActorId}
                onSubmitEditing={() => applyFilters()}
              />
            </View>
            <AppButton onPress={() => applyFilters()}>Filtrar</AppButton>
          </View>
          <FilterPills
            label="Filtrar por acción"
            options={ACTION_OPTIONS}
            value={action}
            onChange={(next) => {
              setAction(next)
              applyFilters(next)
            }}
          />
        </AppCard>
      }
      loading={isLoading}
      loadingLabel="Cargando la auditoría"
      error={
        isError
          ? getApiErrorMessage(error, 'Error al cargar la auditoría')
          : null
      }
      retrying={isRefetching}
      onRetry={() => refetch()}
      items={entries}
      keyExtractor={(entry) => String(entry.id)}
      renderRow={(entry, index) => (
        <AdminAuditRow
          entry={entry}
          first={index === 0}
          last={index === entries.length - 1}
        />
      )}
      empty={{
        icon: History,
        title: hasFilters
          ? 'No hay movimientos con ese filtro'
          : 'Todavía no hay movimientos',
        description: hasFilters
          ? 'Probá con otra acción u otra cuenta.'
          : 'Cada acción de un admin queda registrada acá.',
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
