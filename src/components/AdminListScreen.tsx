import type { ReactNode } from 'react'
import { FlatList, View } from 'react-native'
import type { LucideIcon } from 'lucide-react-native'
import { ScreenShell } from '@/components/ScreenShell'
import { ListFooter } from '@/components/admin-list'
import {
  AppRefreshControl,
  EmptyState,
  ErrorState,
  SuccessNote,
} from '@/components/ui-kit'
import { SkeletonList } from '@/components/Skeleton'

export interface AdminListEmpty {
  icon: LucideIcon
  title: string
  description: string
  action?: ReactNode
}

export interface AdminListPagination {
  hasNextPage: boolean
  isFetchingNextPage: boolean
  isFetchNextPageError: boolean
  onLoadMore: () => void
}

// Las seis listas del admin (usuarios, autos, reservas, pagos, auditoría y
// avisos) son la misma pantalla: filtros arriba y una lista paginada que tiene
// que contestar lo mismo en los cuatro estados. La plomería de datos se queda
// en cada pantalla —los filtros son distintos—, pero el marco se escribe una
// sola vez para que el skeleton, el error, el hueco y el pie no se bifurquen.
export function AdminListScreen<T>({
  title,
  subtitle,
  filters,
  notice,
  items,
  keyExtractor,
  renderRow,
  loadingLabel,
  loadingVariant = 'row',
  loading,
  error,
  retrying,
  onRetry,
  empty,
  pagination,
}: {
  title: string
  subtitle?: string
  filters?: ReactNode
  notice?: string | null
  items: T[]
  keyExtractor: (item: T) => string
  renderRow: (item: T, index: number) => ReactNode
  loadingLabel: string
  loadingVariant?: 'card' | 'row' | 'cardRow'
  /** Primera carga: no hay filas todavía y no hay error que mostrar. */
  loading: boolean
  error: string | null
  retrying: boolean
  onRetry: () => void
  empty: AdminListEmpty
  pagination: AdminListPagination
}) {
  return (
    <ScreenShell title={title} subtitle={subtitle}>
      {filters ? <View className="pb-3">{filters}</View> : null}
      {loading ? (
        <SkeletonList count={4} variant={loadingVariant} label={loadingLabel} />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={onRetry}
          retrying={retrying}
          centered
        />
      ) : (
        <View className="flex-1 gap-3">
          <SuccessNote message={notice ?? null} />
          <FlatList
            className="flex-1"
            contentContainerStyle={{ flexGrow: 1, paddingBottom: 16 }}
            data={items}
            keyExtractor={keyExtractor}
            // FlatList exige un elemento, no un nodo cualquiera: el fragmento
            // deja que la fila devuelva lo que necesite.
            renderItem={({ item, index }) => <>{renderRow(item, index)}</>}
            refreshControl={
              <AppRefreshControl refreshing={retrying} onRefresh={onRetry} />
            }
            onEndReached={() => {
              if (pagination.hasNextPage && !pagination.isFetchingNextPage) {
                pagination.onLoadMore()
              }
            }}
            onEndReachedThreshold={0.4}
            ListEmptyComponent={<EmptyState {...empty} />}
            ListFooterComponent={
              <ListFooter
                hasNextPage={pagination.hasNextPage}
                isFetchingNextPage={pagination.isFetchingNextPage}
                isFetchNextPageError={pagination.isFetchNextPageError}
                onLoadMore={pagination.onLoadMore}
              />
            }
          />
        </View>
      )}
    </ScreenShell>
  )
}
