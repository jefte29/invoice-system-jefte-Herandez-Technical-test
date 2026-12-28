import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { useAsync } from '../hooks/useAsync'
import { ApiError } from '../services/http'
import type { MessageResponse } from '../types/api'
import { ConfirmDialog } from './ConfirmDialog'
import { ErrorMessage } from './ErrorMessage'
import type { IconName } from './Icon'
import { PageHeader } from './PageHeader'
import { Pagination } from './Pagination'

const PAGE_SIZE = 10

interface Column<T> {
  header: string
  render: (item: T) => ReactNode
  amount?: boolean
}

interface Props<T> {
  icon: IconName
  title: string
  description: string
  /** Nombre en singular y plural para el contador. */
  noun: [string, string]
  newLabel: string
  emptyText: string
  /** Ruta de la sección, p. ej. "/clientes". */
  basePath: string
  /** La primera columna es el nombre: enlaza a la edición y encabeza la tarjeta en teléfono. */
  columns: Column<T>[]
  /** Debe ser estable (no una función creada en cada render). */
  load: (signal: AbortSignal) => Promise<T[]>
  remove: (id: string) => Promise<MessageResponse>
  getName: (item: T) => string
}

interface Notice {
  type: 'success' | 'error'
  message: string
}

export function CatalogList<T extends { id: string }>(props: Props<T>) {
  const { icon, title, description, noun, newLabel, emptyText, basePath, columns, load, remove, getName } = props
  const { state: rawState, search } = useLocation()
  const state = rawState as { message?: string } | null
  const [searchParams, setSearchParams] = useSearchParams()
  const { data, error, loading, retry } = useAsync(load)
  const [notice, setNotice] = useState<Notice | undefined>(
    state?.message ? { type: 'success', message: state.message } : undefined,
  )
  const [target, setTarget] = useState<T>()
  const [deleteError, setDeleteError] = useState<string>()
  const [deleting, setDeleting] = useState(false)
  const noticeRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    document.title = `${title} · Invoicer`
    return () => {
      document.title = 'Invoicer'
    }
  }, [title])

  useEffect(() => {
    noticeRef.current?.focus()
  }, [notice])

  // La API entrega el catálogo completo (lo usan los selectores de factura): se pagina aquí
  const totalPages = Math.max(1, Math.ceil((data?.length ?? 0) / PAGE_SIZE))
  const requested = Math.trunc(Number(searchParams.get('pagina'))) || 1
  // Acotada: al borrar el último de una página se muestra la anterior
  const page = Math.min(Math.max(1, requested), totalPages)
  const visible = data?.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  function ask(item: T) {
    setDeleteError(undefined)
    setTarget(item)
  }

  async function confirmDelete() {
    if (!target || deleting) return
    setDeleting(true)
    setDeleteError(undefined)
    try {
      const { message } = await remove(target.id)
      setTarget(undefined)
      setNotice({ type: 'success', message })
      retry()
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Error inesperado.'
      // Ya no existe: se actualiza la lista
      if (caught instanceof ApiError && caught.status === 404) {
        setTarget(undefined)
        setNotice({ type: 'error', message })
        retry()
      } else {
        setDeleteError(message)
      }
    } finally {
      setDeleting(false)
    }
  }

  return (
    <section className="stack">
      <PageHeader
        icon={icon}
        title={title}
        description={description}
        action={{ to: `${basePath}/nuevo`, label: newLabel }}
      />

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
      {loading && (
        <div className="card state" role="status">
          Cargando…
        </div>
      )}
      {error && <ErrorMessage message={error} onRetry={retry} />}
      {data && data.length === 0 && (
        <div className="card state">
          <p>{emptyText}</p>
        </div>
      )}
      {data && data.length > 0 && (
        <div className="card card-flush">
          <p className="list-count">
            <strong>{data.length}</strong> {noun[data.length === 1 ? 0 : 1]}
          </p>
          <table className="responsive-table" role="table">
            <thead role="rowgroup">
              <tr role="row">
                {columns.map((column) => (
                  <th
                    key={column.header}
                    role="columnheader"
                    className={column.amount ? 'amount' : undefined}
                  >
                    {column.header}
                  </th>
                ))}
                <th role="columnheader">
                  <span className="visually-hidden">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {visible?.map((item) => (
                <tr role="row" key={item.id}>
                  {columns.map((column, index) => (
                    <td
                      key={column.header}
                      role="cell"
                      data-label={column.header}
                      className={index === 0 ? 'cell-title' : column.amount ? 'amount' : undefined}
                    >
                      {index === 0 ? (
                        <Link
                          to={`${basePath}/${item.id}/editar`}
                          state={{ listSearch: search }}
                          className="name-link"
                        >
                          {column.render(item)}
                        </Link>
                      ) : (
                        column.render(item)
                      )}
                    </td>
                  ))}
                  <td role="cell" className="cell-actions">
                    <Link
                      to={`${basePath}/${item.id}/editar`}
                      state={{ listSearch: search }}
                      className="button"
                      aria-label={`Editar ${getName(item)}`}
                    >
                      Editar
                    </Link>
                    <button
                      type="button"
                      className="button button-danger-outline"
                      aria-label={`Eliminar ${getName(item)}`}
                      onClick={() => ask(item)}
                    >
                      Eliminar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && data.length > 0 && (
        <Pagination
          page={page}
          totalPages={totalPages}
          totalItems={data.length}
          onChange={(next) => setSearchParams(next > 1 ? { pagina: String(next) } : {})}
        />
      )}

      {target && (
        <ConfirmDialog
          title="¿Eliminar este registro?"
          confirmLabel="Sí, eliminar"
          danger
          pending={deleting}
          onConfirm={() => void confirmDelete()}
          onClose={() => setTarget(undefined)}
        >
          <p>
            Se eliminará <strong>{getName(target)}</strong>. No se puede deshacer.
          </p>
          {deleteError && (
            <p className="alert alert-error" role="alert">
              {deleteError}
            </p>
          )}
        </ConfirmDialog>
      )}
    </section>
  )
}
