'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { CalendarCheck, CalendarClock, CalendarPlus, CalendarX, CircleOff, Hourglass, MapPin, MessageCircle, X } from 'lucide-react'
import { API_URL, publicoApi, type CitaPublica, type EstadoCita } from '@/lib/api'
import { cuando, duracionBonita } from '@/lib/agenda'
import { enlaceWhatsapp, numeroWhatsapp } from '@/lib/cotizar'
import { textoSobre } from '@/lib/colores'
import { cn } from '@/lib/formato'
import { useCarga } from '@/lib/useCarga'
import { SelectorHora, type Momento } from '@/components/agenda/SelectorHora'
import { KSimbolo } from '@/components/marca/Logo'

const TITULO: Record<EstadoCita, string> = {
  pendiente: 'Tu cita está por confirmar', confirmada: 'Tu cita está confirmada', cancelada: 'Esta cita se canceló',
  vencida: 'Esta hora ya no está apartada', atendida: 'Gracias por tu visita', 'no-asistio': 'Esta cita ya pasó',
}
const BOTON = 'flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl px-5 text-[15px] font-bold transition-transform active:scale-[0.98] disabled:opacity-40'

/** La cita del cliente: la abre con su enlace, sin cuenta. La ve, la cambia o la cancela. */
export default function PaginaCita() {
  const { clave } = useParams<{ clave: string }>()
  const { datos, error, reintentar } = useCarga((s) => publicoApi.cita(clave, s), `cita-${clave}`)
  const [nueva, setNueva] = useState<CitaPublica | null>(null)
  const [vista, setVista] = useState<'cita' | 'mover' | 'cancelar'>('cita')
  const [momento, setMomento] = useState<Momento | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [falla, setFalla] = useState<string | null>(null)
  const [intento, setIntento] = useState(0)

  // Al volver a la página puede que el negocio ya haya respondido
  useEffect(() => {
    const f = () => { if (document.visibilityState === 'visible') publicoApi.cita(clave).then(setNueva).catch(() => {}) }
    document.addEventListener('visibilitychange', f)
    return () => document.removeEventListener('visibilitychange', f)
  }, [clave])

  const c = nueva ?? datos
  if (!c) {
    return (
      <main className="grid min-h-dvh place-items-center px-6 text-center">
        {error ? (
          <div className="max-w-sm">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-white text-suave shadow-tarjeta"><CircleOff size={30} /></span>
            <h1 className="mt-5 text-xl font-extrabold">No pudimos abrir tu cita</h1>
            <p className="mt-2 text-sm text-suave">{error}</p>
            <button type="button" onClick={reintentar} className="mt-5 h-11 rounded-2xl bg-tinta px-5 text-sm font-bold text-white">Intentar de nuevo</button>
          </div>
        ) : <div className="h-14 w-14 animate-pulse"><KSimbolo className="h-full w-full" titulo="Cargando" /></div>}
      </main>
    )
  }

  const { principal, acento, logo } = c.negocio.marca
  const nombre = c.negocio.nombre || 'El negocio'
  const wa = numeroWhatsapp(c.negocio.whatsapp)
  const relleno = { background: principal, color: textoSobre(principal) }

  async function hacer(f: () => Promise<CitaPublica>) {
    setOcupado(true); setFalla(null)
    try { setNueva(await f()); setVista('cita'); setMomento(null) }
    catch (e) { setFalla((e as Error).message); setMomento(null); setIntento((i) => i + 1) }
    finally { setOcupado(false) }
  }

  const Icono = c.estado === 'confirmada' || c.estado === 'atendida' ? CalendarCheck : c.estado === 'pendiente' ? Hourglass : CalendarX

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col bg-fondo sm:my-6 sm:min-h-[calc(100dvh-3rem)] sm:overflow-hidden sm:rounded-[2rem] sm:shadow-elevada">
      <header className="flex items-center gap-3 px-5 py-5" style={relleno}>
        <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-2xl text-lg font-extrabold" style={{ background: logo ? '#fff' : acento, color: textoSobre(acento) }}>
          {logo
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={logo} alt={`Logo de ${nombre}`} className="h-[82%] w-[82%] object-contain" />
            : nombre.trim().split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase()}
        </span>
        <p className="min-w-0 truncate text-lg font-extrabold">{nombre}</p>
      </header>

      <div className="flex-1 px-5 py-6">
        {vista === 'mover' ? (
          <>
            <h1 className="text-xl font-extrabold">Elige otra hora</h1>
            <p className="mb-4 mt-1 text-sm text-suave">{nombre} vuelve a confirmarla.</p>
            {falla && <p role="alert" className="mb-4 rounded-2xl bg-chispa-50 px-4 py-3 text-sm font-semibold text-chispa-600">{falla}</p>}
            <SelectorHora key={intento} cargar={() => publicoApi.horariosCita(clave)} valor={momento} alElegir={setMomento} acento={acento}
              vacio={wa ? `Escríbele a ${nombre} por WhatsApp para acordar otra hora.` : `Comunícate con ${nombre} para acordar otra hora.`} />
            <div className="mt-6 grid gap-2">
              <button type="button" disabled={!momento || ocupado} onClick={() => hacer(() => publicoApi.moverCita(clave, momento!))} className={BOTON} style={relleno}>{ocupado ? 'Guardando…' : 'Pedir esta hora'}</button>
              <button type="button" onClick={() => { setVista('cita'); setFalla(null) }} className="h-11 text-sm font-bold text-suave">Volver</button>
            </div>
          </>
        ) : (
          <>
            <span className="grid h-16 w-16 place-items-center rounded-[1.4rem]" style={{ background: `${acento}1f`, color: principal }}><Icono size={30} /></span>
            <h1 className="mt-4 text-2xl font-extrabold leading-tight">{TITULO[c.estado]}</h1>
            <p className="mt-1 text-sm text-suave">
              {c.estado === 'pendiente' ? `${nombre} tiene que confirmarla. ${c.avisaCorreo ? 'Te avisamos al correo cuando responda.' : 'Vuelve a este enlace para ver si ya respondió.'}`
                : c.estado === 'vencida' ? `${nombre} no alcanzó a responder. Puedes pedir otra hora.`
                  : c.estado === 'cancelada' ? (c.canceloCliente ? 'La cancelaste tú.' : `La canceló ${nombre}.`)
                    : c.estado === 'confirmada' ? 'Te esperamos.' : ''}
            </p>

            <div className="mt-5 grid gap-3 rounded-2xl border border-linea bg-white p-4 text-[15px]">
              <p className={cn('flex gap-3 font-extrabold', (c.estado === 'cancelada' || c.estado === 'vencida') && 'text-suave line-through')}><CalendarClock size={19} className="mt-0.5 shrink-0 text-suave" /> <span className="first-letter:uppercase">{cuando(c.inicio)}</span></p>
              <p className="pl-8 text-sm text-suave">{c.servicios}{c.servicios && ' · '}{duracionBonita((+new Date(c.fin) - +new Date(c.inicio)) / 60_000)}</p>
              {c.negocio.direccion && <p className="flex gap-3 text-sm"><MapPin size={19} className="shrink-0 text-suave" /> {c.negocio.direccion}</p>}
            </div>

            {falla && <p role="alert" className="mt-4 rounded-2xl bg-chispa-50 px-4 py-3 text-sm font-semibold text-chispa-600">{falla}</p>}

            {vista === 'cancelar' ? (
              <div className="mt-5 rounded-2xl bg-white p-4">
                <p className="text-[15px] font-extrabold">¿Cancelar tu cita?</p>
                <p className="mt-1 text-sm text-suave">La hora queda libre para otra persona.</p>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setVista('cita')} className={cn(BOTON, 'border border-linea bg-white text-sm')}>No, dejarla</button>
                  <button type="button" disabled={ocupado} onClick={() => hacer(() => publicoApi.cancelarCita(clave))} className={cn(BOTON, 'bg-chispa-600 text-sm text-white')}>Sí, cancelar</button>
                </div>
              </div>
            ) : (
              <div className="mt-5 grid gap-2">
                {c.estado === 'confirmada' && c.sePuedeCancelar && <a href={`${API_URL}/publico/citas/${encodeURIComponent(clave)}/calendario.ics`} className={BOTON} style={relleno}><CalendarPlus size={18} /> Agregar a mi calendario</a>}
                {wa && c.estado !== 'atendida' && (
                  <a href={enlaceWhatsapp(wa, `Hola ${nombre}, soy ${c.cliente}. Te escribo por mi cita del ${cuando(c.inicio)}`)} target="_blank" rel="noopener noreferrer" className={cn(BOTON, 'bg-[#25D366] text-white')}><MessageCircle size={18} /> Escribir por WhatsApp</a>
                )}
                {c.sePuedeMover && <button type="button" onClick={() => { setFalla(null); setVista('mover') }} className={cn(BOTON, 'border border-linea bg-white')}><CalendarClock size={18} /> Pedir otra hora</button>}
                {c.sePuedeCancelar && <button type="button" onClick={() => { setFalla(null); setVista('cancelar') }} className="mt-1 flex h-11 items-center justify-center gap-1.5 text-sm font-bold text-suave"><X size={16} /> Cancelar mi cita</button>}
                {!c.sePuedeMover && <a href={`/c/${c.negocio.slug}`} className={cn(BOTON, 'border border-linea bg-white')}>Hacer otra cotización</a>}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  )
}
