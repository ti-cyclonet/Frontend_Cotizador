'use client'
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { useSesion } from './sesion'
import { cuentaApi, type Cuenta } from './api'

/** Plan, prueba gratuita y uso de la cuenta (lo calcula el backend de Kotiza). */
interface Ctx {
  cuenta: Cuenta | null
  recargar: () => void
  /** Pone la cuenta que ya devolvió el backend (p. ej. al contratar un plan) */
  fijar: (c: Cuenta) => void
}

const Contexto = createContext<Ctx>({ cuenta: null, recargar: () => {}, fijar: () => {} })

export function CuentaProvider({ children }: { children: React.ReactNode }) {
  const { token, cuentaId } = useSesion()
  const [cuenta, setCuenta] = useState<Cuenta | null>(null)
  const [vez, setVez] = useState(0)

  useEffect(() => {
    if (!token) { setCuenta(null); return }
    let vivo = true
    cuentaApi.cuenta(token).then((c) => { if (vivo) setCuenta(c) }).catch(() => { /* sin red: sin datos de plan */ })
    return () => { vivo = false }
    // El token se renueva solo; basta con la cuenta
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cuentaId, vez])

  const recargar = useCallback(() => setVez((v) => v + 1), [])
  return <Contexto.Provider value={{ cuenta, recargar, fijar: setCuenta }}>{children}</Contexto.Provider>
}

export const useCuenta = () => useContext(Contexto)

/** "Prueba · 12 días" o el nombre del plan. */
export function etiquetaPlan(c: Cuenta | null) {
  if (!c) return 'Tu plan'
  if (c.prueba.activa) return `Prueba ${c.plan.nombre} · ${c.prueba.diasRestantes} ${c.prueba.diasRestantes === 1 ? 'día' : 'días'}`
  return `Plan ${c.plan.nombre}`
}
