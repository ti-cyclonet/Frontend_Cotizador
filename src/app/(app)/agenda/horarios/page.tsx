'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { ArrowLeft, CalendarClock, Clock, Copy, Plus, Sparkles, Timer, X } from 'lucide-react'
import { api, cuentaApi, type ConfigAgenda } from '@/lib/api'
import { duracionBonita, useAgenda } from '@/lib/agenda'
import { useBorrador } from '@/lib/borrador'
import { useSesion } from '@/lib/sesion'
import { useCarga } from '@/lib/useCarga'
import { cn } from '@/lib/formato'
import { claseBoton } from '@/components/ui/Boton'
import { Cabecera, Vacio } from '@/components/app/Cabecera'
import { useAviso } from '@/components/app/Aviso'

// Primero el lunes, como en el calendario de acá
const DIAS: [string, string][] = [['1', 'Lunes'], ['2', 'Martes'], ['3', 'Miércoles'], ['4', 'Jueves'], ['5', 'Viernes'], ['6', 'Sábado'], ['0', 'Domingo']]
const JORNADA = [{ desde: '08:00', hasta: '12:00' }, { desde: '14:00', hasta: '18:00' }]
const CAMPO = '[&::-webkit-calendar-picker-indicator]:hidden h-11 min-w-0 rounded-xl border border-linea bg-white px-2.5 text-sm font-semibold outline-none focus:border-cian focus:ring-4 focus:ring-cian/15'

const plazos = (l: number[], f: (n: number) => string, actual: number) => [...new Set([...l, actual])].sort((a, b) => a - b).map((n) => <option key={n} value={n}>{f(n)}</option>)

