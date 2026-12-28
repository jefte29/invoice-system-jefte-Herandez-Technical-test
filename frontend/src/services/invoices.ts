import type { MessageResponse } from '../types/api'
import type {
  CreateInvoiceInput,
  Invoice,
  ListInvoicesParams,
  PaginatedInvoices,
  UpdateInvoiceInput,
} from '../types/invoice'
import { request } from './http'

type InvoiceActionResponse = Invoice & MessageResponse

/** Omite los filtros vacíos: el backend rechaza `status=` o `customerId=`. */
function toQuery(params: ListInvoicesParams): string {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') query.set(key, String(value))
  }
  const text = query.toString()
  return text ? `?${text}` : ''
}

function action(id: string, name: 'issue' | 'pay' | 'cancel', body?: unknown) {
  return request<InvoiceActionResponse>(`/invoices/${id}/${name}`, { method: 'POST', body })
}

export const invoicesService = {
  list: (params: ListInvoicesParams = {}, signal?: AbortSignal) =>
    request<PaginatedInvoices>(`/invoices${toQuery(params)}`, { signal }),
  get: (id: string, signal?: AbortSignal) => request<Invoice>(`/invoices/${id}`, { signal }),
  create: (input: CreateInvoiceInput) =>
    request<InvoiceActionResponse>('/invoices', { method: 'POST', body: input }),
  update: (id: string, input: UpdateInvoiceInput) =>
    request<InvoiceActionResponse>(`/invoices/${id}`, { method: 'PATCH', body: input }),
  issue: (id: string) => action(id, 'issue'),
  pay: (id: string) => action(id, 'pay'),
  cancel: (id: string, reason: string) => action(id, 'cancel', { reason }),
}
