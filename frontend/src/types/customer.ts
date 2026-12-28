import type { IsoDateTimeString } from './api'

/** Longitudes máximas: name 160, taxId 60, email 254, address 300, phone 40. */
export interface CustomerInput {
  name: string
  taxId: string
  email: string
  address: string
  phone: string
}

export interface Customer extends CustomerInput {
  id: string
  createdAt: IsoDateTimeString
  updatedAt: IsoDateTimeString
}
