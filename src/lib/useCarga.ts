'use client'
import { useCallback, useEffect, useState } from 'react'

/** Carga datos con cancelación y reintento. `clave` decide cuándo volver a cargar. */
export function useCarga<T>(cargar: ((s: AbortSignal) => Promise<T>) | null, clave: string) {
  const [datos, setDatos] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    if (!cargar) return
    const c = new AbortController()
    setError(null)
    cargar(c.signal)
      .then((d) => { if (!c.signal.aborted) setDatos(d) })
      .catch((e: Error) => { if (!c.signal.aborted) setError(e.message || 'Revisa tu conexión.') })
    return () => c.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave, intento])

  const reintentar = useCallback(() => setIntento((i) => i + 1), [])
  return { datos, error, cargando: !datos && !error, reintentar }
}
