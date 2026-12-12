import { memo, type ReactNode } from 'react'
import { Text, View } from 'react-native'
import { ChevronRight } from 'lucide-react-native'
import { useThemeColors } from '@/hooks/useThemeColors'
import { AppPressable, rowSurface } from '@/components/ui-kit'
import { StatusBadge } from '@/components/fields'
import { ProofLink } from '@/components/ProofLink'
import { CarPhoto } from '@/components/rows'
import { formatPricePerDay } from '@/utils/currency'
import { formatApiTimestamp, formatDateRange } from '@/utils/dates'
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_TONES,
} from '@/constants/payment-ui'
import { STATUS_LABELS, STATUS_TONES } from '@/constants/reservation-ui'
import {
  AUDIT_ACTION_LABELS,
  ROLE_LABELS,
  auditTargetLabel,
} from '@/constants/admin-ui'
import { NUMERIC } from '@/constants/typography'
import { NOTIFICATION_LABELS } from '@/constants/notification-ui'
import type {
  AdminCar,
  AdminPayment,
  AdminReservation,
  AdminUser,
  AuditEntry,
} from '@/types/admin'
import type { Notification } from '@/types/notification'
import { notificationAction } from '@/utils/notifications'

function rowClassName(first?: boolean, last?: boolean) {
  return `min-h-20 flex-row items-center gap-3 px-4 py-3 ${rowSurface(first, last)}`
}

function AdminUserRowImpl({
  user,
  onPress,
  first,
  last,
}: {
  user: AdminUser
  onPress?: () => void
  first?: boolean
  last?: boolean
}) {
  const colors = useThemeColors()

  return (
    <AppPressable
      accessibilityRole="button"
      accessibilityLabel={`Cuenta de ${user.email}`}
      onPress={onPress}
      hoverClassName="bg-accent"
      className={rowClassName(first, last)}
    >
      <View className="flex-1 gap-2">
        <Text
          numberOfLines={1}
          className="text-base font-semibold text-foreground"
        >
          {user.email}
        </Text>
        <View className="flex-row flex-wrap items-center gap-2">
          {user.roles.map((role) => (
            <StatusBadge key={role} tone="muted">
              {ROLE_LABELS[role]}
            </StatusBadge>
          ))}
          {user.suspended_at ? (
            <StatusBadge tone="destructive">Suspendida</StatusBadge>
          ) : null}
          {/* El teléfono va con los roles y no en una columna propia: sólo lo
              tienen las cuentas que venden, así que alineado a la derecha el
              ojo leía una columna que se corta. */}
          {user.phone ? (
            <Text style={NUMERIC} className="text-sm text-muted-foreground">
              {user.phone}
            </Text>
          ) : null}
        </View>
      </View>
      <ChevronRight size={20} color={colors.mutedText} />
    </AppPressable>
  )
}

function AdminCarRowImpl({
  car,
  onPress,
  first,
  last,
}: {
  car: AdminCar
  onPress?: () => void
  first?: boolean
  last?: boolean
}) {
  const colors = useThemeColors()

  return (
    <AppPressable
      accessibilityRole="button"
      accessibilityLabel={`Auto ${car.name}`}
      onPress={onPress}
      hoverClassName="bg-accent"
      className={rowClassName(first, last)}
    >
      <CarPhoto uri={car.photo_url} name={car.name} variant="row" />
      <View className="flex-1 gap-1">
        <Text
          numberOfLines={1}
          className="text-base font-semibold text-foreground"
        >
          {car.name}
        </Text>
        <Text style={NUMERIC} className="text-sm text-muted-foreground">
          {formatPricePerDay(car.price_per_day)}
        </Text>
        {car.owner_email ? (
          <Text numberOfLines={1} className="text-xs text-muted-foreground">
            {car.owner_email}
          </Text>
        ) : null}
      </View>
      <StatusBadge tone={car.active ? 'success' : 'muted'}>
        {car.active ? 'Activo' : 'Inactivo'}
      </StatusBadge>
      <ChevronRight size={20} color={colors.mutedText} />
    </AppPressable>
  )
}

