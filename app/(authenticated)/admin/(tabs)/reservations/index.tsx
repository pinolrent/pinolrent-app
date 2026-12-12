import { useEffect, useState } from 'react'
import { useLocalSearchParams } from 'expo-router'
import { CalendarDays } from 'lucide-react-native'
import { useAdminReservations } from '@/hooks/useAdmin'
import { useTransientNotice } from '@/hooks/useTransientNotice'
import { getApiErrorMessage } from '@/utils/errors'
import { AdminListScreen } from '@/components/AdminListScreen'
import { AdminReservationRow } from '@/components/admin-rows'
import { FilterPills } from '@/components/admin-list'
import {
  AdminConfirmReservationBlock,
  AdminRequestCorrectionBlock,
} from '@/components/ReservationActions'
import { AppButton, AppCard } from '@/components/ui-kit'
import { STATUS_LABELS } from '@/constants/reservation-ui'
import type { Reservation } from '@/types/reservation'

const STATUS_OPTIONS: { value: Reservation['status'] | ''; label: string }[] = [
  { value: '', label: 'Todas' },
  ...(
    ['pending', 'accepted', 'confirmed', 'rejected', 'cancelled'] as const
  ).map((status) => ({ value: status, label: STATUS_LABELS[status] })),
]

const STATUS_VALUES = STATUS_OPTIONS.map((option) => option.value)

// El aviso de comprobante nuevo y los números del panel llegan con ?status=:
// la lista ya viene filtrada en vez de obligar a buscar la cola a mano.
function statusFromParams(raw?: string): Reservation['status'] | '' {
  return STATUS_VALUES.includes((raw ?? '') as Reservation['status'])
    ? (raw as Reservation['status'])
    : ''
}

export default function AdminReservationsScreen() {
  const params = useLocalSearchParams<{ status?: string }>()
  const paramStatus = statusFromParams(params.status)
  const [status, setStatus] = useState<Reservation['status'] | ''>(paramStatus)

  // Se llega otra vez desde otro aviso: el filtro sigue al enlace.
  useEffect(() => {
    setStatus(paramStatus)
  }, [paramStatus])

  const [notice, setNotice] = useTransientNotice()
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
  } = useAdminReservations({ status: status || undefined })

  const reservations = data?.pages.flatMap((page) => page.items) ?? []
  const total = data?.pages[0]?.total ?? 0
  const loadMore = () => {
    void fetchNextPage()
  }

  return (
    <AdminListScreen
      title="Reservas"
      subtitle={
        isLoading ? undefined : `${reservations.length} de ${total} en total`
      }
      notice={notice}
      filters={
        <AppCard>
          <FilterPills
            label="Filtrar por estado"
            options={STATUS_OPTIONS}
            value={status}
            onChange={(next) => {
              setNotice(null)
              setStatus(next)
            }}
          />
        </AppCard>
      }
      loading={isLoading}
      loadingVariant="card"
      loadingLabel="Cargando las reservas"
      error={
        isError
          ? getApiErrorMessage(error, 'Error al cargar las reservas')
          : null
      }
      retrying={isRefetching}
      onRetry={() => refetch()}
      items={reservations}
      keyExtractor={(reservation) => String(reservation.id)}
      renderRow={(reservation, index) => (
        <AdminReservationRow
          first={index === 0}
          last={index === reservations.length - 1}
          reservation={reservation}
          action={
            reservation.status === 'accepted' ? (
              <>
                <AdminConfirmReservationBlock
                  reservationId={reservation.id}
                  carName={reservation.car_name}
                  onDone={() =>
                    setNotice(`Reserva #${reservation.id} confirmada`)
                  }
                />
                <AdminRequestCorrectionBlock
                  reservationId={reservation.id}
                  carName={reservation.car_name}
                  onDone={() =>
                    setNotice(
                      `Reserva #${reservation.id}: se pidió un comprobante nuevo`
                    )
                  }
                />
              </>
            ) : undefined
          }
        />
      )}
      empty={{
        icon: CalendarDays,
        title: status
          ? 'No hay reservas con ese estado'
          : 'Todavía no hay reservas',
        description: status
          ? 'Probá con otro estado o mirá todas.'
          : 'Cuando un comprador reserve un auto, la solicitud aparece acá.',
        action: status ? (
          <AppButton variant="outline" onPress={() => setStatus('')}>
            Ver todas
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
