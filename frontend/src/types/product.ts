import type { DecimalString, IsoDateTimeString } from './api'

/** Tasas de ITBMS que acepta el backend. Las respuestas llegan como "7.00". */
export const TAX_RATES = ['0.00', '7.00', '10.00', '15.00'] as const

/** Longitudes máximas: code 60, name 160. */
export interface ProductInput {
  code: string
  name: string
  description?: string | null
  /** No negativo, máximo 2 decimales. */
  unitPrice: DecimalString
  taxRate: DecimalString
}

export interface Product extends ProductInput {
  id: string
  description: string | null
  currency: 'USD'
  createdAt: IsoDateTimeString
  updatedAt: IsoDateTimeString
}
