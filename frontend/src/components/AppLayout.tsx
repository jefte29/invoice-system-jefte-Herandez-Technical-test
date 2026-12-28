import { Link, NavLink, Outlet } from 'react-router'
import { Icon } from './Icon'

export function AppLayout() {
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
        </div>
      </header>
      <main id="contenido" className="container">
        <Outlet />
      </main>
    </>
  )
}
