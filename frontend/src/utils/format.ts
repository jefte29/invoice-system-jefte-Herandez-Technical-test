import type { DateOnlyString, DecimalString, IsoDateTimeString } from '../types/api'

/** Reordena el texto sin pasar por Date, que desplazaría el día según la zona horaria. */
export function formatDate(date: DateOnlyString): string {
  const [year, month, day] = date.split('-')
  return `${day}/${month}/${year}`
}

/** Muestra el importe tal como lo calculó el backend. */
export function formatMoney(amount: DecimalString, currency: string): string {
  return `${currency} ${amount}`
}

// en-GB da día/mes/año, el mismo orden que formatDate
const dateTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'America/Panama',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

/** Instantes (emisión, pago, anulación) en la hora del negocio. */
export function formatDateTime(instant: IsoDateTimeString): string {
  return dateTime.format(new Date(instant))
}

// en-CA da YYYY-MM-DD
const businessDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Panama',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export function todayInPanama(): DateOnlyString {
  return businessDate.format(new Date())
}

export function addDays(date: DateOnlyString, days: number): DateOnlyString {
  const result = new Date(`${date}T00:00:00Z`)
  result.setUTCDate(result.getUTCDate() + days)
  return result.toISOString().slice(0, 10)
}