/** Cuándo atiende el negocio y con qué reglas le piden cita. */
export default function PaginaHorarios() {
  const { borrador: b, listo } = useBorrador()
  const { token, correo } = useSesion()
  const { agenda, error, recargar } = useAgenda()
  const avisar = useAviso()
  const router = useRouter()
  const [c, setC] = useState<ConfigAgenda | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [falla, setFalla] = useState<string | null>(null)
  const { datos: unidades } = useCarga(b.sector ? (s) => api.unidades(b.sector!, [], s) : null, `horarios-${b.sector}`)

  useEffect(() => { setC(agenda?.config ?? null) }, [agenda])

  if (!listo) return null
  const cabecera = (
    <>
      <Link href="/agenda" className="mb-3 inline-flex items-center gap-1.5 text-sm font-bold text-suave hover:text-tinta"><ArrowLeft size={16} /> Agenda</Link>
      <Cabecera titulo="Horarios" texto="Cuándo atiendes y cómo te piden cita." />
    </>
  )
  if (!b.slug) return <>{cabecera}<Vacio icono={<CalendarClock size={28} />} titulo="Primero arma tu catálogo" texto="Después pones aquí tus días y horas de atención."><Link href="/empezar" className={claseBoton('primario', 'h-12')}>Armar mi catálogo</Link></Vacio></>
  if (error) return <>{cabecera}<p className="rounded-2xl bg-chispa-50 px-4 py-3 text-sm font-semibold text-chispa-600">{error} <button type="button" onClick={recargar} className="underline">Reintentar</button></p></>
  if (!agenda || !c) return <>{cabecera}<div className="grid gap-3">{[0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-xl2 bg-white/70" />)}</div></>

  const poner = (x: Partial<ConfigAgenda>) => { setFalla(null); setC({ ...c, ...x }) }
  const franjas = (d: string, f: ConfigAgenda['dias'][string]) => poner({ dias: { ...c.dias, [d]: f } })
  const servicios = (unidades ?? []).filter((u) => u.codigo in b.unidades && u.tipo === 'SERVICIO')
  const hayDias = Object.values(c.dias).some((f) => f.length)
  const malas = Object.values(c.dias).flat().some((f) => !f.desde || !f.hasta || f.desde >= f.hasta)
  const cambiado = JSON.stringify(c) !== JSON.stringify(agenda.config)

  async function guardar() {
    setGuardando(true); setFalla(null)
    try {
      await cuentaApi.guardarAgenda(token, b.id, c!)
      avisar(c!.activa ? 'Listo: ya te pueden pedir cita' : 'Horarios guardados')
      router.push('/agenda')
    } catch (e) { setFalla((e as Error).message); setGuardando(false) }
  }

  const bloqueado = !agenda.disponible && !c.activa
  return (
    <>
      {cabecera}
      <div className="grid grid-cols-1 gap-5 pb-4">
        <section className="flex items-center gap-4 rounded-xl3 border border-white bg-white p-5 shadow-tarjeta">
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-extrabold">Recibir citas</h2>
            <p className="mt-0.5 text-[13px] leading-snug text-suave">
              {bloqueado ? 'La agenda viene en los planes Negocio y Pro.' : c.activa ? 'Tu cliente puede pedir cita al terminar su cotización.' : 'Apagada: tu cliente solo te envía la cotización.'}
            </p>
            {bloqueado && <Link href="/planes" className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-cian-700"><Sparkles size={14} /> Ver planes</Link>}
          </div>
          <Interruptor etiqueta="Recibir citas" activo={c.activa} bloqueado={bloqueado} alCambiar={() => poner({ activa: !c.activa })} />
        </section>

        <section className="flex items-center gap-4 rounded-xl3 border border-white bg-white p-5 shadow-tarjeta">
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-extrabold">Avisarme por correo</h2>
            <p className="mt-0.5 break-words text-[13px] leading-snug text-suave">Cuando te pidan, cambien o cancelen una cita, y si una está por vencerse. Llegan a {correo}.</p>
          </div>
          <Interruptor etiqueta="Avisarme por correo" activo={c.avisos} alCambiar={() => poner({ avisos: !c.avisos })} />
        </section>

        <section className="rounded-xl3 border border-white bg-white p-5 shadow-tarjeta">
          <h2 className="flex items-center gap-2 text-base font-extrabold"><Clock size={18} className="text-cian-700" /> Días y horas de atención</h2>
          <ul className="mt-3 divide-y divide-linea/70">
            {DIAS.map(([d, nombre], i) => {
              const f = c.dias[d] ?? []
              return (
                <li key={d} className="py-3.5">
                  <div className="flex items-center gap-3">
                    <label className="flex flex-1 items-center gap-3 text-[15px] font-bold">
                      <input type="checkbox" checked={f.length > 0} onChange={(e) => franjas(d, e.target.checked ? JORNADA : [])} className="h-5 w-5 accent-cian" /> {nombre}
                    </label>
                    {i === 0 && f.length > 0 && (
                      <button type="button" onClick={() => poner({ dias: { ...c.dias, ...Object.fromEntries(['2', '3', '4', '5'].map((x) => [x, f])) } })} className="inline-flex items-center gap-1.5 text-xs font-bold text-cian-700"><Copy size={13} /> Copiar hasta el viernes</button>
                    )}
                    {!f.length && <span className="text-[13px] text-suave">No atiendo</span>}
                  </div>
                  {f.map((x, j) => (
                    <div key={j} className="mt-2.5 flex items-center gap-2 sm:pl-8">
                      <input type="time" aria-label={`${nombre}, desde`} value={x.desde} onChange={(e) => franjas(d, f.map((y, k) => (k === j ? { ...y, desde: e.target.value } : y)))} className={cn(CAMPO, 'flex-1')} />
                      <span className="text-sm text-suave">a</span>
                      <input type="time" aria-label={`${nombre}, hasta`} value={x.hasta} onChange={(e) => franjas(d, f.map((y, k) => (k === j ? { ...y, hasta: e.target.value } : y)))} className={cn(CAMPO, 'flex-1', x.desde >= x.hasta && 'border-chispa')} />
                      <button type="button" aria-label="Quitar horario" onClick={() => franjas(d, f.filter((_, k) => k !== j))} className="grid h-11 w-9 shrink-0 place-items-center rounded-xl text-suave hover:bg-fondo hover:text-chispa-600"><X size={16} /></button>
                    </div>
                  ))}
                  {f.length > 0 && f.length < 4 && (
                    <button type="button" onClick={() => franjas(d, [...f, { desde: f[f.length - 1].hasta < '20:00' ? f[f.length - 1].hasta : '20:00', hasta: '22:00' }])} className="mt-2 inline-flex items-center gap-1 text-[13px] font-bold text-suave hover:text-cian-700 sm:pl-8"><Plus size={14} /> Agregar horario</button>
                  )}
                </li>
              )
            })}
          </ul>
        </section>

        <section className="grid gap-4 rounded-xl3 border border-white bg-white p-5 shadow-tarjeta sm:grid-cols-2">
          <Regla titulo="Citas al mismo tiempo" ayuda="Si trabajan varias personas, cuántas atienden a la vez.">
            <select value={c.cupos} onChange={(e) => poner({ cupos: Number(e.target.value) })} className={cn(CAMPO, 'w-full')}>{plazos([1, 2, 3, 4, 5, 6, 8, 10, 15, 20], String, c.cupos)}</select>
          </Regla>
          <Regla titulo="Ofrecer una hora cada" ayuda="Cada cuánto puede empezar una cita.">
            <select value={c.paso} onChange={(e) => poner({ paso: Number(e.target.value) })} className={cn(CAMPO, 'w-full')}>{plazos([15, 20, 30, 60], duracionBonita, c.paso)}</select>
          </Regla>
          <Regla titulo="Anticipación mínima" ayuda="Para que no te pidan cita ya mismo.">
            <select value={c.anticipacion} onChange={(e) => poner({ anticipacion: Number(e.target.value) })} className={cn(CAMPO, 'w-full')}>{plazos([0, 1, 2, 4, 12, 24, 48, 72], (n) => (n === 0 ? 'Sin anticipación' : n % 24 ? `${n} ${n === 1 ? 'hora' : 'horas'}` : `${n / 24} ${n === 24 ? 'día' : 'días'}`), c.anticipacion)}</select>
          </Regla>
          <Regla titulo="Hasta cuándo se puede pedir" ayuda="Qué tan lejos ven tus horas libres.">
            <select value={c.diasAdelante} onChange={(e) => poner({ diasAdelante: Number(e.target.value) })} className={cn(CAMPO, 'w-full')}>{plazos([7, 15, 30, 60, 90], (n) => `${n} días`, c.diasAdelante)}</select>
          </Regla>
        </section>

        {b.sector === 'eventos' ? (
          <section className="flex items-center gap-4 rounded-xl3 border border-white bg-white p-5 shadow-tarjeta">
            <div className="min-w-0 flex-1">
              <h2 className="flex items-center gap-2 text-base font-extrabold"><Timer size={18} className="text-cian-700" /> Cuánto dura la cita</h2>
              <p className="mt-1 text-[13px] text-suave">En minutos. Es la reunión para hablar del evento, no el evento.</p>
            </div>
            <Minutos etiqueta="Minutos de la cita" valor={c.duracionBase} alCambiar={(n) => poner({ duracionBase: n })} />
          </section>
        ) : (
          <section className="rounded-xl3 border border-white bg-white p-5 shadow-tarjeta">
            <h2 className="flex items-center gap-2 text-base font-extrabold"><Timer size={18} className="text-cian-700" /> Cuánto dura cada servicio</h2>
            <p className="mt-1 text-[13px] text-suave">En minutos. Con esto calculamos cuánto apartar en tu agenda.</p>
            <ul className="mt-3 divide-y divide-linea/70">
              {servicios.map((u) => (
                <li key={u.codigo} className="flex items-center gap-3 py-2.5">
                  <span className="min-w-0 flex-1 text-sm font-semibold">{u.nombre}</span>
                  <Minutos etiqueta={`Minutos de ${u.nombre}`} valor={c.duraciones[u.codigo] ?? u.duracionMin ?? c.duracionBase} alCambiar={(n) => poner({ duraciones: { ...c.duraciones, [u.codigo]: n } })} />
                </li>
              ))}
              {!unidades && <li className="h-12 animate-pulse" />}
            </ul>
          </section>
        )}

        {falla && <p role="alert" className="rounded-2xl bg-chispa-50 px-4 py-3 text-sm font-semibold text-chispa-600">{falla}</p>}
        {c.activa && !hayDias && <p className="rounded-2xl bg-chispa-50 px-4 py-3 text-sm font-semibold text-chispa-600">Marca al menos un día de atención para recibir citas.</p>}
        {malas && <p className="rounded-2xl bg-chispa-50 px-4 py-3 text-sm font-semibold text-chispa-600">Hay un horario que termina antes de empezar.</p>}
        <button type="button" onClick={guardar} disabled={guardando || !cambiado || malas || (c.activa && !hayDias)} className={claseBoton('primario', 'w-full disabled:cursor-not-allowed')}>
          {guardando ? 'Guardando…' : 'Guardar horarios'}
        </button>
      </div>
    </>
  )
}

function Interruptor({ etiqueta, activo, bloqueado, alCambiar }: { etiqueta: string; activo: boolean; bloqueado?: boolean; alCambiar: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={activo} aria-label={etiqueta} disabled={bloqueado} onClick={alCambiar}
      className={cn('relative h-8 w-14 shrink-0 rounded-full transition-colors disabled:opacity-40', activo ? 'bg-cian' : 'bg-linea')}>
      <motion.span layout transition={{ type: 'spring', stiffness: 500, damping: 34 }} className={cn('absolute top-1 h-6 w-6 rounded-full bg-white shadow-tarjeta', activo ? 'right-1' : 'left-1')} />
    </button>
  )
}

function Regla({ titulo, ayuda, children }: { titulo: string; ayuda: string; children: React.ReactNode }) {
  return <label className="block"><span className="block text-sm font-extrabold">{titulo}</span><span className="mb-2 block text-[13px] text-suave">{ayuda}</span>{children}</label>
}

/** Se escribe libre y se ajusta al salir, para poder borrar y volver a escribir. */
function Minutos({ etiqueta, valor, alCambiar }: { etiqueta: string; valor: number; alCambiar: (n: number) => void }) {
  const [t, setT] = useState(String(valor))
  useEffect(() => setT(String(valor)), [valor])
  return (
    <span className="flex shrink-0 items-center gap-1.5 text-[13px] text-suave">
      <input inputMode="numeric" aria-label={etiqueta} value={t} onChange={(e) => setT(e.target.value.replace(/\D/g, '').slice(0, 3))}
        onBlur={() => { const n = Math.min(720, Math.max(5, Number(t) || valor)); setT(String(n)); if (n !== valor) alCambiar(n) }}
        className={cn(CAMPO, 'numeros w-16 text-right text-tinta')} /> min
    </span>
  )
}
