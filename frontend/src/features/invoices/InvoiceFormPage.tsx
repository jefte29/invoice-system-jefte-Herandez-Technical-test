import { useCallback, useEffect } from 'react'
import { Link, useParams } from 'react-router'
import { ErrorMessage } from '../../components/ErrorMessage'
import { useAsync } from '../../hooks/useAsync'
import { customersService } from '../../services/customers'
import { invoicesService } from '../../services/invoices'
import { productsService } from '../../services/products'
import { InvoiceForm } from './InvoiceForm'

/** Crea un borrador, o edita el indicado en la URL. */
export function InvoiceFormPage() {
  const { id } = useParams()
  return <InvoiceFormLoader key={id ?? 'nueva'} id={id} />
}

function InvoiceFormLoader({ id }: { id: string | undefined }) {
  const { data, error, loading, retry } = useAsync(
    useCallback(
      async (signal: AbortSignal) => {
        const [customers, products, invoice] = await Promise.all([
          customersService.list(signal),
          productsService.list(signal),
          id ? invoicesService.get(id, signal) : undefined,
        ])
        return { customers, products, invoice }
      },
      [id],
    ),
  )
  const title = id ? 'Editar borrador' : 'Nueva factura'

  useEffect(() => {
    document.title = `${title} · Invoicer`
    return () => {
      document.title = 'Invoicer'
    }
  }, [title])

  const blocked = data?.invoice && data.invoice.status !== 'BORRADOR'
  const emptyCatalog = data && (data.customers.length === 0 || data.products.length === 0)

  return (
    <section className="stack">
      <Link to={id ? `/facturas/${id}` : '/facturas'} className="back-link">
        ← Volver
      </Link>
      <h1>{title}</h1>
      {loading && (
        <div className="card state" role="status">
          Cargando formulario…
        </div>
      )}
      {error && <ErrorMessage message={error} onRetry={retry} />}
      {data &&
        (blocked ? (
          <div className="card state">
            <p>Solo se pueden editar las facturas en borrador.</p>
          </div>
        ) : emptyCatalog ? (
          <div className="card state">
            <p>Se necesita al menos un cliente y un producto registrados.</p>
            {data.customers.length === 0 && (
              <Link to="/clientes/nuevo" className="button button-primary">
                Crear cliente
              </Link>
            )}
            {data.products.length === 0 && (
              <Link to="/productos/nuevo" className="button button-primary">
                Crear producto
              </Link>
            )}
          </div>
        ) : (
          <InvoiceForm {...data} />
        ))}
    </section>
  )
}
