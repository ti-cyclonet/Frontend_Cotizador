'use client'
import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Check, Clock, ExternalLink, FileText, Loader2, ShieldCheck, Sparkles } from 'lucide-react'
import { useCuenta } from '@/lib/cuenta'
import { useSesion } from '@/lib/sesion'
import { cuentaApi, ErrorApi, type Cuenta, type EstadoFactura, type Factura, type Plan } from '@/lib/api'
import { type LegalDocKey } from '@/lib/legal'
import { cn, dinero } from '@/lib/formato'
import { Cabecera } from '@/components/app/Cabecera'
import { useAviso } from '@/components/app/Aviso'
import { DocumentoLegal } from '@/components/app/DocumentoLegal'
import { Hoja } from '@/components/ui/Hoja'
import { Boton } from '@/components/ui/Boton'

const ESTADO_FACTURA: Record<EstadoFactura, { texto: string; clase: string }> = {
  por_pagar: { texto: 'Por pagar', clase: 'bg-chispa/10 text-chispa-600' },
  vence_hoy: { texto: 'Vence hoy', clase: 'bg-chispa/15 text-chispa-600' },
  vencida: { texto: 'Vencida', clase: 'bg-chispa text-white' },
  suspendida: { texto: 'Plan suspendido', clase: 'bg-chispa text-white' },
  en_revision: { texto: 'Pago en revisión', clase: 'bg-cian-50 text-cian-700' },
  pagada: { texto: 'Pagada', clase: 'bg-fondo text-suave' },
}

