import { Navigate, Outlet, useLocation } from 'react-router'
import { ErrorMessage } from '../../components/ErrorMessage'
import { useSession } from './session'

/** Guarda de navegación. La protección real de los datos la hace el backend. */
export function RequireAuth() {
  const { state, retry } = useSession()
  const location = useLocation()

  if (state.status === 'authenticated') return <Outlet />
  if (state.status === 'anonymous') {
    // Se recuerda a dónde iba para volver después de entrar; no tras cerrar sesión
    const from =
      location.pathname === '/salir' ? undefined : `${location.pathname}${location.search}`
    return <Navigate to="/login" replace state={{ from, expired: state.expired }} />
  }
  return (
    <main className="session-screen">
      {state.status === 'error' ? (
        <ErrorMessage message={state.message} onRetry={retry} />
      ) : (
        <p className="muted" role="status">
          Comprobando sesión…
        </p>
      )}
    </main>
  )
}
