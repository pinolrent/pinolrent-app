import { useCallback, useEffect } from 'react'
import Animated from 'react-native-reanimated'
import { FlatList, Text, View } from 'react-native'
import { Link, useLocalSearchParams, useRouter } from 'expo-router'
import { useMyReservations } from '@/hooks/useReservations'
import { useTransientNotice } from '@/hooks/useTransientNotice'
import type { Reservation } from '@/types/reservation'
import { getApiErrorMessage } from '@/utils/errors'
import { ScreenShell } from '@/components/ScreenShell'
import { ListFooter } from '@/components/admin-list'
import { CancelReservationBlock } from '@/components/ReservationActions'
import { ReservationColumns, ReservationRow } from '@/components/rows'
import {
  AppButton,
  AppPressable,
  EmptyState,
  ErrorState,
  SuccessNote,
  AppRefreshControl,
} from '@/components/ui-kit'
import { CalendarDays } from 'lucide-react-native'
import { SkeletonList } from '@/components/Skeleton'
import { useBreakpoints } from '@/hooks/useBreakpoints'
import { useReduceMotion } from '@/hooks/useReduceMotion'
import { enterFade } from '@/constants/motion'

function canCancel(reservation: Reservation) {
  return reservation.status === 'pending' && !reservation.payment
}

export default function ReservationsScreen() {
  const router = useRouter()
  const reduceMotion = useReduceMotion()
  const { contentWidth } = useBreakpoints()
  // La tabla fija 688px de columnas más la celda del auto: por debajo de
  // 880 el auto queda aplastado y las tarjetas leen mejor.
  const showTable = contentWidth >= 880
  const { created } = useLocalSearchParams<{ created?: string }>()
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
  } = useMyReservations()
  const [createdNotice, setCreatedNotice] = useTransientNotice()

  useEffect(() => {
    if (!created) return
    setCreatedNotice(
      `Reserva #${created} creada, espera la respuesta del vendedor`
    )
    router.setParams({ created: '' })
  }, [created, router, setCreatedNotice])

  const reservations = data?.pages.flatMap((page) => page) ?? []
  const pending = reservations.filter((r) => r.status === 'pending').length
  const pendingLabel = `${pending} ${pending === 1 ? 'pendiente' : 'pendientes'}`
  const loadMore = () => {
    void fetchNextPage()
  }

  const errorMessage = isError
    ? getApiErrorMessage(error, 'Error al cargar tus reservas')
    : null

  const detailHref = (id: number) =>
    `/(authenticated)/(buyer)/reservations/${id}`

  const renderItem = useCallback(
    ({ item, index }: { item: Reservation; index: number }) => {
      const cancellable = canCancel(item)

      if (showTable) {
        const last = index === reservations.length - 1

        return (
          <View>
            <ReservationRow
              reservation={item}
              columns
              audience="buyer"
              first={index === 0}
              last={last && !cancellable}
              action={
                <Link href={detailHref(item.id)} asChild>
                  <AppPressable
                    accessibilityRole="link"
                    accessibilityLabel="Ver detalle de la reserva"
                    className="min-h-11 justify-center"
                  >
                    <Text className="text-sm text-primary">Ver detalle</Text>
                  </AppPressable>
                </Link>
              }
            />
            {cancellable && (
              <View
                className={`border-x border-b border-border bg-muted/40 px-4 py-3 ${
                  last ? 'rounded-b-xl' : ''
                }`}
              >
                <CancelReservationBlock reservation={item} />
              </View>
            )}
          </View>
        )
      }

      return (
        <View>
          <ReservationRow
            reservation={item}
            audience="buyer"
            onPress={() => router.push(detailHref(item.id))}
            action={
              cancellable ? (
                <CancelReservationBlock reservation={item} />
              ) : undefined
            }
          />
        </View>
      )
    },
    [reservations.length, showTable, router]
  )

  return (
    <ScreenShell
      title="Mis reservas"
      subtitle={
        isLoading
          ? undefined
          : `${reservations.length} mostradas · ${pendingLabel}`
      }
    >
      {isLoading ? (
        <SkeletonList
          count={4}
          variant="cardRow"
          label="Cargando tus reservas"
        />
      ) : isError ? (
        <ErrorState
          message={errorMessage}
          onRetry={() => refetch()}
          retrying={isRefetching}
          centered
        />
      ) : (
        <Animated.View
          entering={enterFade(reduceMotion)}
          className="flex-1 gap-3"
        >
          <SuccessNote message={createdNotice} />
          <FlatList
            className="flex-1"
            contentContainerStyle={
              showTable
                ? { flexGrow: 1, paddingBottom: 16 }
                : { flexGrow: 1, gap: 12, paddingBottom: 16 }
            }
            data={reservations}
            keyExtractor={(item) => String(item.id)}
            renderItem={renderItem}
            ListHeaderComponent={
              showTable && reservations.length > 0 ? (
                <ReservationColumns audience="buyer" />
              ) : null
            }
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
                icon={CalendarDays}
                title="Todavía no reservaste ningún auto"
                description="Tu próxima reserva aparece acá con su estado y los pasos de pago."
                action={
                  <AppButton
                    onPress={() =>
                      router.push('/(authenticated)/(buyer)/catalog')
                    }
                  >
                    Explorar autos
                  </AppButton>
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
        </Animated.View>
      )}
    </ScreenShell>
  )
}
