import { useState } from 'react'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { ApiError } from '../../services/http'
import { invoicesService } from '../../services/invoices'
import type { Invoice, InvoiceStatus } from '../../types/invoice'
import { formatMoney } from '../../utils/format'

type Action = 'issue' | 'pay' | 'cancel'

const ACTIONS_BY_STATUS: Record<InvoiceStatus, Action[]> = {
  BORRADOR: ['issue'],
  EMITIDA: ['pay', 'cancel'],
  PAGADA: [],
  ANULADA: [],
}

const COPY: Record<Action, { button: string; title: string; confirm: string }> = {
  issue: { button: 'Emitir factura', title: '¿Emitir esta factura?', confirm: 'Sí, emitir' },
  pay: { button: 'Registrar pago', title: '¿Registrar el pago?', confirm: 'Sí, marcar pagada' },
  cancel: { button: 'Anular factura', title: '¿Anular esta factura?', confirm: 'Sí, anular' },
}

const REASON_MAX = 300

interface Props {
  invoice: Invoice
  onSuccess: (invoice: Invoice, message: string) => void
  /** La factura cambió en el servidor: hay que volver a consultarla. */
  onConflict: (message: string) => void
}

export function InvoiceActions({ invoice, onSuccess, onConflict }: Props) {
  const [action, setAction] = useState<Action>()
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string>()
  const [pending, setPending] = useState(false)

  const available = ACTIONS_BY_STATUS[invoice.status]
  if (available.length === 0) return null

  function open(next: Action) {
    setReason('')
    setError(undefined)
    setAction(next)
  }

  async function confirm() {
    if (!action || pending) return
    if (action === 'cancel' && !reason.trim()) {
      setError('Indica el motivo de anulación de la factura.')
      return
    }

    setPending(true)
    setError(undefined)
    try {
      const { message, ...updated } =
        action === 'cancel'
          ? await invoicesService.cancel(invoice.id, reason.trim())
          : await invoicesService[action](invoice.id)
      setAction(undefined)
      onSuccess(updated, message)
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Error inesperado.'
      if (caught instanceof ApiError && caught.status === 409) {
        setAction(undefined)
        onConflict(message)
      } else {
        setError(message)
      }
    } finally {
      setPending(false)
    }
  }

  const total = formatMoney(invoice.total, invoice.currency)

  return (
    <div className="actions">
      {available.map((item) => (
        <button
          key={item}
          type="button"
          className={`button ${item === 'cancel' ? 'button-danger-outline' : 'button-primary'}`}
          disabled={pending}
          onClick={() => open(item)}
        >
          {COPY[item].button}
        </button>
      ))}

      {action && (
        <ConfirmDialog
          title={COPY[action].title}
          confirmLabel={COPY[action].confirm}
          danger={action === 'cancel'}
          pending={pending}
          onConfirm={() => void confirm()}
          onClose={() => setAction(undefined)}
        >
          {action === 'issue' && (
            <p>
              Se asignará un número consecutivo a la factura de <strong>{total}</strong> y ya no
              podrá editarse.
            </p>
          )}
          {action === 'pay' && (
            <p>
              La factura {invoice.number} por <strong>{total}</strong> quedará como pagada. No se
              puede deshacer.
            </p>
          )}
          {action === 'cancel' && (
            <>
              <p>
                La factura {invoice.number} por <strong>{total}</strong> quedará anulada. No se
                puede deshacer.
              </p>
              <label className="field">
                Motivo de anulación (obligatorio)
                <textarea
                  rows={3}
                  autoFocus
                  required
                  maxLength={REASON_MAX}
                  value={reason}
                  aria-invalid={Boolean(error) && !reason.trim()}
                  onChange={(event) => setReason(event.target.value)}
                />
                <span className="hint">
                  {reason.length}/{REASON_MAX}
                </span>
              </label>
            </>
          )}
          {error && (
            <p className="alert alert-error" role="alert">
              {error}
            </p>
          )}
        </ConfirmDialog>
      )}
    </div>
  )
}
