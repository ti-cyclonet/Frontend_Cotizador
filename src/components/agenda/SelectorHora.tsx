'use client'
import { useEffect, useState } from 'react'
import { CalendarX, Loader2 } from 'lucide-react'
import type { Horarios } from '@/lib/api'
import { diaLargo, duracionBonita, horaBonita, mesCorto, nombreCorto, numeroDia } from '@/lib/agenda'
import { textoSobre } from '@/lib/colores'
import { cn } from '@/lib/formato'

export interface Momento { fecha: string; hora: string }

/** El cliente elige día y hora entre las libres, con los colores del negocio. */
export function SelectorHora({ cargar, valor, alElegir, acento, vacio }: {
  cargar: () => Promise<Horarios>
  valor: Momento | null
  alElegir: (m: Momento | null) => void
  acento: string
  /** Qué decir si no hay ninguna hora */
  vacio: string
}) {
  const [datos, setDatos] = useState<Horarios | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [vez, setVez] = useState(0)
  const [fecha, setFecha] = useState<string | null>(valor?.fecha ?? null)

  useEffect(() => {
    let vivo = true
    setError(null); setDatos(null)
    cargar().then((h) => {
      if (!vivo) return
      setDatos(h)
      setFecha((f) => (h.dias.some((d) => d.fecha === f) ? f : h.dias[0]?.fecha ?? null))
    }).catch((e: Error) => { if (vivo) setError(e.message) })
    return () => { vivo = false }
    // Se vuelve a pedir solo al montar o al reintentar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vez])

  if (error) {
    return (
      <div className="rounded-2xl bg-white p-5 text-center text-sm">
        <p className="text-suave">{error}</p>
        <button type="button" onClick={() => setVez((v) => v + 1)} className="mt-2 font-bold underline">Intentar de nuevo</button>
      </div>
    )
  }
  if (!datos) return <div className="grid place-items-center py-14 text-suave" role="status" aria-label="Buscando horas libres"><Loader2 className="animate-spin" /></div>
  if (!datos.dias.length) {
    return (
      <div className="rounded-2xl bg-white px-5 py-8 text-center">
        <CalendarX size={28} className="mx-auto text-suave" />
        <p className="mt-3 text-[15px] font-bold">No hay horas libres</p>
        <p className="mt-1 text-sm text-suave">{vacio}</p>
      </div>
    )
  }

  const dia = datos.dias.find((d) => d.fecha === fecha) ?? datos.dias[0]
  const marcado = { background: acento, borderColor: acento, color: textoSobre(acento) }
  const partes = [
    { nombre: 'Mañana', horas: dia.horas.filter((h) => h < '12:00') },
    { nombre: 'Tarde', horas: dia.horas.filter((h) => h >= '12:00' && h < '18:00') },
    { nombre: 'Noche', horas: dia.horas.filter((h) => h >= '18:00') },
  ].filter((p) => p.horas.length)

  return (
    <div>
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-2 [scrollbar-width:thin]" role="group" aria-label="Día">
        {datos.dias.map((d) => {
          const on = d.fecha === dia.fecha
          return (
            <button key={d.fecha} type="button" aria-pressed={on} aria-label={diaLargo(d.fecha)}
              onClick={() => { setFecha(d.fecha); if (valor?.fecha !== d.fecha) alElegir(null) }}
              className={cn('flex w-[62px] shrink-0 flex-col items-center rounded-2xl border py-2.5 transition-colors', !on && 'border-linea bg-white')} style={on ? marcado : undefined}>
              <span className="text-[11px] font-bold capitalize opacity-70">{nombreCorto(d.fecha)}</span>
              <span className="numeros text-lg font-extrabold leading-tight">{numeroDia(d.fecha)}</span>
              <span className="text-[11px] opacity-70">{mesCorto(d.fecha)}</span>
            </button>
          )
        })}
      </div>
      <p className="mt-3 text-sm font-extrabold first-letter:uppercase">{diaLargo(dia.fecha)}</p>
      {partes.map((p) => (
        <div key={p.nombre} className="mt-3" role="group" aria-label={p.nombre}>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-suave">{p.nombre}</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {p.horas.map((h) => {
              const on = valor?.fecha === dia.fecha && valor.hora === h
              return (
                <button key={h} type="button" aria-pressed={on} onClick={() => alElegir({ fecha: dia.fecha, hora: h })}
                  className={cn('numeros h-11 whitespace-nowrap rounded-xl border text-[13px] font-bold transition-colors', !on && 'border-linea bg-white')} style={on ? marcado : undefined}>
                  {horaBonita(h)}
                </button>
              )
            })}
          </div>
        </div>
      ))}
      <p className="mt-4 text-[13px] text-suave">Tu cita dura unos {duracionBonita(datos.duracion)}. Hora de Colombia.</p>
    </div>
  )
}
