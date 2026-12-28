interface Props {
  page: number
  totalPages: number
  totalItems: number
  onChange: (page: number) => void
}

export function Pagination({ page, totalPages, totalItems, onChange }: Props) {
  return (
    <nav className="pagination" aria-label="Paginación">
      <button type="button" className="button" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Anterior
      </button>
      <span>
        Página {page} de {totalPages} · {totalItems} en total
      </span>
      <button type="button" className="button" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Siguiente
      </button>
    </nav>
  )
}
