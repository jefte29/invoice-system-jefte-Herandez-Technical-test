import type { MonthlyReportRow } from '../../types/report'
import { formatMoney } from '../../utils/format'
import { formatMonth } from '../../utils/months'

/** Muestra los totales tal como los devuelve la API: aquí no se suma nada. */
export function ReportTable({ rows }: { rows: MonthlyReportRow[] }) {
  return (
    <table className="responsive-table" role="table">
      <thead role="rowgroup">
        <tr role="row">
          <th role="columnheader">Cliente</th>
          <th role="columnheader">Mes</th>
          <th role="columnheader" className="amount">Facturas</th>
          <th role="columnheader" className="amount">Facturado</th>
          <th role="columnheader" className="amount">Cobrado</th>
          <th role="columnheader" className="amount">Pendiente</th>
        </tr>
      </thead>
      <tbody role="rowgroup">
        {rows.map((row) => (
          <tr role="row" key={`${row.month}-${row.customerId}`}>
            <td role="cell" className="cell-title">
              <span className="strong">{row.customerName}</span>
            </td>
            <td role="cell" data-label="Mes">{formatMonth(row.month)}</td>
            <td role="cell" className="amount" data-label="Facturas">{row.invoiceCount}</td>
            <td role="cell" className="amount" data-label="Facturado">
              {formatMoney(row.invoicedTotal, 'USD')}
            </td>
            <td role="cell" className="amount" data-label="Cobrado">
              {formatMoney(row.collectedTotal, 'USD')}
            </td>
            <td role="cell" className="amount" data-label="Pendiente">
              {formatMoney(row.pendingTotal, 'USD')}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
