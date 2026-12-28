import { CatalogList } from '../../components/CatalogList'
import { productsService } from '../../services/products'
import { formatMoney } from '../../utils/format'

export function ProductListPage() {
  return (
    <CatalogList
      icon="products"
      title="Productos y servicios"
      description="Tu catálogo de precios y tasas de ITBMS."
      noun={['ítem en el catálogo', 'ítems en el catálogo']}
      newLabel="Nuevo producto"
      emptyText="Todavía no hay productos ni servicios."
      basePath="/productos"
      load={productsService.list}
      remove={productsService.remove}
      getName={(product) => product.name}
      columns={[
        {
          header: 'Nombre',
          render: (product) => (
            <>
              <span className="block">{product.name}</span>
              {product.description && (
                <span className="muted small">{product.description}</span>
              )}
            </>
          ),
        },
        { header: 'Código', render: (product) => <span className="nowrap">{product.code}</span> },
        {
          header: 'Precio',
          amount: true,
          render: (product) => formatMoney(product.unitPrice, product.currency),
        },
        {
          header: 'ITBMS',
          amount: true,
          render: (product) => `${Number.parseInt(product.taxRate, 10)}%`,
        },
      ]}
    />
  )
}
