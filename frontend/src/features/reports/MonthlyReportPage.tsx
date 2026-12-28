import { useCallback } from 'react'
import { useSearchParams } from 'react-router'
import { ErrorMessage } from '../../components/ErrorMessage'
import { PageHeader } from '../../components/PageHeader'
import { Pagination } from '../../components/Pagination'
import { useAsync } from '../../hooks/useAsync'
import { reportsService } from '../../services/reports'
import type { MonthlyReportParams } from '../../types/report'
import { todayInPanama } from '../../utils/format'
import { MONTH_PATTERN, addMonths } from '../../utils/months'
import { ReportFilters } from './ReportFilters'
import { ReportTable } from './ReportTable'

const PAGE_SIZE = 10

export function MonthlyReportPage() {
  // Los filtros viven en la URL, como en el listado de facturas. Por defecto, seis meses.
  const [searchParams, setSearchParams] = useSearchParams()
  const currentMonth = todayInPanama().slice(0, 7)
  const monthParam = (name: string) => {
    const value = searchParams.get(name)
    return value && MONTH_PATTERN.test(value) ? value : undefined
  }
  const toMonth = monthParam('hasta') ?? currentMonth
  const fromMonth = monthParam('desde') ?? addMonths(toMonth, -5)
  const customerId = searchParams.get('cliente') || undefined

  const { data, error, loading, retry } = useAsync(
    useCallback(
      (signal: AbortSignal) =>
        reportsService.monthly({ fromMonth, toMonth, customerId }, signal),
      [fromMonth, toMonth, customerId],
    ),
  )

  const totalPages = Math.max(1, Math.ceil((data?.length ?? 0) / PAGE_SIZE))
  const requestedPage = Math.max(1, Math.trunc(Number(searchParams.get('pagina'))) || 1)
  const page = Math.min(requestedPage, totalPages)

  function update(filters: MonthlyReportParams, nextPage = 1) {
    const query = new URLSearchParams({ desde: filters.fromMonth, hasta: filters.toMonth })
    if (filters.customerId) query.set('cliente', filters.customerId)
    if (nextPage > 1) query.set('pagina', String(nextPage))
    setSearchParams(query)
  }

  return (
    <section className="stack">
      <PageHeader
        icon="reports"
        title="Reportes"
        description="Totales mensuales por cliente, según la fecha de emisión."
      />
      <ReportFilters
        fromMonth={fromMonth}
        toMonth={toMonth}
        customerId={customerId}
        currentMonth={currentMonth}
        onChange={(filters) => update(filters)}
      />
      <p className="muted report-note">
        Facturado: facturas emitidas y pagadas. Cobrado: lo ya pagado de las facturas emitidas
        en ese mes, no el dinero recibido durante el mes. Pendiente: emitidas sin pagar. No se
        incluyen borradores ni anuladas.
      </p>

      {loading && (
        <div className="card state" role="status">
          Cargando reporte…
        </div>
      )}
      {error && <ErrorMessage message={error} onRetry={retry} />}
      {data && data.length === 0 && (
        <div className="card state">
          <p>No hay facturas emitidas o pagadas en ese período.</p>
        </div>
      )}
      {data && data.length > 0 && (
        <>
          <div className="card card-flush">
            <ReportTable rows={data.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)} />
          </div>
          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={data.length}
            onChange={(nextPage) => update({ fromMonth, toMonth, customerId }, nextPage)}
          />
        </>
      )}
    </section>
  )
}
