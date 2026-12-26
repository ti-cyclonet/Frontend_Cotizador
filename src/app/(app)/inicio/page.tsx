'use client'
import { useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowRight, CalendarDays, Check, ChevronsUpDown, Clock, Eye, FileText, LayoutGrid, MessageCircle, MessagesSquare, Palette, QrCode, Store, Trophy } from 'lucide-react'
import { catalogoListo, useBorrador } from '@/lib/borrador'
import { useCuenta } from '@/lib/cuenta'
import { hace, useCotizaciones } from '@/lib/cotizaciones'
import { fechaDe, hoyCo, useCitas } from '@/lib/agenda'
import { cn, dineroCorto } from '@/lib/formato'
import { SelectorNegocio } from '@/components/app/SelectorNegocio'
import { Brillo, claseBoton } from '@/components/ui/Boton'
import { Contador } from '@/components/ui/Contador'
import { Vacio } from '@/components/app/Cabecera'
import { useAviso } from '@/components/app/Aviso'

const entrar = (i: number) => ({
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { type: 'spring' as const, stiffness: 260, damping: 26, delay: 0.05 + i * 0.06 },
})

const fecha = () => new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())

export default function Inicio() {
  const { borrador: b, listo, actualizar, negocios } = useBorrador()
  const { cuenta } = useCuenta()
  const { lista, cuenta: contar } = useCotizaciones()
  const { lista: citas, pendientes } = useCitas(hoyCo(), hoyCo())
  const [selector, setSelector] = useState(false)
  const avisar = useAviso()
  if (!listo) return null

  const hayCatalogo = catalogoListo(b)
  const pasos = [
    { titulo: hayCatalogo ? 'Tus servicios y precios' : b.sector ? 'Elige tus servicios y precios' : 'Elige tu sector, servicios y precios', hecho: hayCatalogo, icono: LayoutGrid, href: hayCatalogo ? '/precios' : '/empezar' },
    { titulo: 'Tu marca: logo y colores', hecho: Boolean(b.marca.logo), icono: Palette, href: '/marca' },
    { titulo: 'Tu WhatsApp para recibirlas', hecho: Boolean(b.whatsapp), icono: MessageCircle, href: '/qr' },
    { titulo: 'Comparte tu QR', hecho: b.compartido, icono: QrCode, href: '/qr' },
  ]
  const hechos = pasos.filter((p) => p.hecho).length
  const deHoy = (citas ?? []).filter((c) => c.estado === 'confirmada' && fechaDe(c.inicio) === hoyCo()).length

  return (
    <>
      <motion.p {...entrar(0)} className="text-sm font-semibold text-suave first-letter:uppercase">{fecha()}</motion.p>
      <motion.h1 {...entrar(1)} className="mt-1 text-[1.9rem] font-extrabold leading-tight tracking-[-0.025em] lg:text-[2.3rem]">
        Hola{b.negocio ? `, ${b.negocio}` : ''}
      </motion.h1>
      <motion.div {...entrar(1)} className="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setSelector(true)}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white bg-white px-3 text-xs font-bold text-tinta/75 shadow-tarjeta hover:text-tinta">
          <ChevronsUpDown size={13} /> {negocios.length > 1 ? `${negocios.length} cotizadores` : 'Mis cotizadores'}
        </button>
        {cuenta?.prueba.activa && (
          <Link href="/planes" className="inline-flex h-8 items-center gap-1.5 rounded-full bg-cian-50 px-3 text-xs font-bold text-cian-700">
            <Clock size={13} /> Prueba {cuenta.plan.nombre}: {cuenta.prueba.diasRestantes} {cuenta.prueba.diasRestantes === 1 ? 'día' : 'días'}
          </Link>
        )}
      </motion.div>
      <SelectorNegocio abierto={selector} alCerrar={() => setSelector(false)} />

      {!b.negocio && <NombreNegocio alGuardar={(negocio) => { actualizar({ negocio }); avisar('Listo, guardamos el nombre') }} />}

      {/* Progreso del cotizador */}
      <motion.section {...entrar(2)} className="relative mt-6 overflow-hidden rounded-xl3 bg-gradient-to-br from-tinta via-tinta-700 to-tinta-900 p-5 text-white shadow-elevada sm:p-6">
        <div aria-hidden className="absolute -right-10 -top-16 h-48 w-48 rounded-full bg-cian/25 blur-2xl" />
        <div className="relative flex items-center gap-5">
          <Anillo valor={hechos / pasos.length} />
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/60">Tu cotizador</p>
            <p className="mt-1 text-xl font-extrabold leading-snug">{hayCatalogo ? 'Vas muy bien' : 'Empecemos'}</p>
            <p className="text-sm text-white/70">{hechos} de {pasos.length} pasos para recibir cotizaciones</p>
          </div>
        </div>
        <ul className="relative mt-5 grid grid-cols-1 gap-2">
          {pasos.map((p, i) => {
            const contenido = (
              <>
                <span className={cn('grid h-8 w-8 place-items-center rounded-xl', p.hecho ? 'bg-cian text-white' : 'bg-white/10 text-white/80')}>
                  {p.hecho ? <Check size={16} strokeWidth={3} /> : <p.icono size={16} />}
                </span>
                <span className={cn('flex-1 text-sm font-bold', p.hecho && 'text-white/70 line-through decoration-white/30')}>{p.titulo}</span>
                {!p.hecho && <ArrowRight size={16} />}
              </>
            )
            const clase = 'flex items-center gap-3 rounded-2xl bg-white/[.06] px-3 py-2.5 transition-colors hover:bg-white/10'
            return (
              <motion.li key={p.titulo} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 + i * 0.07 }}>
                <Link href={p.href} className={clase}>{contenido}</Link>
              </motion.li>
            )
          })}
        </ul>
        {!hayCatalogo && (
          <Link href="/empezar" className={claseBoton('primario', 'relative mt-5 w-full bg-cian text-white shadow-cian hover:bg-cian-600')}>
            <Brillo /><span className="relative inline-flex items-center gap-2">Armar mi catálogo <ArrowRight size={18} /></span>
          </Link>
        )}
      </motion.section>

      {hayCatalogo && (
        <motion.div {...entrar(3)}>
          <Link href="/vista" className="mt-4 flex items-center gap-4 rounded-xl2 border border-white bg-white p-4 shadow-tarjeta transition-transform hover:-translate-y-0.5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-chispa-50 text-chispa-600"><Eye size={20} /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-extrabold">Mira cómo lo ve tu cliente</span>
              <span className="block text-[13px] text-suave">Prueba tu cotizador con tus colores, sin enviar nada</span>
            </span>
            <ArrowRight size={18} className="shrink-0 text-suave" />
          </Link>
        </motion.div>
      )}

      {hayCatalogo && (cuenta?.plan.agenda || pendientes.length > 0 || deHoy > 0) && (
        <motion.div {...entrar(3)}>
          <Link href="/agenda" className={cn('mt-3 flex items-center gap-4 rounded-xl2 border bg-white p-4 shadow-tarjeta transition-transform hover:-translate-y-0.5', pendientes.length ? 'border-chispa/40' : 'border-white')}>
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-cian-50 text-cian-700"><CalendarDays size={20} /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-extrabold">{pendientes.length ? `${pendientes.length} ${pendientes.length === 1 ? 'cita' : 'citas'} por confirmar` : 'Tu agenda'}</span>
              <span className="block text-[13px] text-suave">{deHoy ? `Hoy tienes ${deHoy} ${deHoy === 1 ? 'cita' : 'citas'}` : 'Tus clientes te piden cita al terminar de cotizar'}</span>
            </span>
            <ArrowRight size={18} className="shrink-0 text-suave" />
          </Link>
        </motion.div>
      )}

      {/* Números */}
      <motion.div {...entrar(3)} className="mt-4 grid grid-cols-3 gap-3">
        {[
          { etiqueta: 'Nuevas', valor: contar('nueva'), icono: FileText, color: 'text-cian-700 bg-cian-50' },
          { etiqueta: 'En chat', valor: contar('en-chat'), icono: MessagesSquare, color: 'text-chispa-600 bg-chispa-50' },
          { etiqueta: 'Cerradas', valor: contar('cerrada'), icono: Trophy, color: 'text-tinta bg-fondo' },
        ].map(({ etiqueta, valor, icono: I, color }) => (
          <Link key={etiqueta} href="/cotizaciones" className="rounded-xl2 border border-white bg-white p-3.5 shadow-tarjeta transition-transform hover:-translate-y-0.5 sm:p-4">
            <span className={cn('grid h-9 w-9 place-items-center rounded-xl', color)}><I size={17} /></span>
            <Contador valor={valor} formato={(n) => String(Math.round(n))} className="numeros mt-3 block text-2xl font-extrabold" />
            <span className="text-xs font-semibold text-suave">{etiqueta}</span>
          </Link>
        ))}
      </motion.div>

      {/* Últimas cotizaciones */}
      <motion.section {...entrar(4)} className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-extrabold">Últimas cotizaciones</h2>
          <Link href="/cotizaciones" className="text-sm font-bold text-cian-700">Ver todas</Link>
        </div>
        {lista && lista.length > 0 ? (
          <ul className="grid grid-cols-1 gap-2">
            {lista.slice(0, 3).map((c) => (
              <li key={c.id}>
                <Link href="/cotizaciones" className="flex items-center gap-3 rounded-xl2 border border-white bg-white p-3.5 shadow-tarjeta transition-transform hover:-translate-y-0.5">
                  <span className={cn('h-2.5 w-2.5 shrink-0 rounded-full', c.estado === 'nueva' ? 'bg-chispa' : c.estado === 'cerrada' ? 'bg-cian' : 'bg-linea')} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-bold">{c.cliente.nombre}</span>
                    <span className="block truncate text-[13px] text-suave">{c.items.map((i) => i.nombre).join(', ')}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="numeros block text-sm font-extrabold">{dineroCorto(c.total)}</span>
                    <span className="block text-xs text-suave">{hace(c.creado)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Vacio icono={<FileText size={28} />} titulo="Aún no tienes cotizaciones"
            texto="Cuando compartas tu QR, tus clientes cotizan solos y aquí ves cada una.">
            <Link href="/qr" className={claseBoton('suave', 'h-12')}>
              <QrCode size={18} /> Compartir mi QR
            </Link>
          </Vacio>
        )}
      </motion.section>
    </>
  )
}

/** Anillo de progreso que se llena al entrar. */
function Anillo({ valor }: { valor: number }) {
  const r = 30, c = 2 * Math.PI * r
  return (
    <div className="relative h-[76px] w-[76px] shrink-0">
      <svg viewBox="0 0 76 76" className="h-full w-full -rotate-90">
        <circle cx="38" cy="38" r={r} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="8" />
        <motion.circle cx="38" cy="38" r={r} fill="none" stroke="#08B4D6" strokeWidth="8" strokeLinecap="round"
          strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - valor) }}
          transition={{ duration: 1.1, delay: 0.3, ease: [0.22, 1, 0.36, 1] }} />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-lg font-extrabold">
        <Contador valor={Math.round(valor * 100)} formato={(n) => `${Math.round(n)}%`} />
      </span>
    </div>
  )
}

function NombreNegocio({ alGuardar }: { alGuardar: (n: string) => void }) {
  const [valor, setValor] = useState('')
  return (
    <motion.form {...entrar(2)} onSubmit={(e) => { e.preventDefault(); if (valor.trim()) alGuardar(valor.trim()) }}
      className="mt-5 flex items-center gap-3 rounded-xl2 border border-white bg-white p-2 pl-4 shadow-tarjeta focus-within:border-cian focus-within:ring-4 focus-within:ring-cian/15">
      <Store size={19} className="shrink-0 text-cian-700" />
      <input value={valor} onChange={(e) => setValor(e.target.value)} maxLength={60} placeholder="¿Cómo se llama tu negocio?"
        aria-label="Nombre del negocio" className="min-w-0 flex-1 bg-transparent text-[15px] font-semibold outline-none placeholder:text-suave/70" />
      <button type="submit" disabled={!valor.trim()} className="h-10 rounded-xl bg-tinta px-4 text-sm font-bold text-white transition-opacity disabled:opacity-30">Guardar</button>
    </motion.form>
  )
}
