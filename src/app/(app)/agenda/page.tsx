'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Ban, CalendarClock, CalendarDays, CalendarPlus, Check, ChevronLeft, ChevronRight, Clock, MapPin, MessageCircle, Settings2, Sparkles, Trash2, UserX, Wrench, X } from 'lucide-react'
import { cuentaApi, ErrorApi, type AccionCita, type AgendaNegocio, type Cita } from '@/lib/api'
import { cuando, diaCorto, diaLargo, diaSemana, duracionBonita, ESTADO_CITA, fechaDe, horaBonita, horaDe, hoyCo, lunesDe, mensajeCita, nombreCorto, numeroDia, sumarDias, useAgenda, useCitas, useOcupadasMagenta } from '@/lib/agenda'
import { useBorrador } from '@/lib/borrador'
import { useCotizaciones } from '@/lib/cotizaciones'
import { enlaceWhatsapp, numeroWhatsapp } from '@/lib/cotizar'
import { useSesion } from '@/lib/sesion'
import { cn } from '@/lib/formato'
import { claseBoton } from '@/components/ui/Boton'
import { Hoja } from '@/components/ui/Hoja'
import { Cabecera, Vacio } from '@/components/app/Cabecera'
import { useAviso } from '@/components/app/Aviso'

type Prellenado = { nombre: string; celular: string; correo: string; servicios: string; cotizacionId: string | null }
const SIN_DATOS: Prellenado = { nombre: '', celular: '', correo: '', servicios: '', cotizacionId: null }

