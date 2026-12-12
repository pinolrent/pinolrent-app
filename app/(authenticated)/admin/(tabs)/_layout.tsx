import { AreaTabs } from '@/components/AreaTabs'
import { adminNav } from '@/constants/nav'

export default function AdminTabsLayout() {
  return (
    <AreaTabs
      area="admin"
      nav={adminNav}
      tabs={[
        { name: 'index', title: 'Panel', icon: 'panel' },
        { name: 'reservations/index', title: 'Reservas', icon: 'reservations' },
        { name: 'users/index', title: 'Usuarios', icon: 'users' },
        { name: 'cars/index', title: 'Autos', icon: 'cars' },
        { name: 'payments/index', title: 'Pagos', icon: 'payments' },
        { name: 'profile', title: 'Perfil', icon: 'profile' },
      ]}
    />
  )
}
