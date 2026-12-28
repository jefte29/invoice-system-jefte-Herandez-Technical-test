/** Contrato HTTP común de la API. */

/** Decimal serializado como string ("85.00"). No convertir a number para calcular. */
export type DecimalString = string

/** Fecha comercial sin hora: YYYY-MM-DD. */
export type DateOnlyString = string

/** Instante ISO 8601 con zona horaria. */
export type IsoDateTimeString = string

export interface ApiErrorBody {
  statusCode: number
  message: string
  // Ausentes en el error 500
  code?: string
  path?: string
  timestamp?: string
}

export interface MessageResponse {
  message: string
}