/** Las citas del negocio por día o por semana; primero las que esperan respuesta. */
export default function PaginaAgenda() {
  const { borrador: b, listo } = useBorrador()
  const { agenda, setAgenda, error: errorAgenda, recargar: recargarAgenda } = useAgenda()
  const { lista: cotizaciones } = useCotizaciones()
  const [dia, setDia] = useState(hoyCo)
  const [porSemana, setPorSemana] = useState(false)
  const lunes = lunesDe(dia)
  const semana = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i))
  const { lista, error, recargar, pendientes } = useCitas(lunes, semana[6])
  const ocupadas = useOcupadasMagenta(lunes, semana[6], !!agenda?.magenta)
  const [abierta, setAbierta] = useState<Cita | null>(null)
  const [nueva, setNueva] = useState<Prellenado | null>(null)
  const [bloquear, setBloquear] = useState(false)

  // Desde una cotización: /agenda?cotizacion=…
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('cotizacion')
    if (!id || !cotizaciones) return
    const c = cotizaciones.find((x) => x.id === id)
    if (c) setNueva({ nombre: c.cliente.nombre, celular: c.cliente.celular ?? '', correo: '', servicios: c.items.map((i) => (i.cantidad > 1 ? `${i.cantidad} × ${i.nombre}` : i.nombre)).join(', ').slice(0, 500), cotizacionId: c.id })
    window.history.replaceState(null, '', '/agenda')
  }, [cotizaciones])

  if (!listo) return null

  if (!b.slug) {
    return (
      <>
        <Cabecera titulo="Agenda" />
        <Vacio icono={<CalendarDays size={28} />} titulo="Primero arma tu catálogo" texto="Con tus servicios y precios listos, tus clientes te piden cita al terminar su cotización.">
          <Link href="/empezar" className={claseBoton('primario', 'h-12')}>Armar mi catálogo</Link>
        </Vacio>
      </>
    )
  }

  const del = (f: string) => (lista ?? []).filter((c) => fechaDe(c.inicio) === f)
  const activas = (f: string) => del(f).filter((c) => c.estado !== 'cancelada' && c.estado !== 'vencida').length
  const mostrar = porSemana ? semana : [dia]
  const mover = (n: number) => setDia((d) => sumarDias(d, n))

  return (
    <>
      <Cabecera titulo="Agenda" texto="Las citas que te piden tus clientes al cotizar."
        accion={<Link href="/agenda/horarios" className={claseBoton('suave', 'h-11 shrink-0 px-4 text-sm')}><Settings2 size={17} /> Horarios</Link>} />

      {errorAgenda && <Falla texto={errorAgenda} reintentar={recargarAgenda} />}
      {agenda && !agenda.disponible && (
        <Link href="/planes" className="mb-5 flex items-center gap-3 rounded-xl2 border border-cian/30 bg-white p-4 shadow-tarjeta">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cian-50 text-cian-700"><Sparkles size={18} /></span>
          <span className="min-w-0 flex-1 text-sm"><b className="block">La agenda viene en los planes Negocio y Pro</b><span className="text-suave">Puedes atender las citas que ya tienes, pero no recibir nuevas.</span></span>
        </Link>
      )}
      {agenda?.disponible && !agenda.config.activa && (
        <Link href="/agenda/horarios" className="mb-5 flex items-center gap-3 rounded-xl2 bg-gradient-to-br from-tinta to-tinta-900 p-4 text-white shadow-elevada">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10"><CalendarClock size={18} /></span>
          <span className="min-w-0 flex-1 text-sm"><b className="block">Enciende tu agenda</b><span className="text-white/70">Dinos qué días y horas atiendes y tus clientes empiezan a pedir cita.</span></span>
          <ChevronRight size={18} />
        </Link>
      )}

      {pendientes.length > 0 && (
        <section className="mb-6">
          <h2 className="mb-2 flex items-center gap-2 px-1 text-sm font-extrabold">Por confirmar <span className="numeros rounded-full bg-chispa px-2 py-0.5 text-[11px] text-white">{pendientes.length}</span></h2>
          <ul className="grid grid-cols-1 gap-2">{pendientes.map((c) => <Tarjeta key={c.id} c={c} conDia alAbrir={() => setAbierta(c)} />)}</ul>
        </section>
      )}

      <div className="rounded-xl3 border border-white bg-white p-4 shadow-tarjeta">
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => mover(-7)} aria-label="Semana anterior" className="grid h-10 w-10 place-items-center rounded-xl hover:bg-fondo"><ChevronLeft size={19} /></button>
          <button type="button" onClick={() => mover(7)} aria-label="Semana siguiente" className="grid h-10 w-10 place-items-center rounded-xl hover:bg-fondo"><ChevronRight size={19} /></button>
          {dia !== hoyCo() && <button type="button" onClick={() => setDia(hoyCo())} className="h-9 rounded-xl px-2.5 text-sm font-bold text-cian-700 hover:bg-fondo">Hoy</button>}
          <div className="ml-auto flex rounded-xl bg-fondo p-1" role="group" aria-label="Ver por">
            {[false, true].map((s) => (
              <button key={String(s)} type="button" aria-pressed={porSemana === s} onClick={() => setPorSemana(s)}
                className={cn('h-8 rounded-lg px-3 text-[13px] font-bold', porSemana === s ? 'bg-white shadow-tarjeta' : 'text-suave')}>{s ? 'Semana' : 'Día'}</button>
            ))}
          </div>
        </div>
        <div className="mt-3 grid grid-cols-7 gap-1">
          {semana.map((f) => {
            const on = f === dia && !porSemana, n = activas(f)
            return (
              <button key={f} type="button" onClick={() => { setDia(f); setPorSemana(false) }} aria-pressed={on} aria-label={`${diaLargo(f)}: ${n} ${n === 1 ? 'cita' : 'citas'}`}
                className={cn('flex flex-col items-center rounded-2xl py-2 transition-colors', on ? 'bg-tinta text-white' : 'hover:bg-fondo', f === hoyCo() && !on && 'ring-2 ring-inset ring-cian/40')}>
                <span className="text-[11px] font-semibold capitalize opacity-60">{nombreCorto(f)}</span>
                <span className="numeros text-base font-extrabold">{numeroDia(f)}</span>
                <span className={cn('numeros mt-0.5 h-4 min-w-4 rounded-full px-1 text-[10px] font-bold leading-4', n ? (on ? 'bg-white/20' : 'bg-cian-50 text-cian-700') : 'opacity-0')}>{n}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" disabled={!agenda?.disponible} onClick={() => setNueva(SIN_DATOS)} className={claseBoton('primario', 'h-12 px-3 text-sm')}><CalendarPlus size={17} /> Nueva cita</button>
        <button type="button" disabled={!agenda} onClick={() => setBloquear(true)} className={claseBoton('suave', 'h-12 px-3 text-sm')}><Ban size={17} /> Bloquear horas</button>
      </div>

      {error && <div className="mt-4"><Falla texto={error} reintentar={recargar} /></div>}

      <div className="mt-5 grid grid-cols-1 gap-5">
        {lista === null ? [0, 1].map((i) => <div key={i} className="h-20 animate-pulse rounded-xl2 bg-white/70" />)
          : mostrar.map((f) => {
            const citas = del(f)
            const bloqueos = (agenda?.bloqueos ?? []).filter((x) => fechaDe(x.inicio) <= f && fechaDe(new Date(x.fin).getTime() - 1) >= f)
            const ordenes = ocupadas.filter((x) => fechaDe(x.inicio) <= f && fechaDe(new Date(x.fin).getTime() - 1) >= f)
            if (porSemana && !citas.length && !bloqueos.length && !ordenes.length) return null
            return (
              <section key={f}>
                <h2 className="mb-2 px-1 text-sm font-extrabold first-letter:uppercase">{f === hoyCo() ? `Hoy, ${diaLargo(f)}` : diaLargo(f)}</h2>
                {bloqueos.map((x) => <p key={x.id} className="mb-2 flex items-center gap-2 rounded-2xl bg-white/70 px-4 py-2.5 text-[13px] font-semibold text-suave"><Ban size={14} className="shrink-0" /> {textoBloqueo(x, f)}</p>)}
                {ordenes.map((x) => <p key={x.orden} className="mb-2 flex items-center gap-2 rounded-2xl bg-white/70 px-4 py-2.5 text-[13px] font-semibold text-suave"><Wrench size={14} className="shrink-0" /> <span className="min-w-0 break-words">{rato(x, f, 'Ocupado')} · Orden {x.orden} de Magenta</span></p>)}
                {citas.length ? <ul className="grid grid-cols-1 gap-2">{citas.map((c) => <Tarjeta key={c.id} c={c} alAbrir={() => setAbierta(c)} />)}</ul>
                  : !bloqueos.length && !ordenes.length && <p className="rounded-xl2 bg-white/70 px-4 py-6 text-center text-sm text-suave">{agenda?.config.activa && !agenda.config.dias[diaSemana(f)]?.length ? 'Este día no atiendes.' : 'Sin citas este día.'}</p>}
              </section>
            )
          })}
        {lista && porSemana && !semana.some((f) => del(f).length) && <p className="rounded-xl2 bg-white/70 px-4 py-6 text-center text-sm text-suave">Sin citas esta semana.</p>}
      </div>

      <Hoja abierta={!!abierta} alCerrar={() => setAbierta(null)} titulo="Cita">
        {abierta && <Detalle key={abierta.id} cita={abierta} negocio={b.negocio} alCambiar={recargar} />}
      </Hoja>
      <Hoja abierta={!!nueva} alCerrar={() => setNueva(null)} titulo="Nueva cita">
        {nueva && <NuevaCita previo={nueva} dia={dia < hoyCo() ? hoyCo() : dia} minutos={agenda?.config.duracionBase ?? 30} negocio={b.negocio} alGuardar={(c) => { setDia(fechaDe(c.inicio)); recargar() }} />}
      </Hoja>
      <Hoja abierta={bloquear && !!agenda} alCerrar={() => setBloquear(false)} titulo="Bloquear horas">
        {agenda && <Bloqueos agenda={agenda} dia={dia < hoyCo() ? hoyCo() : dia} alCambiar={(bloqueos) => setAgenda({ ...agenda, bloqueos })} />}
      </Hoja>
    </>
  )
}

const Falla = ({ texto, reintentar }: { texto: string; reintentar: () => void }) => (
  <p className="mb-4 rounded-2xl bg-chispa-50 px-4 py-3 text-sm font-semibold text-chispa-600">{texto} <button type="button" onClick={reintentar} className="underline">Reintentar</button></p>
)

/** 'Bloqueado de 8:00 a. m. a 9:00 a. m.', solo la parte que cae en ese día. */
function rato(x: { inicio: string; fin: string }, f: string, palabra: string) {
  const desde = fechaDe(x.inicio) < f ? '00:00' : horaDe(x.inicio)
  const hasta = fechaDe(x.fin) > f ? '24:00' : horaDe(x.fin)
  return desde === '00:00' && hasta === '24:00' ? `Todo el día ${palabra.toLowerCase()}` : `${palabra} de ${horaBonita(desde)} a ${hasta === '24:00' ? 'medianoche' : horaBonita(hasta)}`
}

function textoBloqueo(x: AgendaNegocio['bloqueos'][number], f: string) {
  const r = rato(x, f, 'Bloqueado')
  return x.motivo ? `${r} · ${x.motivo}` : r
}

function Chip({ c }: { c: Cita }) {
  const e = ESTADO_CITA[c.estado]
  return <span className={cn('shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold', e.clase)}>{e.texto}</span>
}

function Tarjeta({ c, conDia, alAbrir }: { c: Cita; conDia?: boolean; alAbrir: () => void }) {
  const apagada = c.estado === 'cancelada' || c.estado === 'vencida'
  return (
    <li>
      <button type="button" onClick={alAbrir}
        className={cn('flex w-full items-center gap-3 rounded-xl2 border bg-white p-3.5 text-left shadow-tarjeta transition-transform hover:-translate-y-0.5', c.estado === 'pendiente' ? 'border-chispa/40' : 'border-white', apagada && 'opacity-60')}>
        <span className="w-[74px] shrink-0">
          {conDia && <span className="block text-[11px] font-bold text-suave first-letter:uppercase">{diaCorto(fechaDe(c.inicio))}</span>}
          <span className={cn('numeros block whitespace-nowrap text-sm font-extrabold', apagada && 'line-through')}>{horaBonita(horaDe(c.inicio))}</span>
          <span className="block text-[11px] text-suave">{duracionBonita((+new Date(c.fin) - +new Date(c.inicio)) / 60_000)}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-bold">{c.cliente.nombre}</span>
          <span className="block truncate text-[13px] text-suave">{c.servicios || 'Sin servicio'}</span>
        </span>
        <Chip c={c} />
      </button>
    </li>
  )
}

/** Avisarle al cliente: el negocio lo manda desde su WhatsApp con el mensaje ya escrito. */
function BotonAvisar({ c, negocio }: { c: Cita; negocio: string }) {
  const n = numeroWhatsapp(c.cliente.celular)
  if (!n) return null
  return (
    <a href={enlaceWhatsapp(n, mensajeCita(c, negocio))} target="_blank" rel="noopener noreferrer" className={claseBoton('primario', 'h-12 w-full bg-[#25D366] text-sm hover:bg-[#1fb857]')}>
      <MessageCircle size={18} /> Avisarle por WhatsApp
    </a>
  )
}

function Choque({ texto, insistir, ocupado }: { texto: string; insistir: () => void; ocupado: boolean }) {
  return (
    <div role="alert" className="mt-4 rounded-2xl bg-chispa-50 px-4 py-3 text-sm font-semibold text-chispa-600">
      {texto}
      <button type="button" disabled={ocupado} onClick={insistir} className="mt-1 block font-extrabold underline">Agendar de todos modos</button>
    </div>
  )
}

function Detalle({ cita, negocio, alCambiar }: { cita: Cita; negocio: string; alCambiar: () => void }) {
  const { borrador: b } = useBorrador()
  const { token } = useSesion()
  const [c, setC] = useState(cita)
  const [cambio, setCambio] = useState(false)
  const [moviendo, setMoviendo] = useState(false)
  const [fecha, setFecha] = useState(() => { const f = fechaDe(cita.inicio); return f < hoyCo() ? hoyCo() : f })
  const [hora, setHora] = useState(horaDe(cita.inicio))
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [choque, setChoque] = useState<{ texto: string; accion: AccionCita } | null>(null)

  async function hacer(accion: AccionCita, forzar = false) {
    setOcupado(true); setError(null); setChoque(null)
    try {
      setC(await cuentaApi.cambiarCita(token, b.id, c.id, { ...accion, forzar }))
      setCambio(accion.accion === 'confirmar' || accion.accion === 'mover' || accion.accion === 'cancelar')
      setMoviendo(false)
      alCambiar()
    } catch (e) {
      if (e instanceof ErrorApi && e.code === 'CHOQUE') setChoque({ texto: e.message, accion })
      else setError((e as Error).message)
    } finally { setOcupado(false) }
  }

  const paso = +new Date(c.inicio) < Date.now()
  const viva = c.estado === 'pendiente' || c.estado === 'confirmada' || c.estado === 'vencida'
  const wa = numeroWhatsapp(c.cliente.celular)

  return (
    <div className="pb-2 pt-2">
      <Chip c={c} />
      <h2 className="mt-2 pr-10 text-xl font-extrabold">{c.cliente.nombre}</h2>
      {c.cliente.celular && <p className="text-sm text-suave">{c.cliente.celular}</p>}
      {c.cliente.correo && <p className="break-all text-sm text-suave">{c.cliente.correo}</p>}
      <div className="mt-4 grid gap-2 rounded-2xl bg-fondo p-4 text-sm">
        <p className="flex gap-2.5 font-bold"><CalendarDays size={17} className="mt-0.5 shrink-0 text-cian-700" /> <span className="first-letter:uppercase">{cuando(c.inicio)}</span></p>
        <p className="flex gap-2.5"><Clock size={17} className="mt-0.5 shrink-0 text-cian-700" /> {duracionBonita((+new Date(c.fin) - +new Date(c.inicio)) / 60_000)}</p>
        {c.servicios && <p className="flex gap-2.5"><Check size={17} className="mt-0.5 shrink-0 text-cian-700" /> <span className="min-w-0">{c.servicios}</span></p>}
        {c.direccion && <p className="flex gap-2.5"><MapPin size={17} className="mt-0.5 shrink-0 text-cian-700" /> <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([c.direccion, b.ciudad].filter(Boolean).join(', '))}`} target="_blank" rel="noopener noreferrer" className="min-w-0 break-words font-semibold underline decoration-linea underline-offset-4">{c.direccion}</a></p>}
        {c.magenta?.orden ? <p className="flex gap-2.5"><Wrench size={17} className="mt-0.5 shrink-0 text-cian-700" /> <span>Orden <b className="numeros">{c.magenta.orden}</b> en Magenta</span></p>
          : c.magenta?.pendiente && c.estado === 'confirmada' && <p className="flex gap-2.5"><Wrench size={17} className="mt-0.5 shrink-0 text-cian-700" /> Creando la orden en Magenta</p>}
        {c.nota && <p className="whitespace-pre-line"><b>Nota:</b> {c.nota}</p>}
      </div>
      {c.estado === 'pendiente' && c.vence && <p className="mt-3 text-[13px] text-suave">Le apartamos la hora hasta el {cuando(c.vence)} Si no respondes, se libera.</p>}
      {c.estado === 'vencida' && <p className="mt-3 text-[13px] text-suave">No alcanzaste a responder y la hora se liberó. Todavía la puedes confirmar.</p>}
      {c.estado === 'cancelada' && c.canceloCliente && <p className="mt-3 text-[13px] text-suave">La canceló tu cliente.</p>}

      {error && <p role="alert" className="mt-4 rounded-2xl bg-chispa-50 px-4 py-3 text-sm font-semibold text-chispa-600">{error}</p>}
      {choque && <Choque texto={choque.texto} ocupado={ocupado} insistir={() => hacer(choque.accion, true)} />}

      {moviendo ? (
        <div className="mt-5">
          <div className="grid grid-cols-2 gap-3">
            <Entrada etiqueta="Día" tipo="date" valor={fecha} min={hoyCo()} alCambiar={setFecha} />
            <Entrada etiqueta="Hora" tipo="time" valor={hora} alCambiar={setHora} />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => { setMoviendo(false); setChoque(null) }} className={claseBoton('suave', 'h-12 text-sm')}>Volver</button>
            <button type="button" disabled={ocupado || !fecha || !hora} onClick={() => hacer({ accion: 'mover', fecha, hora })} className={claseBoton('primario', 'h-12 text-sm')}>Guardar hora</button>
          </div>
        </div>
      ) : (
        <div className="mt-5 grid gap-2">
          {cambio && c.cliente.correo && +new Date(c.inicio) > Date.now() && <p className="text-center text-[13px] text-suave">También le avisamos a su correo.</p>}
          {cambio && <BotonAvisar c={c} negocio={negocio} />}
          {(c.estado === 'pendiente' || c.estado === 'vencida') && <button type="button" disabled={ocupado} onClick={() => hacer({ accion: 'confirmar' })} className={claseBoton('primario', 'h-12')}><Check size={18} /> Confirmar cita</button>}
          {!cambio && wa && viva && (
            <a href={enlaceWhatsapp(wa, `Hola ${c.cliente.nombre.split(' ')[0]}, te escribo de ${negocio || 'nuestro negocio'} por tu cita del ${cuando(c.inicio)}`)} target="_blank" rel="noopener noreferrer" className={claseBoton('suave', 'h-12 text-sm')}><MessageCircle size={17} /> Escribirle por WhatsApp</a>
          )}
          {c.estado === 'confirmada' && paso && (
            <div className="grid grid-cols-2 gap-2">
              <button type="button" disabled={ocupado} onClick={() => hacer({ accion: 'atendida' })} className={claseBoton('primario', 'h-12 px-3 text-sm')}><Check size={16} /> Atendida</button>
              <button type="button" disabled={ocupado} onClick={() => hacer({ accion: 'no-asistio' })} className={claseBoton('suave', 'h-12 px-3 text-sm')}><UserX size={16} /> No asistió</button>
            </div>
          )}
          {viva && (
            <div className="grid grid-cols-2 gap-2">
              <button type="button" disabled={ocupado} onClick={() => setMoviendo(true)} className={claseBoton('suave', 'h-12 px-3 text-sm')}><CalendarClock size={16} /> Cambiar hora</button>
              <button type="button" disabled={ocupado} onClick={() => hacer({ accion: 'cancelar' })} className={claseBoton('fantasma', 'h-12 px-3 text-sm text-chispa-600')}><X size={16} /> Cancelar cita</button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function NuevaCita({ previo, dia, minutos, negocio, alGuardar }: { previo: Prellenado; dia: string; minutos: number; negocio: string; alGuardar: (c: Cita) => void }) {
  const { borrador: b } = useBorrador()
  const { token } = useSesion()
  const [d, setD] = useState({ ...previo, fecha: dia, hora: '09:00', minutos, direccion: '', nota: '' })
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [choque, setChoque] = useState<string | null>(null)
  const [hecha, setHecha] = useState<Cita | null>(null)
  const poner = (x: Partial<typeof d>) => { setD((v) => ({ ...v, ...x })); setChoque(null) }

  async function guardar(forzar = false) {
    setOcupado(true); setError(null); setChoque(null)
    try {
      const c = await cuentaApi.crearCita(token, b.id, {
        fecha: d.fecha, hora: d.hora, minutos: d.minutos, cliente: { nombre: d.nombre.trim(), celular: d.celular.trim() || null, correo: d.correo.trim() || null },
        direccion: d.direccion.trim() || null, servicios: d.servicios.trim(), nota: d.nota.trim() || null, cotizacionId: d.cotizacionId, forzar,
      })
      setHecha(c)
      alGuardar(c)
    } catch (e) {
      if (e instanceof ErrorApi && e.code === 'CHOQUE') setChoque(e.message)
      else setError((e as Error).message)
    } finally { setOcupado(false) }
  }

  if (hecha) {
    return (
      <div className="pb-2 pt-4 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-cian text-white"><Check size={26} strokeWidth={3} /></span>
        <h2 className="mt-3 text-xl font-extrabold">Cita agendada</h2>
        <p className="mb-5 mt-1 text-sm text-suave">{hecha.cliente.nombre}, {cuando(hecha.inicio)}</p>
        <BotonAvisar c={hecha} negocio={negocio} />
      </div>
    )
  }

  const opciones = [...new Set([15, 30, 45, 60, 90, 120, 180, 240, d.minutos])].sort((x, y) => x - y)
  return (
    <form className="grid gap-3 pb-2 pt-2" onSubmit={(e) => { e.preventDefault(); guardar() }}>
      <h2 className="pr-10 text-xl font-extrabold">Nueva cita</h2>
      <Entrada etiqueta="Cliente" valor={d.nombre} max={80} alCambiar={(nombre) => poner({ nombre })} requerido />
      <Entrada etiqueta="Celular (opcional)" tipo="tel" valor={d.celular} max={20} alCambiar={(celular) => poner({ celular })} />
      <Entrada etiqueta="Correo (opcional)" tipo="email" valor={d.correo} max={120} alCambiar={(correo) => poner({ correo })} />
      <div className="grid grid-cols-2 gap-3">
        <Entrada etiqueta="Día" tipo="date" valor={d.fecha} min={hoyCo()} alCambiar={(fecha) => poner({ fecha })} requerido />
        <Entrada etiqueta="Hora" tipo="time" valor={d.hora} alCambiar={(hora) => poner({ hora })} requerido />
      </div>
      <label className="block">
        <span className="text-xs font-bold uppercase tracking-[0.12em] text-suave">Duración</span>
        <select value={d.minutos} onChange={(e) => poner({ minutos: Number(e.target.value) })} className={ENTRADA}>{opciones.map((m) => <option key={m} value={m}>{duracionBonita(m)}</option>)}</select>
      </label>
      <Entrada etiqueta="Servicio" valor={d.servicios} max={500} alCambiar={(servicios) => poner({ servicios })} />
      {b.sector === 'mantenimiento' && <Entrada etiqueta="Dirección (opcional)" valor={d.direccion} max={200} alCambiar={(direccion) => poner({ direccion })} />}
      <Entrada etiqueta="Nota (opcional)" valor={d.nota} max={500} alCambiar={(nota) => poner({ nota })} />
      {error && <p role="alert" className="rounded-2xl bg-chispa-50 px-4 py-3 text-sm font-semibold text-chispa-600">{error}</p>}
      {choque && <Choque texto={choque} ocupado={ocupado} insistir={() => guardar(true)} />}
      <button type="submit" disabled={ocupado || d.nombre.trim().length < 2 || !d.fecha || !d.hora} className={claseBoton('primario', 'mt-1 h-12')}><CalendarPlus size={18} /> {ocupado ? 'Guardando…' : 'Agendar'}</button>
    </form>
  )
}

function Bloqueos({ agenda, dia, alCambiar }: { agenda: AgendaNegocio; dia: string; alCambiar: (b: AgendaNegocio['bloqueos']) => void }) {
  const { borrador: b } = useBorrador()
  const { token } = useSesion()
  const avisar = useAviso()
  const [d, setD] = useState({ desde: dia, hasta: dia, todo: true, horaDesde: '08:00', horaHasta: '12:00', motivo: '' })
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const mal = d.todo ? d.hasta < d.desde : `${d.hasta}${d.horaHasta}` <= `${d.desde}${d.horaDesde}`

  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    setOcupado(true); setError(null)
    try {
      const x = await cuentaApi.bloquear(token, b.id, {
        desde: { fecha: d.desde, hora: d.todo ? '00:00' : d.horaDesde },
        hasta: d.todo ? { fecha: sumarDias(d.hasta, 1), hora: '00:00' } : { fecha: d.hasta, hora: d.horaHasta },
        motivo: d.motivo.trim() || null,
      })
      alCambiar([...agenda.bloqueos, x].sort((p, q) => p.inicio.localeCompare(q.inicio)))
      setD((v) => ({ ...v, motivo: '' }))
      avisar('Horas bloqueadas')
    } catch (err) { setError((err as Error).message) } finally { setOcupado(false) }
  }

  async function quitar(id: string) {
    setError(null)
    try { await cuentaApi.desbloquear(token, b.id, id); alCambiar(agenda.bloqueos.filter((x) => x.id !== id)); avisar('Bloqueo quitado') } catch (err) { setError((err as Error).message) }
  }

  return (
    <div className="pb-2 pt-2">
      <h2 className="pr-10 text-xl font-extrabold">Bloquear horas</h2>
      <p className="mt-1 text-sm text-suave">Un festivo, tus vacaciones o una reunión: nadie puede pedir cita en ese rato. Las citas que ya tienes no cambian.</p>
      <form onSubmit={guardar} className="mt-4 grid gap-3">
        <label className="flex items-center gap-3 rounded-2xl bg-fondo px-4 py-3 text-sm font-bold">
          <input type="checkbox" checked={d.todo} onChange={(e) => setD({ ...d, todo: e.target.checked })} className="h-5 w-5 accent-cian" /> Todo el día
        </label>
        <div className="grid grid-cols-2 gap-3">
          <Entrada etiqueta="Desde" tipo="date" valor={d.desde} min={hoyCo()} alCambiar={(desde) => setD({ ...d, desde, hasta: d.hasta < desde ? desde : d.hasta })} requerido />
          <Entrada etiqueta="Hasta" tipo="date" valor={d.hasta} min={d.desde} alCambiar={(hasta) => setD({ ...d, hasta })} requerido />
          {!d.todo && <Entrada etiqueta="Hora de inicio" tipo="time" valor={d.horaDesde} alCambiar={(horaDesde) => setD({ ...d, horaDesde })} requerido />}
          {!d.todo && <Entrada etiqueta="Hora final" tipo="time" valor={d.horaHasta} alCambiar={(horaHasta) => setD({ ...d, horaHasta })} requerido />}
        </div>
        <Entrada etiqueta="Motivo (solo lo ves tú)" valor={d.motivo} max={80} alCambiar={(motivo) => setD({ ...d, motivo })} />
        {error && <p role="alert" className="rounded-2xl bg-chispa-50 px-4 py-3 text-sm font-semibold text-chispa-600">{error}</p>}
        <button type="submit" disabled={ocupado || mal || !d.desde || !d.hasta} className={claseBoton('primario', 'h-12')}><Ban size={17} /> Bloquear</button>
      </form>
      {agenda.bloqueos.length > 0 && (
        <>
          <p className="mt-6 text-sm font-extrabold">Bloqueos próximos</p>
          <ul className="mt-2 grid gap-2">
            {agenda.bloqueos.map((x) => {
              const i = fechaDe(x.inicio), f = fechaDe(new Date(x.fin).getTime() - 1)
              return (
                <li key={x.id} className="flex items-center gap-3 rounded-2xl border border-linea px-4 py-2.5 text-sm">
                  <span className="min-w-0 flex-1"><b className="block first-letter:uppercase">{i === f ? diaCorto(i) : `${diaCorto(i)} a ${diaCorto(f)}`}</b>
                    <span className="block text-[13px] text-suave">{i === f ? textoBloqueo(x, i) : x.motivo || 'Bloqueado'}</span></span>
                  <button type="button" onClick={() => quitar(x.id)} aria-label="Quitar bloqueo" className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-suave hover:bg-fondo hover:text-chispa-600"><Trash2 size={16} /></button>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </div>
  )
}

const ENTRADA = 'mt-1.5 h-12 w-full min-w-0 rounded-2xl border border-linea bg-white px-3.5 text-[15px] font-semibold outline-none focus:border-cian focus:ring-4 focus:ring-cian/15'

function Entrada({ etiqueta, valor, alCambiar, tipo = 'text', max, min, requerido }: {
  etiqueta: string; valor: string; alCambiar: (v: string) => void; tipo?: string; max?: number; min?: string; requerido?: boolean
}) {
  return (
    <label className="block min-w-0">
      <span className="text-xs font-bold uppercase tracking-[0.12em] text-suave">{etiqueta}</span>
      <input type={tipo} value={valor} onChange={(e) => alCambiar(e.target.value)} maxLength={max} min={min} required={requerido} className={ENTRADA} />
    </label>
  )
}
