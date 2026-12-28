import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { ErrorMessage } from '../../components/ErrorMessage'
import { StatusBadge } from '../../components/StatusBadge'
import { useAsync } from '../../hooks/useAsync'
import { invoicesService } from '../../services/invoices'
import type { Invoice } from '../../types/invoice'
import { InvoiceActions } from './InvoiceActions'
import { InvoiceDetail } from './InvoiceDetail'

interface Notice {
  type: 'success' | 'error'
  message: string
}

export function InvoiceDetailPage() {
  const { id = '' } = useParams()
  // La key reinicia avisos y datos al pasar de una factura a otra
  return <InvoiceView key={id} id={id} />
}

function InvoiceView({ id }: { id: string }) {
  const location = useLocation()
  // El listado envía sus filtros; el formulario, el mensaje de guardado
  const state = location.state as { listSearch?: string; message?: string } | null
  const listSearch = state?.listSearch ?? ''

  const { data, error, loading, retry } = useAsync(
    useCallback((signal: AbortSignal) => invoicesService.get(id, signal), [id]),
  )
  const [updated, setUpdated] = useState<Invoice>()
  const [notice, setNotice] = useState<Notice | undefined>(
    state?.message ? { type: 'success', message: state.message } : undefined,
  )
  const noticeRef = useRef<HTMLParagraphElement>(null)

  const invoice = updated ?? data
  const title = invoice ? (invoice.number ?? 'Borrador de factura') : 'Factura'

  useEffect(() => {
    document.title = `${title} · Invoicer`
    return () => {
      document.title = 'Invoicer'
    }
  }, [title])

  // El botón que abrió el diálogo puede desaparecer: el foco pasa al resultado
  useEffect(() => {
    noticeRef.current?.focus()
  }, [notice])

  return (
    <article className="stack">
      <Link to={`/facturas${listSearch}`} className="back-link">
        ← Volver a facturas
      </Link>

      {notice && (
        <p
          ref={noticeRef}
          tabIndex={-1}
          className={`alert alert-${notice.type}`}
          role={notice.type === 'error' ? 'alert' : 'status'}
        >
          {notice.message}
        </p>
      )}

      {!invoice && loading && (
        <div className="card state" role="status">
          Cargando factura…
        </div>
      )}
      {!invoice && error && <ErrorMessage message={error} onRetry={retry} />}

      {invoice && (
        <>
          <header className="page-header">
            <div className="page-title">
              <h1>{title}</h1>
              <StatusBadge status={invoice.status} />
            </div>
            <div className="header-actions">
              {invoice.status === 'BORRADOR' && (
                <Link to={`/facturas/${invoice.id}/editar`} className="button">
                  Editar borrador
                </Link>
              )}
              <InvoiceActions
                invoice={invoice}
                onSuccess={(next, message) => {
                  setUpdated(next)
                  setNotice({ type: 'success', message })
                }}
                onConflict={(message) => {
                  setUpdated(undefined)
                  setNotice({ type: 'error', message })
                  retry()
                }}
              />
            </div>
          </header>
          <InvoiceDetail invoice={invoice} />
        </>
      )}
    </article>
  )
}
