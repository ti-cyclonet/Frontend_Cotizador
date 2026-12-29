'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { API_URL, cuentaApi } from './api'
import { prepararFoto } from './colores'
import { useSesion } from './sesion'

/** Dirección de la foto de un servicio; con la versión, el navegador la guarda y no la vuelve a pedir. */
export const urlFoto = (slug: string, codigo: string, version: string, mini = false) =>
  `${API_URL}/publico/${encodeURIComponent(slug)}/fotos/${encodeURIComponent(codigo)}?v=${version}${mini ? '&t=mini' : ''}`

/** En salud no: las fotos de pacientes son datos sensibles. Lo mismo exige el servidor. */
export const admiteFotos = (sector: string | null) => !!sector && sector !== 'salud'

export interface FotosNegocio {
  slug: string
  /** código del servicio → versión de su foto */
  fotos: Record<string, string>
  tope: number
  subir: (codigo: string, archivo: File) => Promise<void>
  quitar: (codigo: string) => Promise<void>
}

/** Fotos de los servicios de un cotizador; null mientras cargan, si no está publicado o si su sector no lleva. */
export function useFotos(b: { id: string; slug: string | null; sector: string | null }): FotosNegocio | null {
  const { token } = useSesion()
  const { id, slug } = b
  const puede = !!slug && admiteFotos(b.sector)
  const [estado, setEstado] = useState<{ id: string; fotos: Record<string, string>; tope: number } | null>(null)
  const actual = useRef(id)
  actual.current = id

  useEffect(() => {
    if (!puede || !token) return
    let vivo = true
    cuentaApi.fotos(token, id).then((r) => { if (vivo) setEstado({ id, ...r }) }).catch(() => undefined)
    return () => { vivo = false }
  }, [id, puede, token, b.sector])

  // Si mientras sube cambia de cotizador, la foto queda en el que era y no toca al que está viendo
  const poner = useCallback((codigo: string, version: string | null) => {
    if (actual.current !== id) return
    setEstado((e) => {
      if (!e || e.id !== id) return e
      const { [codigo]: _antes, ...fotos } = e.fotos
      return { ...e, fotos: version ? { ...fotos, [codigo]: version } : fotos }
    })
  }, [id])

  const subir = useCallback(async (codigo: string, archivo: File) => {
    poner(codigo, (await cuentaApi.ponerFoto(token, id, codigo, await prepararFoto(archivo))).version)
  }, [id, token, poner])

  const quitar = useCallback(async (codigo: string) => {
    await cuentaApi.quitarFoto(token, id, codigo)
    poner(codigo, null)
  }, [id, token, poner])

  if (!puede || !slug || estado?.id !== id) return null
  return { slug, fotos: estado.fotos, tope: estado.tope, subir, quitar }
}
