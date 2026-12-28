import type { Invoice } from '../../types/invoice'
import { formatDate, formatDateTime, formatMoney } from '../../utils/format'

export function InvoiceDetail({ invoice }: { invoice: Invoice }) {
  const money = (amount: string) => formatMoney(amount, invoice.currency)
  const events = [
    ['Emitida el', invoice.issuedAt],
    ['Pagada el', invoice.paidAt],
    ['Anulada el', invoice.cancelledAt],
  ] as const

  return (
    <>
      {invoice.cancellationReason && (
        <section className="alert alert-error">
          <strong>Motivo de anulación:</strong> {invoice.cancellationReason}
        </section>
      )}

      <div className="detail-grid">
        <section className="card">
          <h2>Cliente</h2>
          <p className="strong">{invoice.customerNameSnapshot}</p>
          <p className="muted">Identificación fiscal: {invoice.customerTaxIdSnapshot}</p>
          <p className="muted">{invoice.customerAddressSnapshot}</p>
        </section>
        <section className="card">
          <h2>Fechas</h2>
          <dl className="pairs">
            <dt>Emisión</dt>
            <dd>{formatDate(invoice.issueDate)}</dd>
            <dt>Vencimiento</dt>
            <dd>{formatDate(invoice.dueDate)}</dd>
            {events.map(
              ([label, value]) =>
                value && (
                  <div key={label} className="pairs-row">
                    <dt>{label}</dt>
                    <dd>{formatDateTime(value)}</dd>
                  </div>
                ),
            )}
          </dl>
        </section>
      </div>

      <section className="card card-flush">
        <h2>Productos y servicios</h2>
        <table className="responsive-table" role="table">
          <thead role="rowgroup">
            <tr role="row">
              <th role="columnheader">Descripción</th>
              <th role="columnheader" className="amount">Cantidad</th>
              <th role="columnheader" className="amount">Precio</th>
              <th role="columnheader" className="amount">ITBMS</th>
              <th role="columnheader" className="amount">Total</th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {invoice.lines.map((line, index) => (
              <tr role="row" key={line.id ?? index}>
                <td role="cell" className="cell-title">
                  <span className="strong">{line.productNameSnapshot}</span>
                  <span className="muted small">{line.productCodeSnapshot}</span>
                  {line.descriptionSnapshot && (
                    <span className="muted small">{line.descriptionSnapshot}</span>
                  )}
                </td>
                <td role="cell" className="amount" data-label="Cantidad">{line.quantity}</td>
                <td role="cell" className="amount" data-label="Precio">{money(line.unitPrice)}</td>
                <td role="cell" className="amount" data-label="ITBMS">
                  <span>
                    {money(line.lineTax)} <span className="muted small">({line.taxRate}%)</span>
                  </span>
                </td>
                <td role="cell" className="amount" data-label="Total">{money(line.lineTotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl className="totals">
          <dt>Subtotal</dt>
          <dd>{money(invoice.subtotal)}</dd>
          <dt>ITBMS</dt>
          <dd>{money(invoice.taxTotal)}</dd>
          <dt className="grand">Total</dt>
          <dd className="grand">{money(invoice.total)}</dd>
        </dl>
      </section>
    </>
  )
}
