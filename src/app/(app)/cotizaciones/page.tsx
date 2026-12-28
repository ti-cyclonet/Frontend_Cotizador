'use client'
import { useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import { Archive, CalendarDays, CalendarPlus, FileText, MessageCircle, MessagesSquare, QrCode, RotateCcw, Trophy } from 'lucide-react'
import type { Cotizacion, EstadoCotizacion } from '@/lib/api'
import { useBorrador } from '@/lib/borrador'
import { cuando, ESTADO_CITA } from '@/lib/agenda'
import { useCuenta } from '@/lib/cuenta'
import { hace, useCotizaciones } from '@/lib/cotizaciones'
import { enlaceWhatsapp, numeroWhatsapp } from '@/lib/cotizar'
import { cn, dinero, dineroCorto } from '@/lib/formato'
import { claseBoton } from '@/components/ui/Boton'
import { Hoja } from '@/components/ui/Hoja'
import { Cabecera, Vacio } from '@/components/app/Cabecera'

const PESTAÑAS: { clave: EstadoCotizacion; etiqueta: string; icono: typeof FileText; vacio: string }[] = [
  { clave: 'nueva', etiqueta: 'Nuevas', icono: FileText, vacio: 'Cuando un cliente termine su cotización, aparece aquí con todo lo que eligió.' },
  { clave: 'en-chat', etiqueta: 'En chat', icono: MessagesSquare, vacio: 'Aquí quedan las cotizaciones que estás negociando con tu cliente.' },
  { clave: 'cerrada', etiqueta: 'Cerradas', icono: Trophy, vacio: 'Las cotizaciones que cerraste quedan guardadas aquí.' },
]

export default function Cotizaciones() {
  const { borrador: b } = useBorrador()
  const { cuenta: plan } = useCuenta()
  const { lista, error, cambiarEstado, cuenta, recargar } = useCotizaciones()
  const [pestaña, setPestaña] = useState<EstadoCotizacion>('nueva')
  const [abierta, setAbierta] = useState<Cotizacion | null>(null)
  const [verDescartadas, setVerDescartadas] = useState(false)
  const actual = PESTAÑAS.find((p) => p.clave === pestaña)!
  const filtro: EstadoCotizacion = verDescartadas ? 'descartada' : pestaña
  const visibles = (lista ?? []).filter((c) => c.estado === filtro)

  const responder = (c: Cotizacion) => {
    const n = numeroWhatsapp(c.cliente.celular)
    if (!n) return
    window.open(enlaceWhatsapp(n, `Hola ${c.cliente.nombre.split(' ')[0]}, te escribo de ${b.negocio || 'nuestro negocio'} por la cotización que hiciste.`), '_blank', 'noopener')
    if (c.estado === 'nueva') cambiarEstado(c.id, 'en-chat')
  }
  const mover = (c: Cotizacion, e: EstadoCotizacion) => { cambiarEstado(c.id, e); setAbierta(null) }

  return (
    <>
      <Cabecera titulo="Cotizaciones" texto={b.negocio ? `Lo que cotizan los clientes de ${b.negocio}.` : 'Lo que tus clientes cotizan y lo que cierras con ellos.'} />

      <div role="tablist" className="mb-5 grid grid-cols-3 rounded-2xl border border-white bg-white/70 p-1 shadow-tarjeta">
        {PESTAÑAS.map((p) => {
          const on = p.clave === pestaña && !verDescartadas
          const n = cuenta(p.clave)
          return (
            <button key={p.clave} role="tab" aria-selected={on} type="button" onClick={() => { setPestaña(p.clave); setVerDescartadas(false) }}
              className={cn('relative flex h-11 items-center justify-center gap-1.5 rounded-xl text-sm font-bold transition-colors', on ? 'text-white' : 'text-tinta/60 hover:text-tinta')}>
              {on && <motion.span layoutId="pestaña-cotizaciones" className="absolute inset-0 rounded-xl bg-tinta shadow-elevada" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
              <span className="relative inline-flex items-center gap-1.5">
                <p.icono size={15} className="hidden sm:block" /> {p.etiqueta}
                {n > 0 && <span className={cn('numeros rounded-full px-1.5 text-[11px]', on ? 'bg-white/20' : 'bg-cian-50 text-cian-700')}>{n}</span>}
              </span>
            </button>
          )
        })}
      </div>

      {error && <p className="mb-4 rounded-2xl bg-chispa-50 px-4 py-3 text-sm font-semibold text-chispa-600">{error} <button type="button" onClick={recargar} className="underline">Reintentar</button></p>}

      <motion.div key={filtro} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 26 }}>
        {lista === null ? (
          <div className="grid gap-3">{[0, 1, 2].map((i) => <div key={i} className="h-24 animate-pulse rounded-xl2 bg-white/70" />)}</div>
        ) : visibles.length ? (
          <ul className="grid grid-cols-1 gap-3">
            <AnimatePresence initial={false}>
              {visibles.map((c) => (
                <motion.li key={c.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 40 }}>
                  <button type="button" onClick={() => setAbierta(c)}
                    className="w-full rounded-xl2 border border-white bg-white p-4 text-left shadow-tarjeta transition-transform hover:-translate-y-0.5">
                    <div className="flex items-start gap-3">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cian-50 text-sm font-extrabold text-cian-700">
                        {c.cliente.nombre.trim().split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase()}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-[15px] font-extrabold">{c.cliente.nombre}</span>
                          <span className="shrink-0 text-xs text-suave">{hace(c.creado)}</span>
                        </span>
                        <span className="mt-0.5 block truncate text-[13px] text-suave">{c.items.map((i) => (i.cantidad > 1 ? `${i.cantidad} × ${i.nombre}` : i.nombre)).join(', ')}</span>
                        <span className="numeros mt-1.5 block text-sm font-extrabold">{dineroCorto(c.rango[0])} – {dineroCorto(c.rango[1])}</span>
                        {c.cita && c.cita.estado !== 'cancelada' && (
                          <span className={cn('mt-1.5 inline-flex max-w-full items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-bold', ESTADO_CITA[c.cita.estado].clase)}>
                            <CalendarDays size={12} className="shrink-0" /> <span className="truncate">Cita {cuando(c.cita.inicio)}</span>
                          </span>
                        )}
                      </span>
                    </div>
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        ) : (
          <Vacio icono={<actual.icono size={28} />} titulo={verDescartadas ? 'Sin descartadas' : 'Nada por aquí todavía'} texto={verDescartadas ? 'Las cotizaciones que descartes quedan aquí.' : actual.vacio}>
            {pestaña === 'nueva' && !verDescartadas && (
              <Link href="/qr" className={claseBoton('primario', 'h-12')}><QrCode size={18} /> Compartir mi QR</Link>
            )}
          </Vacio>
        )}
      </motion.div>

      {cuenta('descartada') > 0 && (
        <button type="button" onClick={() => setVerDescartadas((v) => !v)} className="mx-auto mt-6 flex items-center gap-2 text-sm font-bold text-suave hover:text-tinta">
          <Archive size={15} /> {verDescartadas ? 'Volver' : `Ver descartadas (${cuenta('descartada')})`}
        </button>
      )}

      <Hoja abierta={!!abierta} alCerrar={() => setAbierta(null)} titulo="Cotización">
        {abierta && (
          <div className="pb-2 pt-2">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-suave">{hace(abierta.creado)}</p>
            <h2 className="mt-1 pr-10 text-xl font-extrabold">{abierta.cliente.nombre}</h2>
            {abierta.cliente.celular && <p className="text-sm text-suave">{abierta.cliente.celular}</p>}

            <ul className="mt-4 divide-y divide-linea/70 rounded-2xl border border-linea">
              {abierta.items.map((i) => (
                <li key={i.nombre} className="flex gap-3 px-4 py-2.5 text-sm">
                  <span className="min-w-0 flex-1">{i.cantidad > 1 && <span className="text-suave">{i.cantidad} × </span>}{i.nombre}</span>
                  <span className="numeros font-bold">{dinero(i.precio * i.cantidad)}</span>
                </li>
              ))}
              {abierta.ajustes.map((a) => (
                <li key={a.nombre} className="flex gap-3 px-4 py-2.5 text-sm text-tinta/80">
                  <span className="min-w-0 flex-1">{a.nombre}</span><span className="numeros font-bold">{a.valor}</span>
                </li>
              ))}
              <li className="flex gap-3 bg-fondo px-4 py-3 text-sm">
                <span className="flex-1 font-bold">Aproximado</span>
                <span className="numeros font-extrabold">{dinero(abierta.rango[0])} – {dinero(abierta.rango[1])}</span>
              </li>
            </ul>
            {abierta.nota && <p className="mt-3 whitespace-pre-line rounded-2xl bg-fondo px-4 py-3 text-sm"><b>Nota:</b> {abierta.nota}</p>}

            <div className="mt-5 grid gap-2">
              {abierta.cita && abierta.cita.estado !== 'cancelada' ? (
                <Link href="/agenda" className={claseBoton('suave', 'h-auto min-h-12 py-2.5 text-sm')}>
                  <CalendarDays size={17} className="shrink-0" /> <span>{ESTADO_CITA[abierta.cita.estado].texto}: {cuando(abierta.cita.inicio)}</span>
                </Link>
              ) : plan?.plan.agenda && (
                <Link href={`/agenda?cotizacion=${abierta.id}`} className={claseBoton('suave', 'h-12 text-sm')}><CalendarPlus size={17} /> Agendar cita</Link>
              )}
              {abierta.cliente.celular && (
                <button type="button" onClick={() => responder(abierta)} className={claseBoton('primario', 'h-12 bg-[#25D366] hover:bg-[#1fb857]')}>
                  <MessageCircle size={18} /> Responder por WhatsApp
                </button>
              )}
              <div className="grid grid-cols-2 gap-2">
                {abierta.estado !== 'cerrada'
                  ? <button type="button" onClick={() => mover(abierta, 'cerrada')} className={claseBoton('suave', 'h-12 text-sm')}><Trophy size={16} /> La cerré</button>
                  : <button type="button" onClick={() => mover(abierta, 'en-chat')} className={claseBoton('suave', 'h-12 text-sm')}><RotateCcw size={16} /> Reabrir</button>}
                {abierta.estado !== 'descartada'
                  ? <button type="button" onClick={() => mover(abierta, 'descartada')} className={claseBoton('fantasma', 'h-12 text-sm text-chispa-600')}><Archive size={16} /> Descartar</button>
                  : <button type="button" onClick={() => mover(abierta, 'nueva')} className={claseBoton('fantasma', 'h-12 text-sm')}><RotateCcw size={16} /> Recuperar</button>}
              </div>
            </div>
          </div>
        )}
      </Hoja>
    </>
  )
}
