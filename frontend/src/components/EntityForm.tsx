import { useEffect, useRef, useState, type SyntheticEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import type { EntityField } from './entityFields'
import { Field } from './Field'
import { fieldAria } from './fieldAria'
import { UnsavedGuard } from './UnsavedGuard'

interface Props<K extends string> {
  fields: EntityField<K>[]
  initial: Record<K, string>
  backTo: string
  /** `changed` trae solo lo modificado. Devuelve el mensaje de éxito. */
  onSave: (values: Record<K, string>, changed: Partial<Record<K, string>>) => Promise<string>
}

export function EntityForm<K extends string>({ fields, initial, backTo, onSave }: Props<K>) {
  const navigate = useNavigate()
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<Partial<Record<K, string>>>({})
  const [submitError, setSubmitError] = useState<string>()
  const [saving, setSaving] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const formRef = useRef<HTMLFormElement>(null)
  const dirty = useRef(false)

  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [attempt])

  function errorFor(field: EntityField<K>, value: string): string | undefined {
    if (!value.trim()) return field.optional ? undefined : 'Este campo es obligatorio.'
    return field.validate?.(value.trim())
  }

  function change(field: EntityField<K>, value: string) {
    dirty.current = true
    setValues({ ...values, [field.name]: value })
    // Un error ya mostrado se actualiza mientras se corrige
    if (errors[field.name]) setErrors({ ...errors, [field.name]: errorFor(field, value) })
  }

  async function submit(event: SyntheticEvent) {
    event.preventDefault()
    if (saving) return

    const found: Partial<Record<K, string>> = {}
    const clean = { ...values }
    const changed: Partial<Record<K, string>> = {}
    for (const field of fields) {
      found[field.name] = errorFor(field, values[field.name])
      clean[field.name] = values[field.name].trim()
      if (clean[field.name] !== initial[field.name]) changed[field.name] = clean[field.name]
    }
    setErrors(found)
    setAttempt((value) => value + 1)
    setSubmitError(undefined)
    if (Object.values(found).some(Boolean)) return

    setSaving(true)
    try {
      const message = await onSave(clean, changed)
      dirty.current = false
      await navigate(backTo, { replace: true, state: { message } })
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Error inesperado.')
      setSaving(false)
    }
  }

  return (
    <>
      <form ref={formRef} className="stack" onSubmit={(event) => void submit(event)} noValidate>
        <div className="card form-grid">
          {fields.map((field) => {
            const error = errors[field.name]
            const common = {
              ...fieldAria(field.name, error),
              value: values[field.name],
              required: !field.optional,
              maxLength: field.maxLength,
              placeholder: field.placeholder,
            }
            return (
              <div key={field.name} className={field.type === 'textarea' ? 'form-wide' : undefined}>
                <Field
                  id={field.name}
                  label={field.optional ? `${field.label} (opcional)` : field.label}
                  error={error}
                  hint={field.hint}
                >
                  {field.type === 'textarea' ? (
                    <textarea
                      {...common}
                      rows={3}
                      onChange={(event) => change(field, event.target.value)}
                    />
                  ) : field.type === 'select' ? (
                    <select {...common} onChange={(event) => change(field, event.target.value)}>
                      <option value="">{field.placeholder ?? 'Selecciona…'}</option>
                      {field.options?.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      {...common}
                      type={field.type === 'decimal' ? 'text' : (field.type ?? 'text')}
                      inputMode={field.type === 'decimal' ? 'decimal' : undefined}
                      onChange={(event) =>
                        change(
                          field,
                          // Los teclados en español suelen escribir coma decimal
                          field.type === 'decimal'
                            ? event.target.value.replace(',', '.')
                            : event.target.value,
                        )
                      }
                    />
                  )}
                </Field>
              </div>
            )
          })}
        </div>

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
            {saving ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </form>
      <UnsavedGuard dirty={dirty} />
    </>
  )
}
