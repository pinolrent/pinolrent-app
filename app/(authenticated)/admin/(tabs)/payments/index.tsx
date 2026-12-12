import { useEffect, useState } from 'react'
import { FlatList, View } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import { useAdminPayments } from '@/hooks/useAdmin'
import { getApiErrorMessage } from '@/utils/errors'
import { ScreenShell } from '@/components/ScreenShell'
import { AdminPaymentRow } from '@/components/admin-rows'
import { ListFooter, FilterPills } from '@/components/admin-list'
import { Receipt } from 'lucide-react-native'
import {
  AppButton,
  AppCard,
  AppRefreshControl,
  EmptyState,
  ErrorState,
} from '@/components/ui-kit'
import { SkeletonList } from '@/components/Skeleton'
import { PAYMENT_STATUS_LABELS } from '@/constants/payment-ui'
import type { Payment } from '@/types/payment'

const STATUS_OPTIONS: { value: Payment['status'] | ''; label: string }[] = [
  { value: '', label: 'Todos' },
  ...(['pending', 'approved', 'rejected'] as const).map((status) => ({
    value: status,
    label: PAYMENT_STATUS_LABELS[status],
  })),
]

const STATUS_VALUES = STATUS_OPTIONS.map((option) => option.value)

// Los números del panel llegan con ?status=: la lista se abre ya filtrada.
function statusFromParams(raw?: string): Payment['status'] | '' {
  return STATUS_VALUES.includes((raw ?? '') as Payment['status'])
    ? (raw as Payment['status'])
    : ''
}

export default function AdminPaymentsScreen() {
  const params = useLocalSearchParams<{ status?: string }>()
  const paramStatus = statusFromParams(params.status)
  const [status, setStatus] = useState<Payment['status'] | ''>(paramStatus)

  useEffect(() => {
    setStatus(paramStatus)
  }, [paramStatus])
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
  } = useAdminPayments({ status: status || undefined })

  const payments = data?.pages.flatMap((page) => page.items) ?? []
  const total = data?.pages[0]?.total ?? 0
  const loadMore = () => {
    void fetchNextPage()
  }

  const errorMessage = isError
    ? getApiErrorMessage(error, 'Error al cargar los pagos')
    : null

  return (
    <ScreenShell
      title="Pagos"
      subtitle={
        isLoading ? undefined : `${payments.length} de ${total} en total`
      }
    >
      <View className="pb-3">
        <AppCard>
          <FilterPills
            label="Filtrar por estado"
            options={STATUS_OPTIONS}
            value={status}
            onChange={setStatus}
          />
        </AppCard>
      </View>
      {isLoading ? (
        <SkeletonList count={4} variant="row" label="Cargando los pagos" />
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
          data={payments}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item, index }) => (
            <AdminPaymentRow
              payment={item}
              first={index === 0}
              last={index === payments.length - 1}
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
              icon={Receipt}
              title={
                status ? 'No hay pagos con ese estado' : 'Todavía no hay pagos'
              }
              description={
                status
                  ? 'Probá con otro estado o mirá todos.'
                  : 'Cuando un comprador envíe el comprobante, el pago aparece acá.'
              }
              action={
                status ? (
                  <AppButton variant="outline" onPress={() => setStatus('')}>
                    Ver todos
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
