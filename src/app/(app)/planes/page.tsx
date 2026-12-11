'use client'
import { useState } from 'react'
import { motion } from 'framer-motion'
import { Check, Clock, Sparkles } from 'lucide-react'
import { useCuenta } from '@/lib/cuenta'
import { cn, dinero } from '@/lib/formato'
import { Cabecera } from '@/components/app/Cabecera'
import { useAviso } from '@/components/app/Aviso'

/** Planes de Kotiza, la prueba gratuita y cuánto lleva usado la cuenta. */
export default function Planes() {
  const { cuenta } = useCuenta()
  const avisar = useAviso()
  const [anual, setAnual] = useState(false)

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
          ) : <p className="mt-1 text-sm text-white/75">{plan.precioMes ? `${dinero(plan.precioMes)} al mes` : 'Sin costo'}</p>}

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Uso titulo="Cotizadores" valor={`${uso.negocios} de ${plan.negocios}`} pct={pct(uso.negocios, plan.negocios)} />
            <Uso titulo="Cotizaciones este mes" valor={plan.cotizacionesMes ? `${uso.cotizacionesMes} de ${plan.cotizacionesMes}` : `${uso.cotizacionesMes} · sin límite`} pct={pct(uso.cotizacionesMes, plan.cotizacionesMes)} />
          </div>
        </div>
      </motion.section>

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
              <button type="button" disabled={actual}
                onClick={() => avisar(p.precioMes ? 'Muy pronto podrás pagarlo en FactoNet. Mientras tanto sigues con tu prueba.' : 'Al terminar la prueba pasas a este plan sin hacer nada.')}
                className={cn('mt-5 h-11 rounded-2xl text-sm font-bold transition-colors disabled:opacity-50',
                  p.destacado ? 'bg-tinta text-white hover:bg-tinta-700' : 'border border-linea bg-white hover:border-tinta/30')}>
                {actual ? 'Tu plan actual' : p.precioMes ? `Elegir ${p.nombre}` : 'Plan sin costo'}
              </button>
            </motion.article>
          )
        })}
      </div>

      <p className="mt-6 flex items-start justify-center gap-2 text-center text-xs text-suave">
        <Sparkles size={14} className="mt-px shrink-0" /> Precios en pesos colombianos, IVA incluido. Se facturan en FactoNet con tu misma cuenta CycloNet.
      </p>
    </>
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
