import { useEffect, type RefObject } from 'react'
import { useBlocker } from 'react-router'
import { ConfirmDialog } from './ConfirmDialog'

/**
 * Pide confirmación antes de perder cambios, al navegar dentro de la app o al recargar.
 * Recibe una ref para que guardar pueda marcar "sin cambios" y navegar en el mismo turno.
 * Debe ir fuera del <form>: el diálogo tiene el suyo.
 */
export function UnsavedGuard({ dirty }: { dirty: RefObject<boolean> }) {
  const blocker = useBlocker(() => dirty.current)

  useEffect(() => {
    function warn(event: BeforeUnloadEvent) {
      if (dirty.current) event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  if (blocker.state !== 'blocked') return null

  return (
    <ConfirmDialog
      title="¿Salir sin guardar?"
      confirmLabel="Descartar cambios"
      danger
      pending={false}
      onConfirm={() => blocker.proceed()}
      onClose={() => blocker.reset()}
    >
      <p>Los cambios sin guardar se perderán.</p>
    </ConfirmDialog>
  )
}
