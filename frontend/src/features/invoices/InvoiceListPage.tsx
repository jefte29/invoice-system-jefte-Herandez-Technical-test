import { useCallback } from 'react'
import { useSearchParams } from 'react-router'
import { ErrorMessage } from '../../components/ErrorMessage'
import { PageHeader } from '../../components/PageHeader'
import { Pagination } from '../../components/Pagination'
import { useAsync } from '../../hooks/useAsync'
import { invoicesService } from '../../services/invoices'
import { INVOICE_STATUSES, type InvoiceStatus } from '../../types/invoice'
import { InvoiceFilters } from './InvoiceFilters'
import { InvoiceTable } from './InvoiceTable'

const PAGE_SIZE = 10

export function InvoiceListPage() {
  // Filtros y página viven en la URL: se conservan al volver y al recargar
  const [searchParams, setSearchParams] = useSearchParams()
  const status = INVOICE_STATUSES.find((value) => value === searchParams.get('estado'))
  const customerId = searchParams.get('cliente') || undefined
  const page = Math.max(1, Math.trunc(Number(searchParams.get('pagina'))) || 1)

  const { data, error, loading, retry } = useAsync(
    useCallback(
      (signal: AbortSignal) =>
        invoicesService.list({ page, pageSize: PAGE_SIZE, status, customerId }, signal),
      [page, status, customerId],
    ),
  )

  function update(next: { status?: InvoiceStatus; customerId?: string; page?: number }) {
    const query = new URLSearchParams()
    if (next.status) query.set('estado', next.status)
    if (next.customerId) query.set('cliente', next.customerId)
    if (next.page && next.page > 1) query.set('pagina', String(next.page))
    setSearchParams(query)
  }

  const filtered = Boolean(status || customerId)

  return (
    <section className="stack">
      <PageHeader
        icon="invoices"
        title="Facturas"
        description="Emite, cobra y da seguimiento a tus facturas."
        action={{ to: '/facturas/nueva', label: 'Nueva factura' }}
      />
      {/* Cambiar un filtro vuelve a la primera página */}
      <InvoiceFilters status={status} customerId={customerId} onChange={update} />

      {loading && (
        <div className="card state" role="status">
          Cargando facturas…
        </div>
      )}
      {error && <ErrorMessage message={error} onRetry={retry} />}
      {data && data.items.length === 0 && (
        <div className="card state">
          <p>
            {page > 1
              ? 'Esta página no tiene facturas.'
              : filtered
                ? 'No hay facturas con esos filtros.'
                : 'Todavía no hay facturas.'}
          </p>
          {(filtered || page > 1) && (
            <button type="button" className="button" onClick={() => update({})}>
              Ver todas
            </button>
          )}
        </div>
      )}
      {data && data.items.length > 0 && (
        <>
          <InvoiceTable invoices={data.items} />
          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            totalItems={data.totalItems}
            onChange={(nextPage) => update({ status, customerId, page: nextPage })}
          />
        </>
      )}
    </section>
  )
}
