import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { authService } from '../../services/auth'
import { ApiError, onSessionExpired } from '../../services/http'
import type { Credentials } from '../../types/auth'
import { SessionContext, type SessionState } from './session'

/**
 * Estado de la sesión. El token vive en una cookie HttpOnly: aquí solo se guarda quién es,
 * y siempre se le pregunta al backend, que es quien decide.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SessionState>({ status: 'checking' })
  const [check, setCheck] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    authService.me(controller.signal).then(
      (user) => {
        if (!controller.signal.aborted) setState({ status: 'authenticated', user })
      },
      (error: unknown) => {
        if (controller.signal.aborted) return
        if (error instanceof ApiError && error.status === 401) {
          setState({ status: 'anonymous' })
        } else {
          const message = error instanceof Error ? error.message : 'Error inesperado.'
          setState({ status: 'error', message })
        }
      },
    )
    return () => controller.abort()
  }, [check])

  const retry = useCallback(() => {
    setState({ status: 'checking' })
    setCheck((value) => value + 1)
  }, [])

  useEffect(
    () =>
      // Cualquier petición puede descubrir que el token venció
      onSessionExpired(() =>
        setState((current) =>
          current.status === 'authenticated' ? { status: 'anonymous', expired: true } : current,
        ),
      ),
    [],
  )

  useEffect(() => {
    // Una página restaurada con "atrás" conserva su estado: se oculta y se vuelve a comprobar
    function revalidate(event: PageTransitionEvent) {
      if (event.persisted) retry()
    }
    window.addEventListener('pageshow', revalidate)
    return () => window.removeEventListener('pageshow', revalidate)
  }, [retry])

  const login = useCallback(async (credentials: Credentials) => {
    const { user } = await authService.login(credentials)
    setState({ status: 'authenticated', user })
  }, [])

  const logout = useCallback(async () => {
    // Si falla, la cookie sigue ahí: no se finge que la sesión se cerró
    await authService.logout()
    setState({ status: 'anonymous' })
  }, [])

  const session = useMemo(() => ({ state, login, logout, retry }), [state, login, logout, retry])

  return <SessionContext value={session}>{children}</SessionContext>
}
