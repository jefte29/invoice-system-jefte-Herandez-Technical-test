import { useCallback } from 'react'
import { useLocation, useParams } from 'react-router'
import { EditorPage } from '../../components/EditorPage'
import type { EntityField } from '../../components/entityFields'
import { EntityForm } from '../../components/EntityForm'
import { customersService } from '../../services/customers'
import type { CustomerInput } from '../../types/customer'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const FIELDS: EntityField<keyof CustomerInput>[] = [
  { name: 'name', placeholder: 'Ej.: Comercial Istmo S.A.', label: 'Nombre', maxLength: 160 },
  { name: 'taxId', placeholder: 'Ej.: 155700123-2-2026', label: 'Identificación fiscal', maxLength: 60 },
  {
    name: 'email',
    placeholder: 'Ej.: ventas@acme.com',
    label: 'Correo electrónico',
    type: 'email',
    maxLength: 254,
    validate: (value) =>
      EMAIL_PATTERN.test(value) ? undefined : 'Escribe un correo válido, como nombre@empresa.com.',
  },
  { name: 'phone', placeholder: 'Ej.: +507 6000-0000', label: 'Teléfono', type: 'tel', maxLength: 40 },
  { name: 'address', placeholder: 'Ej.: Calle 50, Edificio Global, Piso 3, Ciudad de Panamá', label: 'Dirección', type: 'textarea', maxLength: 300 },
]

export function CustomerFormPage() {
  const { id } = useParams()
  const state = useLocation().state as { listSearch?: string } | null
  const backTo = `/clientes${state?.listSearch ?? ''}`
  const load = useCallback(
    async (signal: AbortSignal) => (id ? customersService.get(id, signal) : undefined),
    [id],
  )

  return (
    <EditorPage
      key={id ?? 'nuevo'}
      title={id ? 'Editar cliente' : 'Nuevo cliente'}
      backTo={backTo}
      load={load}
    >
      {(customer) => (
        <EntityForm
          fields={FIELDS}
          backTo={backTo}
          initial={{
            name: customer?.name ?? '',
            taxId: customer?.taxId ?? '',
            email: customer?.email ?? '',
            phone: customer?.phone ?? '',
            address: customer?.address ?? '',
          }}
          onSave={async (values, changed) => {
            // Solo lo modificado, para que el mensaje del backend sea exacto
            if (id) return (await customersService.update(id, changed)).message
            await customersService.create(values)
            return 'El cliente se ha creado correctamente.'
          }}
        />
      )}
    </EditorPage>
  )
}
