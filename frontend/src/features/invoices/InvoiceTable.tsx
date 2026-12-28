import { Link, useLocation } from 'react-router'
import { Icon } from '../../components/Icon'
import { StatusBadge } from '../../components/StatusBadge'
import type { Invoice } from '../../types/invoice'
import { formatDate, formatMoney } from '../../utils/format'

export function InvoiceTable({ invoices }: { invoices: Invoice[] }) {
  const { search } = useLocation()

  return (
    <div className="card card-flush">
      <table className="responsive-table clickable" role="table">
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader">Número</th>
            <th role="columnheader">Cliente</th>
            <th role="columnheader">Emisión</th>
            <th role="columnheader" className="amount">Total</th>
            <th role="columnheader">Estado</th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {invoices.map((invoice) => (
            <tr role="row" key={invoice.id}>
              <td role="cell" className="cell-title">
                {/* El enlace cubre toda la fila */}
                <Link
                  to={`/facturas/${invoice.id}`}
                  state={{ listSearch: search }}
                  className="row-link"
                >
                  {invoice.number ?? 'Borrador'}
                </Link>
              </td>
              <td role="cell" data-label="Cliente">{invoice.customerNameSnapshot}</td>
              <td role="cell" data-label="Emisión">{formatDate(invoice.issueDate)}</td>
              <td role="cell" className="amount" data-label="Total">
                {formatMoney(invoice.total, invoice.currency)}
              </td>
              <td role="cell" data-label="Estado">
                <span className="status-cell">
                  <StatusBadge status={invoice.status} />
                  {/* Solo los borradores se pueden editar; el hueco mantiene alineadas las filas */}
                  {invoice.status === 'BORRADOR' ? (
                    <Link
                      to={`/facturas/${invoice.id}/editar`}
                      className="icon-button"
                      title="Editar borrador"
                      aria-label={`Editar borrador de ${invoice.customerNameSnapshot}, ${formatMoney(invoice.total, invoice.currency)}`}
                    >
                      <Icon name="edit" />
                    </Link>
                  ) : (
                    <span className="icon-button-space" />
                  )}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
