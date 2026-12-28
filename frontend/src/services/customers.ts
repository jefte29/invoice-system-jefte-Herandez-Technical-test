import type { MessageResponse } from '../types/api'
import type { Customer, CustomerInput } from '../types/customer'
import { request } from './http'

export const customersService = {
  list: (signal?: AbortSignal) => request<Customer[]>('/customers', { signal }),
  get: (id: string, signal?: AbortSignal) => request<Customer>(`/customers/${id}`, { signal }),
  create: (input: CustomerInput) =>
    request<Customer>('/customers', { method: 'POST', body: input }),
  update: (id: string, input: Partial<CustomerInput>) =>
    request<Customer & MessageResponse>(`/customers/${id}`, { method: 'PATCH', body: input }),
  remove: (id: string) => request<MessageResponse>(`/customers/${id}`, { method: 'DELETE' }),
}
