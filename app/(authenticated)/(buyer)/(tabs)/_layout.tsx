import { AreaTabs } from '@/components/AreaTabs'
import { buyerNav } from '@/constants/nav'
import { useUnreadNotifications } from '@/hooks/useNotifications'

export default function BuyerTabsLayout() {
  const { data: unreadNotes } = useUnreadNotifications()
  const unread = unreadNotes?.filter((n) => !n.read).length ?? 0

  return (
    <AreaTabs
      area="buyer"
      nav={buyerNav}
      badges={{ '/(authenticated)/(buyer)/notifications': unread }}
      tabs={[
        { name: 'index', title: 'Inicio', icon: 'home' },
        { name: 'catalog/index', title: 'Catálogo', icon: 'catalog' },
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
