import type { DecimalString } from '../types/api'

/**
 * Vista previa de importes con enteros (BigInt), sin coma flotante.
 * Replica el redondeo del backend (por línea, mitad hacia arriba), pero el
 * importe que vale es el que devuelve la API al guardar.
 */
export const QUANTITY_PATTERN = /^(?=.*[1-9])\d{1,9}(?:\.\d{1,3})?$/
export const PRICE_PATTERN = /^\d{1,10}(?:\.\d{1,2})?$/

export interface Amounts {
  subtotal: bigint
  tax: bigint
  total: bigint
}

function toScaled(value: string, decimals: number): bigint {
  const [whole, fraction = ''] = value.split('.')
  return BigInt(whole + fraction.padEnd(decimals, '0'))
}

/** Devuelve centavos, o undefined si la línea todavía está incompleta. */
export function previewLine(
  quantity: DecimalString,
  unitPrice: DecimalString,
  taxRate: DecimalString,
): Amounts | undefined {
  if (!QUANTITY_PATTERN.test(quantity) || !PRICE_PATTERN.test(unitPrice) || !taxRate) return

  const subtotal = (toScaled(unitPrice, 2) * toScaled(quantity, 3) + 500n) / 1000n
  // La tasa en centésimas (7.00 -> 700) sobre 10 000
  const tax = (subtotal * toScaled(taxRate, 2) + 5000n) / 10000n
  return { subtotal, tax, total: subtotal + tax }
}

export function centsToDecimal(cents: bigint): DecimalString {
  return `${cents / 100n}.${String(cents % 100n).padStart(2, '0')}`
}
