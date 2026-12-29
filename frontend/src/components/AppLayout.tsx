import { Link, NavLink, Outlet } from 'react-router'
import { useSession } from '../features/auth/session'
import { Icon } from './Icon'
import { UserMenu } from './UserMenu'

export function AppLayout() {
  const { state } = useSession()
  const email = state.status === 'authenticated' ? state.user.email : undefined

  return (
    <>
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      <header className="app-header">
        <div className="container app-header-inner">
          <Link to="/facturas" className="brand">
            <span className="brand-mark" aria-hidden="true">
              I
            </span>
            Invoicer
          </Link>
          <nav aria-label="Principal" className="main-nav">
            <NavLink to="/facturas" className="nav-link">
              <Icon name="invoices" />
              Facturas
            </NavLink>
            <NavLink to="/clientes" className="nav-link">
              <Icon name="customers" />
              Clientes
            </NavLink>
            <NavLink to="/productos" className="nav-link">
              <Icon name="products" />
              Productos
            </NavLink>
            <NavLink to="/reportes" className="nav-link">
              <Icon name="reports" />
              Reportes
            </NavLink>
          </nav>
          {email && <UserMenu email={email} />}
        </div>
      </header>
      <main id="contenido" className="container">
        <Outlet />
      </main>
    </>
  )
}
