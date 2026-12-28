import { useCallback } from 'react'
import { ErrorMessage } from '../../components/ErrorMessage'
import { useAsync } from '../../hooks/useAsync'
import { customersService } from '../../services/customers'
import type { MonthlyReportParams } from '../../types/report'
import { addMonths, formatMonth } from '../../utils/months'

/** Meses que ofrece la lista: los últimos cinco años. */
const LISTED_MONTHS = 60

interface Props extends MonthlyReportParams {
  currentMonth: string
  onChange: (filters: MonthlyReportParams) => void
}

export function ReportFilters({ fromMonth, toMonth, customerId, currentMonth, onChange }: Props) {
  const customers = useAsync(
    useCallback((signal: AbortSignal) => customersService.list(signal), []),
  )

  const recent = Array.from({ length: LISTED_MONTHS }, (_, index) => addMonths(currentMonth, -index))
  // Un mes escrito a mano en la URL también tiene que aparecer seleccionado
  const months = [...new Set([...recent, fromMonth, toMonth])].sort().reverse()

  const options = months.map((month) => (
    <option key={month} value={month}>
      {formatMonth(month)}
    </option>
  ))

  return (
    <div className="card filters report-filters">
      <label className="field">
        Desde
        <select
          value={fromMonth}
          onChange={(event) => onChange({ fromMonth: event.target.value, toMonth, customerId })}
        >
          {options}
        </select>
      </label>

      <label className="field">
        Hasta
        <select
          value={toMonth}
          onChange={(event) => onChange({ fromMonth, toMonth: event.target.value, customerId })}
        >
          {options}
        </select>
      </label>

      <label className="field">
        Cliente
        <select
          value={customerId ?? ''}
          disabled={customers.loading}
          onChange={(event) =>
            onChange({ fromMonth, toMonth, customerId: event.target.value || undefined })
          }
        >
          <option value="">{customers.loading ? 'Cargando…' : 'Todos'}</option>
          {customers.data?.map((customer) => (
            <option key={customer.id} value={customer.id}>
              {customer.name}
            </option>
          ))}
        </select>
      </label>

      {customers.error && <ErrorMessage message={customers.error} onRetry={customers.retry} />}
    </div>
  )
}
