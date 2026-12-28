import type { DecimalString } from './api'

export interface MonthlyReportParams {
  /** YYYY-MM, incluidos ambos extremos. */
  fromMonth: string
  toMonth: string
  customerId?: string
}

export interface MonthlyReportRow {
  month: string
  customerId: string
  customerName: string
  invoiceCount: number
  invoicedTotal: DecimalString
  collectedTotal: DecimalString
  pendingTotal: DecimalString
}
