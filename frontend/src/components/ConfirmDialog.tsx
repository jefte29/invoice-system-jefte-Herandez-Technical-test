import { useEffect, useId, useRef, type ReactNode, type SyntheticEvent } from 'react'

interface Props {
  title: string
  confirmLabel: string
  danger?: boolean
  pending: boolean
  onConfirm: () => void
  onClose: () => void
  children: ReactNode
}

/** Se monta solo mientras está abierto. <dialog> modal aporta el foco atrapado y Escape. */
export function ConfirmDialog(props: Props) {
  const { title, confirmLabel, danger, pending, onConfirm, onClose, children } = props
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  function handleSubmit(event: SyntheticEvent) {
    event.preventDefault()
    onConfirm()
  }

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        if (!pending) onClose()
      }}
      // El navegador puede forzar el cierre; en StrictMode el diálogo ya está reabierto
      onClose={() => {
        if (!ref.current?.open) onClose()
      }}
    >
      <form onSubmit={handleSubmit} noValidate>
        <h2 id={titleId}>{title}</h2>
        {children}
        <div className="dialog-actions">
          <button type="button" className="button" disabled={pending} onClick={onClose}>
            Volver
          </button>
          <button
            type="submit"
            className={`button ${danger ? 'button-danger' : 'button-primary'}`}
            disabled={pending}
          >
            {pending ? 'Procesando…' : confirmLabel}
          </button>
        </div>
      </form>
    </dialog>
  )
}
