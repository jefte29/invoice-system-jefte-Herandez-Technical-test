import { useEffect, useRef, useState, type SyntheticEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Field } from '../../components/Field'
import { fieldAria } from '../../components/fieldAria'
import { UnsavedGuard } from '../../components/UnsavedGuard'
import { invoicesService } from '../../services/invoices'
import type { Customer } from '../../types/customer'
import type { Invoice } from '../../types/invoice'
import type { Product } from '../../types/product'
import { formatMoney, todayInPanama } from '../../utils/format'
import { centsToDecimal, previewLine } from '../../utils/preview'
import {
  emptyLine,
  initialValues,
  toInput,
  validate,
  type FormErrors,
  type FormValues,
  type LineDraft,
} from './invoiceForm'
import { InvoiceLineFields } from './InvoiceLineFields'

interface Props {
  invoice?: Invoice
  customers: Customer[]
  products: Product[]
}

export function InvoiceForm({ invoice, customers, products }: Props) {
  const navigate = useNavigate()
  const [values, setValues] = useState<FormValues>(() => initialValues(invoice))
  const [errors, setErrors] = useState<FormErrors>({})
  const [attempt, setAttempt] = useState(0)
  const [submitError, setSubmitError] = useState<string>()
  const [saving, setSaving] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const dirty = useRef(false)
  const backTo = invoice ? `/facturas/${invoice.id}` : '/facturas'

  // Tras intentar guardar (no al corregir), lleva el foco al primer campo con error
  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [attempt])

  function change(next: FormValues) {
    dirty.current = true
    setValues(next)
    // Un error desaparece en cuanto se corrige su campo; no se añaden nuevos al escribir
    const pending = validate(next)
    setErrors((current) =>
      Object.fromEntries(Object.entries(pending).filter(([id]) => id in current)),
    )
  }

  function changeLine(key: number, changes: Partial<LineDraft>) {
    change({
      ...values,
      lines: values.lines.map((line) => (line.key === key ? { ...line, ...changes } : line)),
    })
  }

  async function submit(event: SyntheticEvent) {
    event.preventDefault()
    if (saving) return
    const found = validate(values)
    setErrors(found)
    setAttempt((value) => value + 1)
    setSubmitError(undefined)
    if (Object.keys(found).length > 0) return

    setSaving(true)
    try {
      const input = toInput(values)
      const { message, ...saved } = invoice
        ? await invoicesService.update(invoice.id, input)
        : await invoicesService.create(input)
      dirty.current = false
      await navigate(`/facturas/${saved.id}`, { replace: true, state: { message } })
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Error inesperado.')
      setSaving(false)
    }
  }

  let subtotal = 0n
  let tax = 0n
  let complete = true
  for (const line of values.lines) {
    const amounts = previewLine(line.quantity, line.unitPrice, line.taxRate)
    if (amounts) {
      subtotal += amounts.subtotal
      tax += amounts.tax
    } else {
      complete = false
    }
  }
  const money = (cents: bigint) => formatMoney(centsToDecimal(cents), 'USD')
  const futureDate = values.issueDate > todayInPanama()

  return (
    <>
      <form ref={formRef} className="stack" onSubmit={(event) => void submit(event)} noValidate>
        <section className="card form-grid">
          <div className="form-wide">
            <Field id="customerId" label="Cliente" error={errors.customerId}>
              <select
                {...fieldAria('customerId', errors.customerId)}
                value={values.customerId}
                onChange={(event) => change({ ...values, customerId: event.target.value })}
              >
                <option value="">Selecciona un cliente…</option>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name} · {customer.taxId}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field
            id="issueDate"
            label="Fecha de emisión"
            error={errors.issueDate}
            hint={futureDate ? 'Con fecha futura se guarda, pero no se podrá emitir aún.' : undefined}
          >
            <input
              {...fieldAria('issueDate', errors.issueDate)}
              type="date"
              value={values.issueDate}
              onChange={(event) => change({ ...values, issueDate: event.target.value })}
            />
          </Field>
          <Field id="dueDate" label="Fecha de vencimiento" error={errors.dueDate}>
            <input
              {...fieldAria('dueDate', errors.dueDate)}
              type="date"
              min={values.issueDate}
              value={values.dueDate}
              onChange={(event) => change({ ...values, dueDate: event.target.value })}
            />
          </Field>
        </section>

        <section className="card card-flush">
          <h2>Productos y servicios</h2>
          {values.lines.map((line, index) => (
            <InvoiceLineFields
              key={line.key}
              line={line}
              position={index + 1}
              products={products}
              errors={errors}
              canRemove={values.lines.length > 1}
              onChange={(changes) => changeLine(line.key, changes)}
              onRemove={() =>
                change({ ...values, lines: values.lines.filter((item) => item.key !== line.key) })
              }
            />
          ))}
          <div className="add-line">
            <button
              type="button"
              className="button"
              onClick={() => change({ ...values, lines: [...values.lines, emptyLine()] })}
            >
              + Agregar línea
            </button>
          </div>
          <dl className="totals">
            <dt>Subtotal</dt>
            <dd>{money(subtotal)}</dd>
            <dt>ITBMS</dt>
            <dd>{money(tax)}</dd>
            <dt className="grand">Total</dt>
            <dd className="grand">{money(subtotal + tax)}</dd>
          </dl>
          <p className="totals-note">
            Vista previa{complete ? '' : ' (sin las líneas incompletas)'}. El importe definitivo se
            calcula al guardar.
          </p>
        </section>

        {submitError && (
          <p className="alert alert-error" role="alert">
            {submitError}
          </p>
        )}

        <div className="form-actions">
          <Link to={backTo} className="button">
            Cancelar
          </Link>
          <button type="submit" className="button button-primary" disabled={saving}>
            {saving ? 'Guardando…' : 'Guardar borrador'}
          </button>
        </div>
      </form>

      <UnsavedGuard dirty={dirty} />
    </>
  )
}
