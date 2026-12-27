'use client'
import { useState } from 'react'
import { ChevronDown, Eye, EyeOff, Loader2, Lock, type Mail } from 'lucide-react'
import { Boton } from '@/components/ui/Boton'

/** Campos de las pantallas de la cuenta: ingresar, registrarse y crear una contraseña nueva. */

export function Campo({ icono: I, etiqueta, children }: { icono: typeof Mail; etiqueta: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-bold text-suave">{etiqueta}</span>
      <span className="flex items-center gap-3 rounded-2xl border border-white bg-white px-4 shadow-tarjeta focus-within:border-cian focus-within:ring-4 focus-within:ring-cian/15" style={{ height: '3.25rem' }}>
        <I size={18} className="shrink-0 text-suave" />
        {children}
      </span>
    </label>
  )
}

/** Lista desplegable con el mismo aspecto de los campos de texto. */
export function Lista({ etiqueta, valor, setValor, opciones }: { etiqueta: string; valor: string; setValor: (v: string) => void; opciones: [string, string][] }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-xs font-bold text-suave">{etiqueta}</span>
      <span className="relative flex items-center rounded-2xl border border-white bg-white shadow-tarjeta focus-within:border-cian focus-within:ring-4 focus-within:ring-cian/15" style={{ height: '3.25rem' }}>
        <select value={valor} onChange={(e) => setValor(e.target.value)} required
          className={`h-full w-full min-w-0 appearance-none rounded-2xl bg-transparent pl-4 pr-9 text-[15px] outline-none ${valor ? 'font-semibold' : 'font-medium text-suave'}`}>
          <option value="" disabled>Elige…</option>
          {opciones.map(([k, t]) => <option key={k} value={k}>{t}</option>)}
        </select>
        <ChevronDown size={17} className="pointer-events-none absolute right-3.5 text-suave" />
      </span>
    </label>
  )
}

export const claseInput = 'w-full min-w-0 bg-transparent text-[15px] font-semibold outline-none placeholder:font-medium placeholder:text-suave/60'

export function Clave({ valor, setValor, nueva, etiqueta = 'Contraseña' }: { valor: string; setValor: (v: string) => void; nueva?: boolean; etiqueta?: string }) {
  const [ver, setVer] = useState(false)
  return (
    <Campo icono={Lock} etiqueta={etiqueta}>
      <input type={ver ? 'text' : 'password'} value={valor} onChange={(e) => setValor(e.target.value)} required minLength={nueva ? 8 : 1}
        autoComplete={nueva ? 'new-password' : 'current-password'} placeholder={nueva ? 'Mínimo 8 caracteres' : 'Tu contraseña'} className={claseInput} />
      <button type="button" onClick={() => setVer((v) => !v)} aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'} className="text-suave">
        {ver ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </Campo>
  )
}

export function useEnvio(alError: (e: unknown) => void) {
  const [cargando, setCargando] = useState(false)
  const enviar = (fn: () => Promise<void>) => async (e: React.FormEvent) => {
    e.preventDefault()
    if (cargando) return
    setCargando(true)
    try { await fn() } catch (err) { alError(err) } finally { setCargando(false) }
  }
  return { cargando, enviar }
}

export function BotonEnviar({ cargando, children }: { cargando: boolean; children: React.ReactNode }) {
  return (
    <Boton type="submit" brillo disabled={cargando} className="mt-2 w-full">
      {cargando ? <Loader2 size={18} className="animate-spin" /> : null}{children}
    </Boton>
  )
}
