import { useCallback, useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router'
import { ErrorMessage } from '../../components/ErrorMessage'
import { useSession } from './session'

/**
 * Cerrar sesión es una navegación: así el aviso de "cambios sin guardar" de un formulario
 * se muestra antes de perder nada.
 */
export function LogoutPage() {
  const { logout } = useSession()
  const state = useLocation().state as { confirmed?: boolean } | null
  const confirmed = Boolean(state?.confirmed)
  const [error, setError] = useState<string>()

  const close = useCallback(() => {
    logout().catch((caught: unknown) => {
      setError(caught instanceof Error ? caught.message : 'Error inesperado.')
    })
  }, [logout])

  useEffect(() => {
    if (confirmed) close()
  }, [confirmed, close])

  // Escribir /salir en la barra de direcciones no cierra la sesión
  if (!confirmed) return <Navigate to="/facturas" replace />

  return error ? (
    <ErrorMessage
      message={error}
      onRetry={() => {
        setError(undefined)
        close()
      }}
    />
  ) : (
    <p className="card state" role="status">
      Cerrando sesión…
    </p>
  )
}
