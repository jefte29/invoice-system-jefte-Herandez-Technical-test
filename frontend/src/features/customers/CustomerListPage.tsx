import { CatalogList } from '../../components/CatalogList'
import { customersService } from '../../services/customers'

export function CustomerListPage() {
  return (
    <CatalogList
      icon="customers"
      title="Clientes"
      description="Administra los datos fiscales y de contacto."
      noun={['cliente registrado', 'clientes registrados']}
      newLabel="Nuevo cliente"
      emptyText="Todavía no hay clientes."
      basePath="/clientes"
      load={customersService.list}
      remove={customersService.remove}
      getName={(customer) => customer.name}
      columns={[
        {
          header: 'Nombre',
          render: (customer) => (
            <span className="identity">
              <span className="avatar" aria-hidden="true">
                {customer.name.trim().charAt(0).toUpperCase()}
              </span>
              <span>
                <span className="block">{customer.name}</span>
                <span className="muted small">{customer.address}</span>
              </span>
            </span>
          ),
        },
        { header: 'Identificación', render: (customer) => <span className="nowrap">{customer.taxId}</span> },
        {
          header: 'Contacto',
          render: (customer) => (
            <span>
              {customer.email}
              <span className="muted small nowrap">{customer.phone}</span>
            </span>
          ),
        },
      ]}
    />
  )
}
