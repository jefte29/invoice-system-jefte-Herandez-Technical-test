import type { DateOnlyString, DecimalString, IsoDateTimeString } from './api'

export const INVOICE_STATUSES = ['BORRADOR', 'EMITIDA', 'PAGADA', 'ANULADA'] as const

export type InvoiceStatus = (typeof INVOICE_STATUSES)[number]

export interface InvoiceLineInput {
  productId: string
  /** Mayor que cero, máximo 3 decimales. */
  quantity: DecimalString
  /**
   * Si se omiten, el backend toma el valor ACTUAL del catálogo, también al
   * editar un borrador: reenviarlos para conservar un precio o tasa ya guardados.
   */
  unitPrice?: DecimalString
  taxRate?: DecimalString
}

export interface CreateInvoiceInput {
  customerId: string
  issueDate: DateOnlyString
  dueDate: DateOnlyString
  lines: InvoiceLineInput[]
}

/** `lines`, si se envía, reemplaza todas las líneas. */
export type UpdateInvoiceInput = Partial<CreateInvoiceInput>

export interface InvoiceLine {
  id?: string
  productId: string
  productCodeSnapshot: string
  productNameSnapshot: string
  descriptionSnapshot: string | null
  quantity: DecimalString
  unitPrice: DecimalString
  taxRate: DecimalString
  lineSubtotal: DecimalString
  lineTax: DecimalString
  lineTotal: DecimalString
}

export interface Invoice {
  id: string
  customerId: string
  /** null mientras es borrador. */
  number: string | null
  status: InvoiceStatus
  issueDate: DateOnlyString
  dueDate: DateOnlyString
  customerNameSnapshot: string
  customerTaxIdSnapshot: string
  customerAddressSnapshot: string
  currency: 'USD'
  subtotal: DecimalString
  taxTotal: DecimalString
  total: DecimalString
  issuedAt: IsoDateTimeString | null
  paidAt: IsoDateTimeString | null
  cancelledAt: IsoDateTimeString | null
  cancellationReason: string | null
  lines: InvoiceLine[]
  createdAt: IsoDateTimeString
  updatedAt: IsoDateTimeString
}

export interface ListInvoicesParams {
  page?: number
  /** Máximo 100; por defecto 10. */
  pageSize?: number
  status?: InvoiceStatus
  customerId?: string
}

export interface PaginatedInvoices {
  items: Invoice[]
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
}
