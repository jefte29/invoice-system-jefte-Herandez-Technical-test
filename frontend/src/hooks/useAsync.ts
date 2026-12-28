import { useCallback, useEffect, useState } from 'react'

interface Settled<T> {
  load: (signal: AbortSignal) => Promise<T>
  attempt: number
  data?: T
  error?: string
}

/**
 * Ejecuta `load` al montar y cada vez que cambia (memorizarlo con useCallback).
 * Cancela la petición anterior para que una respuesta lenta no pise a la nueva.
 */
export function useAsync<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [attempt, setAttempt] = useState(0)
  const [settled, setSettled] = useState<Settled<T>>()

  useEffect(() => {
    const controller = new AbortController()
    load(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setSettled({ load, attempt, data })
      },
      (error: unknown) => {
        if (controller.signal.aborted) return
        const message = error instanceof Error ? error.message : 'Error inesperado.'
        setSettled({ load, attempt, error: message })
      },
    )
    return () => controller.abort()
  }, [load, attempt])

  const loading = settled?.load !== load || settled.attempt !== attempt
  const retry = useCallback(() => setAttempt((value) => value + 1), [])

  return {
    loading,
    data: loading ? undefined : settled.data,
    error: loading ? undefined : settled.error,
    retry,
  }
}
