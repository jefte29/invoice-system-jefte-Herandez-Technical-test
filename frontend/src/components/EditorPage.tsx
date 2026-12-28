import { useEffect, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useAsync } from '../hooks/useAsync'
import { ErrorMessage } from './ErrorMessage'

interface Props<T> {
  title: string
  backTo: string
  /** Debe ser estable; resuelve undefined al crear. */
  load: (signal: AbortSignal) => Promise<T>
  children: (data: T) => ReactNode
}

/** Encabezado y estados de carga de las páginas de crear/editar. */
export function EditorPage<T>({ title, backTo, load, children }: Props<T>) {
  const { data, error, loading, retry } = useAsync(load)

  useEffect(() => {
    document.title = `${title} · Invoicer`
    return () => {
      document.title = 'Invoicer'
    }
  }, [title])

  return (
    <section className="stack">
      <Link to={backTo} className="back-link">
        ← Volver
      </Link>
      <h1>{title}</h1>
      {loading && (
        <div className="card state" role="status">
          Cargando…
        </div>
      )}
      {error && <ErrorMessage message={error} onRetry={retry} />}
      {!loading && !error && children(data as T)}
    </section>
  )
}
