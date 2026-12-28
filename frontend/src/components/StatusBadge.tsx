import type { InvoiceStatus } from '../types/invoice'

const LABELS: Record<InvoiceStatus, string> = {
  BORRADOR: 'Borrador',
  EMITIDA: 'Emitida',
  PAGADA: 'Pagada',
  ANULADA: 'Anulada',
}

export function StatusBadge({ status }: { status: InvoiceStatus }) {
  return <span className={`status status-${status.toLowerCase()}`}>{LABELS[status]}</span>
}
