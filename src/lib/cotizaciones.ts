'use client'
import { useCallback, useEffect, useState } from 'react'
import { cuentaApi, type Cotizacion, type EstadoCotizacion } from './api'
import { useBorrador } from './borrador'
import { useSesion } from './sesion'

/** Cotizaciones que los clientes enviaron al negocio activo. */
export function useCotizaciones() {
  const { borrador: b } = useBorrador()
  const { token } = useSesion()
  const [lista, setLista] = useState<Cotizacion[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [vez, setVez] = useState(0)

  useEffect(() => {
    if (!b.slug || !token) { setLista(b.slug ? null : []); return }
    let vivo = true
    setError(null)
    cuentaApi.cotizaciones(token, b.id)
      .then((l) => { if (vivo) setLista(l) })
      .catch((e) => { if (vivo) { setError(e.message); setLista((x) => x ?? []) } })
    return () => { vivo = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [b.id, b.slug, vez])

  // Al volver a la pestaña, por si llegó algo nuevo
  useEffect(() => {
    const alVolver = () => { if (document.visibilityState === 'visible') setVez((v) => v + 1) }
    document.addEventListener('visibilitychange', alVolver)
    return () => document.removeEventListener('visibilitychange', alVolver)
  }, [])

  const cambiarEstado = useCallback(async (id: string, estado: EstadoCotizacion) => {
    setLista((l) => l?.map((c) => (c.id === id ? { ...c, estado } : c)) ?? l)
    try { await cuentaApi.estado(token, b.id, id, estado) } catch { setVez((v) => v + 1) }
  }, [token, b.id])

  const cuenta = (e: EstadoCotizacion) => (lista ?? []).filter((c) => c.estado === e).length
  return { lista, error, recargar: () => setVez((v) => v + 1), cambiarEstado, cuenta }
}

export const hace = (iso: string) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 60) return 'ahora'
  if (s < 3600) return `hace ${Math.floor(s / 60)} min`
  if (s < 86400) return `hace ${Math.floor(s / 3600)} h`
  if (s < 86400 * 7) return `hace ${Math.floor(s / 86400)} d`
  return new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short' }).format(new Date(iso))
}
