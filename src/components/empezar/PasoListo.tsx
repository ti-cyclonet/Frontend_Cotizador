'use client'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { BadgeCheck, Check, Copy, Download, Eye, LayoutDashboard, MessageCircle, PencilLine, Share2, Sparkles } from 'lucide-react'
import { useCompartir } from '@/lib/compartir'
import { TarjetaQr } from '@/components/app/TarjetaQr'
import { useAviso } from '@/components/app/Aviso'
import { api } from '@/lib/api'
import { useBorrador } from '@/lib/borrador'
import { useCarga } from '@/lib/useCarga'
import { dineroCorto, precioUnidad } from '@/lib/formato'
import { KSimbolo } from '@/components/marca/Logo'
import { Icono } from '@/components/ui/Icono'
import { Boton, Brillo, claseBoton } from '@/components/ui/Boton'
import { Contador } from '@/components/ui/Contador'
import { cascada } from './Encabezado'
import { claveEspecialidades } from './PasoUnidades'

export function PasoListo({ sector, especialidades, unidades, alRevisar }: {
  sector: string
  especialidades: string[]
  unidades: Record<string, number>
  alRevisar: () => void
}) {
  const { datos } = useCarga(
    (s) => Promise.all([api.sector(sector, s), api.unidades(sector, especialidades, s)]),
    `${sector}|${claveEspecialidades(especialidades)}`,
  )
  const c = useCompartir()
  const { borrador } = useBorrador()
  const avisar = useAviso()
  const elegidas = (datos?.[1] ?? []).filter((u) => unidades[u.codigo] !== undefined)
  const servicios = elegidas.filter((u) => u.tipo !== 'RECARGO')
  const ajustes = elegidas.length - servicios.length
  const porCategoria = (datos?.[0].categorias ?? [])
    .map((c) => {
      const items = servicios.filter((u) => u.categoria === c.slug)
      const precios = items.map((u) => unidades[u.codigo])
      return { ...c, items, min: Math.min(...precios), max: Math.max(...precios) }
    })
    .filter((c) => c.items.length)

  return (
    <div className="text-center">
      <div className="mx-auto h-28 w-28 rounded-[2rem] bg-white p-4 shadow-elevada">
        <KSimbolo animada className="h-full w-full" titulo="Kotiza" />
      </div>
      <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
        className="mt-6 text-[1.9rem] font-extrabold leading-tight tracking-[-0.025em] sm:text-4xl">
        Tu catálogo está listo
      </motion.h1>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.65 }} className="mt-2 text-[15px] text-suave">
        <b className="text-tinta"><Contador valor={servicios.length} formato={(n) => String(Math.round(n))} /> servicios</b>
        {ajustes > 0 && <> y <b className="text-tinta">{ajustes} {ajustes === 1 ? 'ajuste' : 'ajustes'}</b></>} con precio. Con esto Kotiza arma las cotizaciones.
      </motion.p>

      {sector === 'turismo' && !borrador.presentacion.rnt && (
        <Link href="/presentacion" className="mx-auto mt-6 flex max-w-md items-center gap-3 rounded-xl2 border border-chispa/30 bg-white p-4 text-left shadow-tarjeta">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-chispa-50 text-chispa-600"><BadgeCheck size={19} /></span>
          <span className="min-w-0 flex-1 text-sm"><b className="block">Agrega tu RNT</b><span className="text-suave">La ley pide mostrar tu Registro Nacional de Turismo donde te anuncias.</span></span>
        </Link>
      )}

      {/* Compartir: el QR y el enlace, listos desde ya */}
      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8, type: 'spring', stiffness: 160, damping: 20 }}
        className="mx-auto mt-8 max-w-md text-left" aria-labelledby="compartir-titulo">
        <h2 id="compartir-titulo" className="text-center text-lg font-extrabold">Compártelo con tus clientes</h2>
        <p className="mt-1 text-center text-sm text-suave">Quien abra tu enlace o escanee tu QR cotiza solo y te llega la cotización.</p>
        {c.error?.code === 'LIMITE_NEGOCIOS' ? (
          <div className="mt-4 rounded-xl2 border border-white bg-white p-5 text-center shadow-tarjeta">
            <Sparkles size={22} className="mx-auto text-chispa" />
            <p className="mt-2 font-extrabold">Llegaste al tope de cotizadores de tu plan</p>
            <p className="mt-1 text-sm text-suave">Sube de plan para publicar este cotizador.</p>
            <Link href="/planes" className={claseBoton('primario', 'mt-4 h-11 w-full')}>Ver planes</Link>
          </div>
        ) : (
          <>
            <TarjetaQr c={c} className="mt-4" />
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <Boton onClick={c.porWhatsapp} disabled={!c.enlace} className="col-span-2 h-12 bg-[#128C7E] text-sm hover:bg-[#0f7a6e]"><MessageCircle size={18} /> Enviar por WhatsApp</Boton>
              <Boton variante="suave" onClick={async () => { if (!(await c.copiar())) avisar('No pudimos copiar; mantén presionado el enlace') }} disabled={!c.enlace} className="h-11 text-sm">
                {c.copiado ? <><Check size={16} /> Copiado</> : <><Copy size={16} /> Copiar enlace</>}
              </Boton>
              <Boton variante="suave" onClick={async () => { if (!(await c.descargar())) avisar('No pudimos crear la imagen') }} disabled={!c.qr} className="h-11 text-sm"><Download size={16} /> Descargar QR</Boton>
              <Boton variante="fantasma" onClick={c.compartir} disabled={!c.enlace} className="col-span-2 h-11 text-sm"><Share2 size={16} /> Más formas de compartir</Boton>
            </div>
          </>
        )}
      </motion.section>

      <motion.ul variants={cascada.contenedor} initial="initial" animate="animate" className="mt-10 grid gap-2.5 text-left sm:grid-cols-2">
        {porCategoria.map((c) => (
          <motion.li key={c.slug} variants={cascada.hijo} className="flex items-center gap-3 rounded-xl2 border border-white bg-white p-4 shadow-tarjeta">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cian-50 text-cian-700"><Icono nombre={c.icono} size={19} /></span>
            <span className="min-w-0 flex-1">
              <span className="block font-extrabold">{c.nombre}</span>
              <span className="block text-xs text-suave">{c.items.length} {c.items.length === 1 ? 'servicio' : 'servicios'}</span>
            </span>
            <span className="numeros text-right text-sm font-bold">
              {c.min === c.max ? dineroCorto(c.min) : <>{dineroCorto(c.min)}<span className="text-suave"> – </span>{dineroCorto(c.max)}</>}
            </span>
          </motion.li>
        ))}
      </motion.ul>

      {servicios.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, type: 'spring', stiffness: 160, damping: 20 }}
          className="mx-auto mt-8 max-w-sm rounded-[1.75rem] bg-tinta p-5 text-left text-white shadow-elevada">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/60">Así lo verá tu cliente</p>
          <ul className="mt-3 grid gap-2">
            {servicios.slice(0, 3).map((u) => (
              <li key={u.codigo} className="flex min-w-0 items-center justify-between gap-3 rounded-xl bg-white/10 px-3.5 py-2.5 text-sm">
                <span className="min-w-0 truncate font-semibold">{u.nombre}</span>
                <span className="numeros shrink-0 font-extrabold">{precioUnidad(unidades[u.codigo], 'FIJO')}</span>
              </li>
            ))}
          </ul>
        </motion.div>
      )}

      <div className="mx-auto mt-8 grid max-w-sm gap-3">
        <Link href="/inicio" className={claseBoton('primario', 'w-full')}><Brillo /><span className="relative inline-flex items-center gap-2"><LayoutDashboard size={18} /> Ir a mi panel</span></Link>
        <Link href="/vista" className={claseBoton('suave', 'w-full')}><Eye size={18} /> Ver cómo lo ve mi cliente</Link>
        <Boton variante="fantasma" className="w-full" onClick={alRevisar}><PencilLine size={18} /> Revisar mis precios</Boton>
      </div>
    </div>
  )
}
