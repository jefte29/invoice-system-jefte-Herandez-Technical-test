import { useEffect, useRef, useState, type FocusEvent } from 'react'
import { Link, useLocation } from 'react-router'
import { Icon } from './Icon'

/**
 * Tarjeta flotante de la cuenta. No tiene fondo que bloquee la página: se cierra al tocar
 * fuera (y ese mismo toque llega a su destino), con Escape, al salir con el teclado o al navegar.
 */
export function UserMenu({ email }: { email: string }) {
  const { key } = useLocation()
  // Abierta solo en la pantalla donde se abrió: al navegar queda cerrada sin más
  const [openedAt, setOpenedAt] = useState<string>()
  const open = openedAt === key
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpenedAt(undefined)
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setOpenedAt(undefined)
      triggerRef.current?.focus()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  function onBlur(event: FocusEvent) {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
      setOpenedAt(undefined)
    }
  }

  return (
    <div className="user-menu" ref={rootRef} onBlur={onBlur}>
      <button
        ref={triggerRef}
        type="button"
        className="user-trigger"
        aria-expanded={open}
        aria-controls="user-card"
        aria-label={`Cuenta de ${email}`}
        onClick={() => setOpenedAt(open ? undefined : key)}
      >
        <span className="avatar" aria-hidden="true">
          {email.charAt(0).toUpperCase()}
        </span>
        <Icon name="chevron" />
      </button>

      {open && (
        <div className="user-card" id="user-card">
          <p className="user-email">
            <span className="muted small">Sesión iniciada como</span>
            {email}
          </p>
          <Link
            to="/salir"
            state={{ confirmed: true }}
            className="button"
            onClick={() => setOpenedAt(undefined)}
          >
            <Icon name="logout" />
            Cerrar sesión
          </Link>
        </div>
      )}
    </div>
  )
}
