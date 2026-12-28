import type { ApiErrorBody } from '../types/api'

const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:3001/api').replace(/\/+$/, '')

export class ApiError extends Error {
  readonly status: number
  readonly code: string | undefined

  constructor(status: number, message: string, code?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, signal } = options

  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      signal,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch (error) {
    // Una petición cancelada no es un fallo de conexión
    if (signal?.aborted) throw error
    throw new ApiError(0, 'No fue posible conectar con el servidor.')
  }

  const data: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    const errorBody = data as Partial<ApiErrorBody> | null
    throw new ApiError(
      response.status,
      errorBody?.message ?? 'Ha ocurrido un error al procesar la solicitud.',
      errorBody?.code,
    )
  }

  return data as T
}
