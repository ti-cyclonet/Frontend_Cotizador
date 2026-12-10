'use client'
import { createContext, useCallback, useContext, useEffect, useState } from 'react'

/**
 * Datos del negocio mientras arma su cotizador.
 * Viven en el navegador hasta que exista la cuenta (siguiente fase).
 * Un solo estado para toda la app (contexto), así el menú, el inicio y el
 * catálogo ven lo mismo al instante.
 */
export interface Borrador {
  paso: number
  negocio: string
  sector: string | null
  especialidades: string[]
  /** codigo → precio elegido; si no está, la unidad no se ofrece */
  unidades: Record<string, number>
  /** combinación de especialidades para la que ya se marcaron las sugeridas */
  precargadoPara: string | null
  /** Marca del negocio: logo (data URL reducido) y colores del cotizador */
  marca: Marca
  actualizado: number
}

export interface Marca {
  logo: string | null
  principal: string
  acento: string
}

export const marcaVacia = (): Marca => ({ logo: null, principal: '#132D46', acento: '#08B4D6' })

const CLAVE = 'kotiza-borrador-v1'

export const borradorVacio = (): Borrador => ({
  paso: 0, negocio: '', sector: null, especialidades: [], unidades: {}, precargadoPara: null, marca: marcaVacia(), actualizado: Date.now(),
})

function leer(): Borrador {
  try {
    const crudo = localStorage.getItem(CLAVE)
    if (!crudo) return borradorVacio()
    const b = JSON.parse(crudo)
    return { ...borradorVacio(), ...b, marca: { ...marcaVacia(), ...(b.marca ?? {}) } }
  } catch {
    return borradorVacio()
  }
}

type Cambio = Partial<Borrador> | ((b: Borrador) => Partial<Borrador>)

interface Ctx {
  borrador: Borrador
  listo: boolean
  actualizar: (c: Cambio) => void
  reiniciar: () => void
}

const Contexto = createContext<Ctx | null>(null)

export function BorradorProvider({ children }: { children: React.ReactNode }) {
  const [b, setB] = useState<Borrador>(borradorVacio)
  const [listo, setListo] = useState(false)

  useEffect(() => {
    setB(leer())
    setListo(true)
    // Otra pestaña cambió el borrador
    const alGuardar = (e: StorageEvent) => { if (e.key === CLAVE) setB(leer()) }
    window.addEventListener('storage', alGuardar)
    return () => window.removeEventListener('storage', alGuardar)
  }, [])

  const actualizar = useCallback((cambio: Cambio) => {
    setB((prev) => {
      const next = { ...prev, ...(typeof cambio === 'function' ? cambio(prev) : cambio), actualizado: Date.now() }
      try { localStorage.setItem(CLAVE, JSON.stringify(next)) } catch { /* sin espacio: seguimos en memoria */ }
      return next
    })
  }, [])

  const reiniciar = useCallback(() => {
    try { localStorage.removeItem(CLAVE) } catch { /* nada */ }
    setB(borradorVacio())
  }, [])

  return <Contexto.Provider value={{ borrador: b, listo, actualizar, reiniciar }}>{children}</Contexto.Provider>
}

export function useBorrador() {
  const c = useContext(Contexto)
  if (!c) throw new Error('useBorrador va dentro de <BorradorProvider>')
  return c
}

/** El negocio ya armó su catálogo (terminó el asistente). */
export const catalogoListo = (b: Borrador) => Boolean(b.sector && Object.keys(b.unidades).length)
