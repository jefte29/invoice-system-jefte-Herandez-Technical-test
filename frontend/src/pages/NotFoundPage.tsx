import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <div className="card state">
      <h1>Página no encontrada</h1>
      <Link to="/facturas" className="button button-primary">
        Ir a facturas
      </Link>
    </div>
  )
}
