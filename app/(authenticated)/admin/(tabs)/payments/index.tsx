import { useEffect, useState } from 'react'
import { useLocalSearchParams } from 'expo-router'
import { Receipt } from 'lucide-react-native'
import { useAdminPayments } from '@/hooks/useAdmin'
import { getApiErrorMessage } from '@/utils/errors'
import { AdminListScreen } from '@/components/AdminListScreen'
import { AdminPaymentRow } from '@/components/admin-rows'
import { FilterPills } from '@/components/admin-list'
import { AppButton, AppCard } from '@/components/ui-kit'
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

  return (
    <AdminListScreen
      title="Pagos"
      subtitle={
        isLoading ? undefined : `${payments.length} de ${total} en total`
      }
      filters={
        <AppCard>
          <FilterPills
            label="Filtrar por estado"
            options={STATUS_OPTIONS}
            value={status}
            onChange={setStatus}
          />
        </AppCard>
      }
      loading={isLoading}
      loadingLabel="Cargando los pagos"
      error={
        isError ? getApiErrorMessage(error, 'Error al cargar los pagos') : null
      }
      retrying={isRefetching}
      onRetry={() => refetch()}
      items={payments}
      keyExtractor={(payment) => String(payment.id)}
      renderRow={(payment, index) => (
        <AdminPaymentRow
          payment={payment}
          first={index === 0}
          last={index === payments.length - 1}
        />
      )}
      empty={{
        icon: Receipt,
        title: status ? 'No hay pagos con ese estado' : 'Todavía no hay pagos',
        description: status
          ? 'Probá con otro estado o mirá todos.'
          : 'Cuando un comprador envíe el comprobante, el pago aparece acá.',
        action: status ? (
          <AppButton variant="outline" onPress={() => setStatus('')}>
            Ver todos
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
