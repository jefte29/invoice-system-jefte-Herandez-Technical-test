import { Field } from '../../components/Field'
import { fieldAria } from '../../components/fieldAria'
import { TAX_RATES, type Product } from '../../types/product'
import { formatMoney } from '../../utils/format'
import { centsToDecimal, previewLine } from '../../utils/preview'
import type { FormErrors, LineDraft } from './invoiceForm'

interface Props {
  line: LineDraft
  position: number
  products: Product[]
  errors: FormErrors
  canRemove: boolean
  onChange: (changes: Partial<LineDraft>) => void
  onRemove: () => void
}

/** Los teclados en español suelen escribir coma decimal. */
const normalizeDecimal = (value: string) => value.replace(',', '.').trim()

export function InvoiceLineFields(props: Props) {
  const { line, position, products, errors, canRemove, onChange, onRemove } = props
  const ids = {
    product: `product-${line.key}`,
    quantity: `quantity-${line.key}`,
    price: `price-${line.key}`,
    tax: `tax-${line.key}`,
  }
  const preview = previewLine(line.quantity, line.unitPrice, line.taxRate)

  function selectProduct(productId: string) {
    const product = products.find((item) => item.id === productId)
    onChange({
      productId,
      unitPrice: product?.unitPrice ?? '',
      taxRate: product?.taxRate ?? '',
    })
  }

  return (
    <fieldset className="line">
      <legend className="visually-hidden">Línea {position}</legend>
      <div className="line-head">
        <span className="strong" aria-hidden="true">
          Línea {position}
        </span>
        <button
          type="button"
          className="button button-danger-outline"
          disabled={!canRemove}
          onClick={onRemove}
          aria-label={`Quitar línea ${position}`}
        >
          Quitar
        </button>
      </div>

      <div className="line-grid">
        <div className="line-product">
          <Field id={ids.product} label="Producto o servicio" error={errors[ids.product]}>
            <select
              {...fieldAria(ids.product, errors[ids.product])}
              value={line.productId}
              onChange={(event) => selectProduct(event.target.value)}
            >
              <option value="">Selecciona…</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} ({product.code})
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field id={ids.quantity} label="Cantidad" error={errors[ids.quantity]}>
          <input
            {...fieldAria(ids.quantity, errors[ids.quantity])}
            inputMode="decimal"
            autoComplete="off"
            value={line.quantity}
            onChange={(event) => onChange({ quantity: normalizeDecimal(event.target.value) })}
          />
        </Field>

        <Field id={ids.price} label="Precio (USD)" error={errors[ids.price]}>
          <input
            {...fieldAria(ids.price, errors[ids.price])}
            inputMode="decimal"
            autoComplete="off"
            value={line.unitPrice}
            onChange={(event) => onChange({ unitPrice: normalizeDecimal(event.target.value) })}
          />
        </Field>

        <Field id={ids.tax} label="ITBMS" error={errors[ids.tax]}>
          <select
            {...fieldAria(ids.tax, errors[ids.tax])}
            value={line.taxRate}
            onChange={(event) => onChange({ taxRate: event.target.value })}
          >
            <option value="">—</option>
            {TAX_RATES.map((rate) => (
              <option key={rate} value={rate}>
                {Number.parseInt(rate, 10)}%
              </option>
            ))}
          </select>
        </Field>
      </div>

      <p className="line-total">
        <span className="muted">Total de línea (vista previa)</span>
        <span className="strong">
          {preview ? formatMoney(centsToDecimal(preview.total), 'USD') : '—'}
        </span>
      </p>
    </fieldset>
  )
}
