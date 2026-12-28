import type { MonthlyReportParams, MonthlyReportRow } from '../types/report'
import { request } from './http'

export const reportsService = {
  monthly: ({ fromMonth, toMonth, customerId }: MonthlyReportParams, signal?: AbortSignal) => {
    const query = new URLSearchParams({ fromMonth, toMonth })
    // El backend rechaza `customerId=` vacío
    if (customerId) query.set('customerId', customerId)
    return request<MonthlyReportRow[]>(`/reports/monthly?${query}`, { signal })
  },
}
