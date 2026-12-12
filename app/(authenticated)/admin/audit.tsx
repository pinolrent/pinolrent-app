import { useState } from 'react'
import { FlatList, View } from 'react-native'
import { useAdminAudit } from '@/hooks/useAdmin'
import { getApiErrorMessage } from '@/utils/errors'
import { ScreenShell } from '@/components/ScreenShell'
import { AdminAuditRow } from '@/components/admin-rows'
import { ListFooter, FilterPills } from '@/components/admin-list'
import { History } from 'lucide-react-native'
import {
  AppButton,
  AppCard,
  AppRefreshControl,
  EmptyState,
  ErrorState,
} from '@/components/ui-kit'
import { AppInput } from '@/components/fields'
import { SkeletonList } from '@/components/Skeleton'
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

  const errorMessage = isError
    ? getApiErrorMessage(error, 'Error al cargar la auditoría')
    : null

  const clearFilters = () => {
    setAction('')
    setActorId('')
    setFilters({})
  }
  const hasFilters = Boolean(filters.action || filters.actor_id)

  return (
    <ScreenShell
      title="Auditoría"
      subtitle={
        isLoading ? undefined : `${entries.length} de ${total} en total`
      }
    >
      <View className="pb-3">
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
      </View>
      {isLoading ? (
        <SkeletonList count={4} variant="row" label="Cargando la auditoría" />
      ) : isError ? (
        <ErrorState
          message={errorMessage}
          onRetry={() => refetch()}
          retrying={isRefetching}
          centered
        />
      ) : (
        <FlatList
          className="flex-1"
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 16 }}
          data={entries}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item, index }) => (
            <AdminAuditRow
              entry={item}
              first={index === 0}
              last={index === entries.length - 1}
            />
          )}
          refreshControl={
            <AppRefreshControl
              refreshing={isRefetching}
              onRefresh={() => refetch()}
            />
          }
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) loadMore()
          }}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={
            <EmptyState
              icon={History}
              title={
                hasFilters
                  ? 'No hay movimientos con ese filtro'
                  : 'Todavía no hay movimientos'
              }
              description={
                hasFilters
                  ? 'Probá con otra acción u otra cuenta.'
                  : 'Cada acción de un admin queda registrada acá.'
              }
              action={
                hasFilters ? (
                  <AppButton variant="outline" onPress={clearFilters}>
                    Limpiar filtros
                  </AppButton>
                ) : null
              }
            />
          }
          ListFooterComponent={
            <ListFooter
              hasNextPage={Boolean(hasNextPage)}
              isFetchingNextPage={isFetchingNextPage}
              isFetchNextPageError={isFetchNextPageError}
              onLoadMore={loadMore}
            />
          }
        />
      )}
    </ScreenShell>
  )
}
