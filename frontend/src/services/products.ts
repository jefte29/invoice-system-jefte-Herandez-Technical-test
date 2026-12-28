import type { MessageResponse } from '../types/api'
import type { Product, ProductInput } from '../types/product'
import { request } from './http'

export const productsService = {
  list: (signal?: AbortSignal) => request<Product[]>('/products', { signal }),
  get: (id: string, signal?: AbortSignal) => request<Product>(`/products/${id}`, { signal }),
  // Crear y actualizar no devuelven `message`: la UI muestra su propia notificación
  create: (input: ProductInput) => request<Product>('/products', { method: 'POST', body: input }),
  update: (id: string, input: Partial<ProductInput>) =>
    request<Product>(`/products/${id}`, { method: 'PATCH', body: input }),
  remove: (id: string) => request<MessageResponse>(`/products/${id}`, { method: 'DELETE' }),
}