const fecha = (d: string | null) => (d ? new Date(`${d}T12:00:00`).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' }) : '')

/**
 * Planes de Kotiza, la prueba gratuita y cuánto lleva usado la cuenta.
 * Los planes son paquetes de Authoriza: se contratan aquí aceptando los
 * Términos (esa es la firma) y la factura se paga en FactoNet.
 */
export default function Planes() {
  const { cuenta, fijar } = useCuenta()
  const { token } = useSesion()
  const avisar = useAviso()
  const [anual, setAnual] = useState(false)
  const [elegido, setElegido] = useState<Plan | null>(null)
  const [facturas, setFacturas] = useState<Factura[] | null>(null)

  const pagado = !!cuenta?.contrato?.pagado
  const hayCuenta = !!cuenta
  useEffect(() => {
    if (!token || !hayCuenta) return
    cuentaApi.facturas(token).then((r) => setFacturas(r.facturas)).catch(() => setFacturas([]))
  }, [token, hayCuenta, pagado])

  if (!cuenta) {
    return (
      <>
        <Cabecera titulo="Planes" />
        <div className="grid gap-3">{[0, 1].map((i) => <div key={i} className="h-40 animate-pulse rounded-xl2 bg-white/70" />)}</div>
      </>
    )
  }

  const { plan, prueba, uso, planes } = cuenta
  const pct = (n: number, de: number | null) => (de ? Math.min(100, (n / de) * 100) : 8)
  const disponibles = cuenta.planesDisponibles !== false
  const pendientes = (facturas ?? []).filter((f) => f.estado !== 'pagada' && f.estado !== 'en_revision')

  return (
    <>
      <Cabecera titulo="Planes" texto="Paga por cuántos cotizadores tienes y cuántas cotizaciones recibes al mes." />

      <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-xl3 bg-gradient-to-br from-tinta via-tinta-700 to-tinta-900 p-5 text-white shadow-elevada sm:p-6">
        <div aria-hidden className="absolute -right-10 -top-16 h-48 w-48 rounded-full bg-cian/25 blur-2xl" />
        <div className="relative">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/60">{prueba.activa ? 'Prueba gratuita' : 'Tu plan'}</p>
          <p className="mt-1 text-2xl font-extrabold">Plan {plan.nombre}</p>
          {prueba.activa ? (
            <p className="mt-1 flex items-center gap-1.5 text-sm text-white/75">
              <Clock size={15} /> Te quedan {prueba.diasRestantes} {prueba.diasRestantes === 1 ? 'día' : 'días'} gratis. Luego pasas al plan Gratis si no eliges uno.
            </p>
          ) : (
            <p className="mt-1 text-sm text-white/75">
              {pagado ? 'Lo pagas en FactoNet con tu misma cuenta CycloNet.' : plan.precioMes ? `${dinero(plan.precioMes)} al mes` : 'Sin costo'}
            </p>
          )}

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Uso titulo="Cotizadores" valor={`${uso.negocios} de ${plan.negocios}`} pct={pct(uso.negocios, plan.negocios)} />
            <Uso titulo="Cotizaciones este mes" valor={plan.cotizacionesMes ? `${uso.cotizacionesMes} de ${plan.cotizacionesMes}` : `${uso.cotizacionesMes} · sin límite`} pct={pct(uso.cotizacionesMes, plan.cotizacionesMes)} />
          </div>
        </div>
      </motion.section>

      {pendientes.length > 0 && (
        <a href={pendientes[0].url} target="_blank" rel="noreferrer"
          className="mt-4 flex items-center gap-3 rounded-xl2 border border-chispa/30 bg-white p-4 shadow-tarjeta transition-transform hover:-translate-y-0.5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-chispa/10 text-chispa-600"><FileText size={18} /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-extrabold">Tienes {pendientes.length === 1 ? 'una factura' : `${pendientes.length} facturas`} por pagar</span>
            <span className="block text-[13px] text-suave">{dinero(pendientes[0].total)}{pendientes[0].vence ? ` · vence el ${fecha(pendientes[0].vence)}` : ''}. Págala en FactoNet.</span>
          </span>
          <ExternalLink size={16} className="shrink-0 text-suave" />
        </a>
      )}

      <div className="mx-auto mt-7 flex w-fit rounded-2xl border border-white bg-white/70 p-1 shadow-tarjeta">
        {[false, true].map((a) => (
          <button key={String(a)} type="button" onClick={() => setAnual(a)} aria-pressed={anual === a}
            className={cn('relative h-10 whitespace-nowrap rounded-xl px-4 text-sm font-bold transition-colors', anual === a ? 'text-white' : 'text-tinta/60')}>
            {anual === a && <motion.span layoutId="periodo" className="absolute inset-0 rounded-xl bg-tinta" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
            <span className="relative">{a ? 'Anual · 2 meses gratis' : 'Mensual'}</span>
          </button>
        ))}
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {planes.map((p, i) => {
          const actual = p.clave === plan.clave && !prueba.activa
          const vende = p.precioMes > 0 && !!p.packageId
          return (
            <motion.article key={p.clave} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 + i * 0.05 }}
              className={cn('relative flex flex-col rounded-xl2 border bg-white p-5 shadow-tarjeta', p.destacado ? 'border-cian ring-2 ring-cian/30' : 'border-white')}>
              {p.destacado && <span className="absolute -top-3 left-5 rounded-full bg-cian px-2.5 py-0.5 text-[11px] font-bold text-white">El más elegido</span>}
              <p className="text-lg font-extrabold">{p.nombre}</p>
              <p className="numeros mt-2 text-[1.7rem] font-extrabold leading-none">
                {p.precioMes ? dinero(anual ? p.precioAnual : p.precioMes) : '$0'}
                <span className="text-sm font-semibold text-suave"> {p.precioMes ? (anual ? '/ año' : '/ mes') : ''}</span>
              </p>
              {anual && p.precioAnual > 0 && <p className="mt-1 text-xs font-semibold text-cian-700">Equivale a {dinero(p.precioAnual / 12)} al mes</p>}
              <ul className="mt-4 grid flex-1 gap-2 text-sm">
                {p.incluye.map((x) => (
                  <li key={x} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-cian-700" strokeWidth={3} /> {x}</li>
                ))}
              </ul>
              <button type="button" disabled={actual || (p.precioMes > 0 && !vende)}
                onClick={() => (vende ? setElegido(p) : avisar(pagado ? 'Tu plan pagado sigue hasta que lo canceles en FactoNet.' : 'Al terminar la prueba pasas a este plan sin hacer nada.'))}
                className={cn('mt-5 h-11 rounded-2xl text-sm font-bold transition-colors disabled:opacity-50',
                  p.destacado ? 'bg-tinta text-white hover:bg-tinta-700' : 'border border-linea bg-white hover:border-tinta/30')}>
                {actual ? 'Tu plan actual' : !p.precioMes ? 'Plan sin costo' : vende ? `Elegir ${p.nombre}` : 'No disponible ahora'}
              </button>
            </motion.article>
          )
        })}
      </div>

      {!disponibles && (
        <p className="mt-4 rounded-xl2 bg-white/70 p-4 text-center text-sm text-suave">
          No pudimos conectar con CycloNet para traer los planes. Intenta de nuevo en un momento.
        </p>
      )}

      {facturas && facturas.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-2 px-1 text-sm font-extrabold">Tus facturas</h2>
          <ul className="overflow-hidden rounded-xl2 border border-white bg-white shadow-tarjeta">
            {facturas.map((f, i) => {
              const e = ESTADO_FACTURA[f.estado]
              return (
                <li key={f.codigo} className={cn(i > 0 && 'border-t border-linea/70')}>
                  <a href={f.url} target="_blank" rel="noreferrer" className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-fondo/60">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold">{f.codigo}{f.plan ? ` · ${f.plan}` : ''}</span>
                      <span className="block text-xs text-suave">{f.emitida ? `Emitida el ${fecha(f.emitida)}` : ''}{f.vence && f.estado !== 'pagada' ? ` · vence el ${fecha(f.vence)}` : ''}</span>
                    </span>
                    <span className="numeros text-sm font-extrabold">{dinero(f.total)}</span>
                    <span className={cn('whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold', e.clase)}>{e.texto}</span>
                  </a>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <p className="mt-6 flex items-start justify-center gap-2 text-center text-xs text-suave">
        <Sparkles size={14} className="mt-px shrink-0" /> Precios en pesos colombianos, IVA incluido. Se facturan en FactoNet con tu misma cuenta CycloNet.
      </p>

      <Hoja abierta={!!elegido} alCerrar={() => setElegido(null)} titulo="Contratar plan">
        {elegido && (
          <Contratar plan={elegido} anual={anual} alListo={(c, mensaje) => { fijar(c); setElegido(null); avisar(mensaje) }} />
        )}
      </Hoja>
    </>
  )
}

function Contratar({ plan, anual, alListo }: { plan: Plan; anual: boolean; alListo: (c: Cuenta, mensaje: string) => void }) {
  const { token } = useSesion()
  const [acepta, setAcepta] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [doc, setDoc] = useState<LegalDocKey | null>(null)
  const valor = anual ? plan.precioAnual : plan.precioMes

  const contratar = async () => {
    if (plan.clave === 'gratis') return
    setEnviando(true)
    setError(null)
    try {
      const r = await cuentaApi.contratar(token, plan.clave, anual ? 'anual' : 'mensual')
      alListo(r, r.pendiente ? 'Pedimos tu plan. Firma el contrato en FactoNet para activarlo.' : `Listo: ya tienes el plan ${plan.nombre}. Tu factura llega a FactoNet.`)
    } catch (e) {
      setError(e instanceof ErrorApi ? e.message : 'No pudimos contratar el plan. Intenta de nuevo.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="pb-2">
      <p className="pr-10 text-xs font-bold uppercase tracking-[0.14em] text-cian-700">{anual ? 'Pago anual' : 'Pago mensual'}</p>
      <h2 className="mt-1 pr-10 text-xl font-extrabold tracking-tight">Plan {plan.nombre}</h2>
      <p className="numeros mt-3 text-[2.2rem] font-extrabold leading-none">
        {dinero(valor)}<span className="text-base font-semibold text-suave"> {anual ? '/ año' : '/ mes'}</span>
      </p>
      <ul className="mt-4 grid gap-1.5 text-sm">
        {plan.incluye.map((x) => <li key={x} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-cian-700" strokeWidth={3} /> {x}</li>)}
      </ul>

      <div className="mt-5 flex gap-3 rounded-xl bg-fondo p-3.5 text-[13px] leading-snug text-tinta/80">
        <ShieldCheck size={18} className="mt-0.5 shrink-0 text-cian-700" />
        <p>El plan queda activo de inmediato. La factura te llega a <b className="text-tinta">FactoNet</b>, donde la pagas con tu misma cuenta CycloNet. Puedes cambiar de plan cuando quieras.</p>
      </div>

      <label className="mt-4 flex cursor-pointer items-start gap-3 text-sm">
        <input type="checkbox" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#132D46]" />
        <span className="text-tinta/80">
          Acepto los <button type="button" onClick={() => setDoc('terminos')} className="font-bold text-cian-700 underline-offset-2 hover:underline">Términos de Kotiza</button> y
          la <button type="button" onClick={() => setDoc('datos')} className="font-bold text-cian-700 underline-offset-2 hover:underline">autorización de datos</button>.
          Esta aceptación es mi firma del contrato.
        </span>
      </label>

      {error && <p className="mt-3 rounded-xl bg-chispa/10 px-3 py-2 text-sm font-semibold text-chispa-600">{error}</p>}

      <Boton className="mt-5 w-full" disabled={!acepta || enviando} onClick={contratar}>
        {enviando ? <><Loader2 size={18} className="animate-spin" /> Contratando…</> : `Contratar por ${dinero(valor)}`}
      </Boton>
      <DocumentoLegal clave={doc} alCerrar={() => setDoc(null)} />
    </div>
  )
}

function Uso({ titulo, valor, pct }: { titulo: string; valor: string; pct: number }) {
  return (
    <div className="rounded-2xl bg-white/[.07] p-3.5">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-semibold text-white/75">{titulo}</span>
        <span className="numeros font-extrabold">{valor}</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
        <motion.div className={cn('h-full rounded-full', pct >= 90 ? 'bg-chispa' : 'bg-cian')} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} />
      </div>
    </div>
  )
}
