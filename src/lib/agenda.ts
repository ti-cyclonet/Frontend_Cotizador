'use client'
import { useCallback, useEffect, useState } from 'react'
import { cuentaApi, type AgendaNegocio, type OcupadaMagenta, type Cita, type EstadoCita } from './api'
import { useBorrador } from './borrador'
import { useSesion } from './sesion'

/* ---------- fechas (siempre hora de Colombia) ---------- */

const ZONA = 'America/Bogota'
/** Mediodía de Colombia: así el día no se corre en ninguna zona horaria */
const aFecha = (f: string) => new Date(`${f}T12:00:00-05:00`)

export const fechaDe = (d: Date | string | number) => new Date(new Date(d).getTime() - 5 * 3_600_000).toISOString().slice(0, 10)
export const hoyCo = () => fechaDe(Date.now())
export const sumarDias = (f: string, n: number) => fechaDe(aFecha(f).getTime() + n * 86_400_000)
/** 0 = domingo */
export const diaSemana = (f: string) => new Date(`${f}T12:00:00Z`).getUTCDay()
export const lunesDe = (f: string) => sumarDias(f, -((diaSemana(f) + 6) % 7))
export const horaDe = (iso: string) => new Date(new Date(iso).getTime() - 5 * 3_600_000).toISOString().slice(11, 16)

const formato = (o: Intl.DateTimeFormatOptions) => { const f = new Intl.DateTimeFormat('es-CO', { timeZone: ZONA, ...o }); return (d: Date) => f.format(d) }
const largo = formato({ weekday: 'long', day: 'numeric', month: 'long' })
const corto = formato({ weekday: 'short', day: 'numeric', month: 'short' })
const semana = formato({ weekday: 'short' })
const mes = formato({ month: 'short' })

/** viernes, 15 de enero */
export const diaLargo = (f: string) => largo(aFecha(f))
export const diaCorto = (f: string) => corto(aFecha(f))
export const nombreCorto = (f: string) => semana(aFecha(f)).replace('.', '')
export const mesCorto = (f: string) => mes(aFecha(f)).replace('.', '')
export const numeroDia = (f: string) => Number(f.slice(8))

/** '14:30' → '2:30 p. m.' */
export const horaBonita = (h: string) => {
  const n = Number(h.slice(0, 2))
  return `${n % 12 || 12}:${h.slice(3, 5)}\u00a0${n % 24 < 12 ? 'a.\u00a0m.' : 'p.\u00a0m.'}`
}
/** viernes, 15 de enero a las 2:30 p. m. */
export const cuando = (iso: string) => `${diaLargo(fechaDe(iso))} a las ${horaBonita(horaDe(iso))}`

export const duracionBonita = (m: number) => {
  const h = Math.floor(m / 60), r = m % 60
  return [h ? `${h} h` : '', r ? `${r} min` : ''].filter(Boolean).join(' ') || '0 min'
}

/* ---------- estados ---------- */

export const ESTADO_CITA: Record<EstadoCita, { texto: string; clase: string }> = {
  pendiente: { texto: 'Por confirmar', clase: 'bg-chispa-50 text-chispa-600' },
  confirmada: { texto: 'Confirmada', clase: 'bg-cian-50 text-cian-700' },
  vencida: { texto: 'Sin responder', clase: 'bg-fondo text-suave' },
  cancelada: { texto: 'Cancelada', clase: 'bg-fondo text-suave' },
  atendida: { texto: 'Atendida', clase: 'bg-tinta text-white' },
  'no-asistio': { texto: 'No asistió', clase: 'bg-fondo text-suave' },
}

export const enlaceCita = (clave: string) => `${typeof window === 'undefined' ? '' : window.location.origin}/cita/${clave}`

/** Mensaje que el negocio le manda al cliente después de cada cambio. */
export function mensajeCita(c: Cita, negocio: string) {
  const quien = `Hola ${c.cliente.nombre.split(' ')[0]}, te escribo de ${negocio || 'nuestro negocio'}.`
  if (c.estado === 'cancelada') return `${quien} Tuvimos que cancelar tu cita del ${cuando(c.inicio)} ¿Te sirve otra hora?`
  return `${quien} Tu cita queda para el ${cuando(c.inicio)}\n\nAquí la puedes ver, cambiar o cancelar: ${enlaceCita(c.clave)}`
}

/* ---------- datos ---------- */

const alVolverALaApp = (f: () => void) => {
  const g = () => { if (document.visibilityState === 'visible') f() }
  document.addEventListener('visibilitychange', g)
  return () => document.removeEventListener('visibilitychange', g)
}

/** Citas del negocio activo entre dos días, y las que esperan respuesta. */
export function useCitas(desde: string, hasta: string) {
  const { borrador: b } = useBorrador()
  const { token } = useSesion()
  const [lista, setLista] = useState<Cita[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [vez, setVez] = useState(0)
  const recargar = useCallback(() => setVez((v) => v + 1), [])

  useEffect(() => { setLista(null) }, [b.id])
  useEffect(() => {
    if (!b.slug || !token) { setLista(b.slug ? null : []); return }
    let vivo = true
    setError(null)
    cuentaApi.citas(token, b.id, desde, hasta)
      .then((l) => { if (vivo) setLista(l) })
      .catch((e) => { if (vivo) { setError(e.message); setLista((x) => x ?? []) } })
    return () => { vivo = false }
    // El token se renueva solo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [b.id, b.slug, !!token, desde, hasta, vez])
  useEffect(() => alVolverALaApp(recargar), [recargar])

  return { lista, error, recargar, pendientes: (lista ?? []).filter((c) => c.estado === 'pendiente') }
}

/** Órdenes de Magenta que ocupan la agenda en ese rango. Si no se pueden consultar, la agenda sigue igual. */
export function useOcupadasMagenta(desde: string, hasta: string, conectada: boolean) {
  const { borrador: b } = useBorrador()
  const { token } = useSesion()
  const [lista, setLista] = useState<OcupadaMagenta[]>([])
  const [vez, setVez] = useState(0)

  useEffect(() => {
    setLista([])
    if (!conectada || !token) return
    let vivo = true
    cuentaApi.ocupadasMagenta(token, b.id, desde, hasta).then((l) => { if (vivo) setLista(l) }, () => {})
    return () => { vivo = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [b.id, !!token, desde, hasta, conectada, vez])
  useEffect(() => alVolverALaApp(() => setVez((v) => v + 1)), [])
  return lista
}

/** Horarios y bloqueos del negocio activo. */
export function useAgenda() {
  const { borrador: b } = useBorrador()
  const { token } = useSesion()
  const [agenda, setAgenda] = useState<AgendaNegocio | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [vez, setVez] = useState(0)

  useEffect(() => {
    setAgenda(null)
    if (!b.slug || !token) return
    let vivo = true
    setError(null)
    cuentaApi.agenda(token, b.id).then((a) => { if (vivo) setAgenda(a) }).catch((e) => { if (vivo) setError(e.message) })
    return () => { vivo = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [b.id, b.slug, !!token, vez])

  return { agenda, setAgenda, error, recargar: () => setVez((v) => v + 1) }
}
