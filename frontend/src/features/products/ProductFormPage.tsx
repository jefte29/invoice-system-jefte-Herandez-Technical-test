import { useCallback } from 'react'
import { useLocation, useParams } from 'react-router'
import { EditorPage } from '../../components/EditorPage'
import type { EntityField } from '../../components/entityFields'
import { EntityForm } from '../../components/EntityForm'
import { productsService } from '../../services/products'
import { TAX_RATES } from '../../types/product'
import { PRICE_PATTERN } from '../../utils/preview'

type ProductField = 'code' | 'name' | 'description' | 'unitPrice' | 'taxRate'

const FIELDS: EntityField<ProductField>[] = [
  { name: 'code', placeholder: 'Ej.: SRV-CONS-01', label: 'Código', maxLength: 60, hint: 'Se guarda en mayúsculas.' },
  { name: 'name', placeholder: 'Ej.: Consultoría técnica', label: 'Nombre', maxLength: 160 },
  {
    name: 'unitPrice',
    placeholder: 'Ej.: 85.00',
    label: 'Precio unitario (USD)',
    type: 'decimal',
    validate: (value) =>
      PRICE_PATTERN.test(value) ? undefined : 'Cero o más, con hasta 2 decimales.',
  },
  {
    name: 'taxRate',
    placeholder: 'Selecciona 0, 7, 10 o 15 %',
    label: 'ITBMS',
    type: 'select',
    options: TAX_RATES.map((rate) => ({ value: rate, label: `${Number.parseInt(rate, 10)}%` })),
  },
  { name: 'description', placeholder: 'Ej.: Evaluación e inventario por hora técnica', label: 'Descripción', type: 'textarea', optional: true },
]

export function ProductFormPage() {
  const { id } = useParams()
  const state = useLocation().state as { listSearch?: string } | null
  const backTo = `/productos${state?.listSearch ?? ''}`
  const load = useCallback(
    async (signal: AbortSignal) => (id ? productsService.get(id, signal) : undefined),
    [id],
  )

  return (
    <EditorPage
      key={id ?? 'nuevo'}
      title={id ? 'Editar producto' : 'Nuevo producto'}
      backTo={backTo}
      load={load}
    >
      {(product) => (
        <EntityForm
          fields={FIELDS}
          backTo={backTo}
          initial={{
            code: product?.code ?? '',
            name: product?.name ?? '',
            unitPrice: product?.unitPrice ?? '',
            taxRate: product?.taxRate ?? '',
            description: product?.description ?? '',
          }}
          onSave={async (values, changed) => {
            // La API no devuelve mensaje al crear o actualizar productos
            if (id) {
              await productsService.update(id, changed)
              return 'Los cambios del producto se han guardado correctamente.'
            }
            await productsService.create(values)
            return 'El producto se ha creado correctamente.'
          }}
        />
      )}
    </EditorPage>
  )
}