function AdminReservationRowImpl({
  reservation,
  action,
  first,
  last,
}: {
  reservation: AdminReservation
  action?: ReactNode
  first?: boolean
  last?: boolean
}) {
  return (
    <View className={rowSurface(first, last)}>
      <View className="min-h-20 flex-row items-center gap-3 px-4 py-3">
        <View className="flex-1 gap-1">
          <View className="flex-row items-center gap-2">
            <StatusBadge tone={STATUS_TONES[reservation.status]}>
              {STATUS_LABELS[reservation.status]}
            </StatusBadge>
            <Text
              numberOfLines={1}
              className="flex-1 text-base font-semibold text-foreground"
            >
              {reservation.car_name ?? `Auto #${reservation.car_id}`}
            </Text>
          </View>
          <Text className="text-xs text-muted-foreground">
            Reserva #{reservation.id} ·{' '}
            {formatDateRange(reservation.start_date, reservation.end_date)}
          </Text>
          {reservation.buyer_email ? (
            <Text numberOfLines={1} className="text-xs text-muted-foreground">
              {reservation.buyer_email}
            </Text>
          ) : null}
        </View>
      </View>
      {action ? (
        <View className="flex-row items-center gap-2 border-t border-border bg-muted/40 px-4 py-3">
          {action}
        </View>
      ) : null}
    </View>
  )
}

function AdminPaymentRowImpl({
  payment,
  first,
  last,
}: {
  payment: AdminPayment
  first?: boolean
  last?: boolean
}) {
  const context = [
    `Pago #${payment.id}`,
    `Reserva #${payment.reservation_id}`,
    payment.car_id ? `Auto #${payment.car_id}` : null,
    payment.buyer_email ?? null,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <View className={rowClassName(first, last)}>
      <View className="flex-1 gap-1">
        <View className="flex-row items-center gap-2">
          <StatusBadge tone={PAYMENT_STATUS_TONES[payment.status]}>
            {PAYMENT_STATUS_LABELS[payment.status]}
          </StatusBadge>
          <Text className="text-base font-semibold text-foreground">
            {PAYMENT_METHOD_LABELS[payment.method]}
          </Text>
        </View>
        <Text numberOfLines={1} className="text-xs text-muted-foreground">
          {context}
        </Text>
      </View>
      <ProofLink url={payment.proof_url} />
    </View>
  )
}

function AdminAuditRowImpl({
  entry,
  first,
  last,
}: {
  entry: AuditEntry
  first?: boolean
  last?: boolean
}) {
  return (
    <View className={rowClassName(first, last)}>
      <View className="flex-1 gap-1">
        <Text className="text-base font-semibold text-foreground">
          {AUDIT_ACTION_LABELS[entry.action] ?? entry.action}
        </Text>
        <Text numberOfLines={1} className="text-xs text-muted-foreground">
          {auditTargetLabel(entry)} ·{' '}
          {entry.actor_email || `Cuenta #${entry.actor_id}`}
        </Text>
      </View>
      <Text style={NUMERIC} className="text-xs text-muted-foreground">
        {formatApiTimestamp(entry.created_at)}
      </Text>
    </View>
  )
}

function AdminNotificationRowImpl({
  notification,
  first,
  last,
}: {
  notification: Notification
  first?: boolean
  last?: boolean
}) {
  return (
    <View className={rowClassName(first, last)}>
      <View className="flex-1 gap-1">
        <Text className="text-base font-semibold text-foreground">
          {NOTIFICATION_LABELS[notification.kind]}
        </Text>
        <Text numberOfLines={1} className="text-xs text-muted-foreground">
          Cuenta #{notification.user_id} · Reserva #
          {notification.reservation_id}
        </Text>
        {notificationAction(notification.kind, 'admin') ? (
          <Text className="text-sm font-semibold text-foreground">
            {notificationAction(notification.kind, 'admin')!.label}
          </Text>
        ) : null}
      </View>
      <View className="flex-row items-center gap-2">
        {notification.read ? null : (
          <StatusBadge tone="warning">Sin leer</StatusBadge>
        )}
        <Text style={NUMERIC} className="text-xs text-muted-foreground">
          {formatApiTimestamp(notification.created_at)}
        </Text>
      </View>
    </View>
  )
}

export const AdminUserRow = memo(AdminUserRowImpl)
export const AdminCarRow = memo(AdminCarRowImpl)
export const AdminReservationRow = memo(AdminReservationRowImpl)
export const AdminPaymentRow = memo(AdminPaymentRowImpl)
export const AdminAuditRow = memo(AdminAuditRowImpl)
export const AdminNotificationRow = memo(AdminNotificationRowImpl)
