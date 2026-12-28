import { useCallback } from 'react'
import { ErrorMessage } from '../../components/ErrorMessage'
import { useAsync } from '../../hooks/useAsync'
import { customersService } from '../../services/customers'
import { INVOICE_STATUSES, type InvoiceStatus } from '../../types/invoice'

interface Props {
  status: InvoiceStatus | undefined
  customerId: string | undefined
  onChange: (filters: { status?: InvoiceStatus; customerId?: string }) => void
}

export function InvoiceFilters({ status, customerId, onChange }: Props) {
  const customers = useAsync(
    useCallback((signal: AbortSignal) => customersService.list(signal), []),
  )

  return (
    <div className="card filters">
      <label className="field">
        Estado
        <select
          value={status ?? ''}
          onChange={(event) =>
            onChange({
              status: INVOICE_STATUSES.find((value) => value === event.target.value),
              customerId,
            })
          }
        >
          <option value="">Todos</option>
          {INVOICE_STATUSES.map((value) => (
            <option key={value} value={value}>
              {value.charAt(0) + value.slice(1).toLowerCase()}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        Cliente
        <select
          value={customerId ?? ''}
          disabled={customers.loading}
          onChange={(event) => onChange({ status, customerId: event.target.value || undefined })}
        >
          <option value="">{customers.loading ? 'Cargando…' : 'Todos'}</option>
          {customers.data?.map((customer) => (
            <option key={customer.id} value={customer.id}>
              {customer.name}
            </option>
          ))}
        </select>
      </label>

      {customers.error && (
        <ErrorMessage message={customers.error} onRetry={customers.retry} />
      )}
    </div>
  )
}
