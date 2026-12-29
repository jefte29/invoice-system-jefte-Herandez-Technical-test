import { createContext, useContext } from 'react'
import type { Credentials, SessionUser } from '../../types/auth'

export type SessionState =
  | { status: 'checking' }
  /** No se pudo preguntar al servidor: no se sabe si hay sesión. */
  | { status: 'error'; message: string }
  | { status: 'anonymous'; expired?: boolean }
  | { status: 'authenticated'; user: SessionUser }

export interface Session {
  state: SessionState
  login: (credentials: Credentials) => Promise<void>
  logout: () => Promise<void>
  retry: () => void
}

export const SessionContext = createContext<Session | null>(null)

export function useSession(): Session {
  const session = useContext(SessionContext)
  if (!session) throw new Error('useSession necesita SessionProvider')
  return session
}
