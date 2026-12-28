export interface EntityField<K extends string = string> {
  name: K
  label: string
  type?: 'text' | 'email' | 'tel' | 'textarea' | 'decimal' | 'select'
  maxLength?: number
  /** Ejemplo del formato esperado; no sustituye a la etiqueta. */
  placeholder?: string
  optional?: boolean
  hint?: string
  options?: { value: string; label: string }[]
  /** Devuelve el mensaje de error; el campo vacío obligatorio ya se comprueba aparte. */
  validate?: (value: string) => string | undefined
}
