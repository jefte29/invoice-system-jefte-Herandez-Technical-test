import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router'
import { Field } from '../../components/Field'
import { fieldAria } from '../../components/fieldAria'
import { Icon } from '../../components/Icon'
import { useSession } from './session'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface Errors {
  email?: string
  password?: string
}

function validate(email: string, password: string): Errors {
  return {
    email: !email
      ? 'Escribe tu correo.'
      : EMAIL_PATTERN.test(email)
        ? undefined
        : 'Escribe un correo válido.',
    password: password ? undefined : 'Escribe tu contraseña.',
  }
}

export function LoginPage() {
  const { state, login } = useSession()
  const route = useLocation().state as { from?: string; expired?: boolean } | null
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [attempted, setAttempted] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string>()
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    document.title = 'Iniciar sesión · Invoicer'
    return () => {
      document.title = 'Invoicer'
    }
  }, [])

  if (state.status === 'authenticated') return <Navigate to={route?.from ?? '/facturas'} replace />

  const errors: Errors = attempted ? validate(email.trim(), password) : {}

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (pending) return
    setAttempted(true)
    setError(undefined)
    const invalid = validate(email.trim(), password)
    const first = invalid.email ? 'email' : invalid.password ? 'password' : undefined
    if (first) {
      formRef.current?.querySelector<HTMLInputElement>(`#${first}`)?.focus()
      return
    }
    setPending(true)
    try {
      await login({ email: email.trim(), password })
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Error inesperado.')
      setPending(false)
    }
  }

  return (
    <main className="login">
      <section className="login-brand">
        <p className="brand">
          <span className="brand-mark" aria-hidden="true">
            I
          </span>
          Invoicer
        </p>
        <div className="login-pitch">
          <p className="login-headline">Tu facturación, clara y en orden.</p>
          <ul>
            <li>
              <Icon name="invoices" />
              Emite y da seguimiento a tus facturas
            </li>
            <li>
              <Icon name="customers" />
              Administra clientes y productos
            </li>
            <li>
              <Icon name="reports" />
              Revisa los totales de cada mes
            </li>
          </ul>
        </div>
      </section>

      <section className="login-panel">
        <form ref={formRef} className="card login-card" onSubmit={submit} noValidate>
          <div>
            <h1>Iniciar sesión</h1>
            <p className="muted">Ingresa con tu correo y contraseña.</p>
          </div>

          {route?.expired && !error && (
            <p className="alert alert-success" role="status">
              Tu sesión venció. Vuelve a iniciar sesión para continuar.
            </p>
          )}
          {error && (
            <p className="alert alert-error" role="alert">
              {error}
            </p>
          )}

          <Field id="email" label="Correo" error={errors.email}>
            <input
              {...fieldAria('email', errors.email)}
              type="email"
              autoComplete="username"
              placeholder="nombre@empresa.com"
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </Field>

          <Field id="password" label="Contraseña" error={errors.password}>
            <span className="password-field">
              <input
                {...fieldAria('password', errors.password)}
                type={visible ? 'text' : 'password'}
                autoComplete="current-password"
                maxLength={128}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <button
                type="button"
                className="password-toggle"
                aria-controls="password"
                aria-pressed={visible}
                aria-label="Mostrar contraseña"
                title={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                onClick={() => setVisible((value) => !value)}
              >
                <Icon name={visible ? 'eyeOff' : 'eye'} />
              </button>
            </span>
          </Field>

          <button type="submit" className="button button-primary" disabled={pending}>
            {pending ? 'Ingresando…' : 'Ingresar'}
          </button>
        </form>
      </section>
    </main>
  )
}
