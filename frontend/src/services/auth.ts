import type { MessageResponse } from '../types/api'
import type { Credentials, SessionUser } from '../types/auth'
import { request } from './http'

export const authService = {
  me: (signal?: AbortSignal) => request<SessionUser>('/auth/me', { signal }),
  login: (credentials: Credentials) =>
    request<MessageResponse & { user: SessionUser }>('/auth/login', {
      method: 'POST',
      body: credentials,
    }),
  logout: () => request<MessageResponse>('/auth/logout', { method: 'POST' }),
}
