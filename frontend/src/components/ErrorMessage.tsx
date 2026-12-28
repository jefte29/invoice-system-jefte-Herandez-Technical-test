interface Props {
  message: string
  onRetry: () => void
}

export function ErrorMessage({ message, onRetry }: Props) {
  return (
    <div className="alert alert-error" role="alert">
      <span>{message}</span>
      <button type="button" className="button" onClick={onRetry}>
        Reintentar
      </button>
    </div>
  )
}
