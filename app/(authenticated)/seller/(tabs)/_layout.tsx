import { AreaTabs } from '@/components/AreaTabs'
import { sellerNav } from '@/constants/nav'
import { useUnreadNotifications } from '@/hooks/useNotifications'

export default function SellerTabsLayout() {
  const { data: unreadNotes } = useUnreadNotifications()
  const unread = unreadNotes?.filter((n) => !n.read).length ?? 0

  return (
    <AreaTabs
      area="seller"
      nav={sellerNav}
      badges={{ '/(authenticated)/seller/notifications': unread }}
      tabs={[
        { name: 'index', title: 'Inicio', icon: 'home' },
        { name: 'cars/index', title: 'Mis autos', icon: 'cars' },
        { name: 'reservations/index', title: 'Reservas', icon: 'reservations' },
        {
          name: 'notifications',
          title: 'Avisos',
          icon: 'notifications',
          badge: unread,
        },
        { name: 'profile', title: 'Perfil', icon: 'profile' },
      ]}
    />
  )
}
