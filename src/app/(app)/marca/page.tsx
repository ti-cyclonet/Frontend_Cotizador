'use client'
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import Link from 'next/link'
import { Check, Eye, ImagePlus, Loader2, Palette, RefreshCw, Sparkles, Trash2, Upload, Wand2 } from 'lucide-react'
import { api } from '@/lib/api'
import { useBorrador } from '@/lib/borrador'
import { useCuenta } from '@/lib/cuenta'
import { useCarga } from '@/lib/useCarga'
import { coloresDelLogo, paraBoton, PALETA_KOTIZA, prepararLogo, sugerirPaletas, textoSobre, type Paleta } from '@/lib/colores'
import { cn, dinero } from '@/lib/formato'
import { Cabecera } from '@/components/app/Cabecera'
import { useAviso } from '@/components/app/Aviso'
import { LogoNegocio } from '@/components/app/LogoNegocio'

const resorte = { type: 'spring' as const, stiffness: 320, damping: 28 }

export default function Marca() {
  const { borrador: b, listo, actualizar } = useBorrador()
  const avisar = useAviso()
  const entrada = useRef<HTMLInputElement>(null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [colores, setColores] = useState<string[]>([])
  const [arrastrando, setArrastrando] = useState(false)

  // Colores del logo guardado (al volver a la pantalla)
  useEffect(() => {
    if (!b.marca.logo) { setColores([]); return }
    coloresDelLogo(b.marca.logo).then(setColores).catch(() => setColores([]))
  }, [b.marca.logo])

  if (!listo) return null

  const paletas = b.marca.logo ? sugerirPaletas(colores) : [PALETA_KOTIZA]
  const elegir = (p: Paleta) => actualizar((x) => ({ marca: { ...x.marca, ...p } }))
  const igual = (p: Paleta) => p.principal.toLowerCase() === b.marca.principal.toLowerCase() && p.acento.toLowerCase() === b.marca.acento.toLowerCase()

  async function subir(archivo: File | undefined) {
    if (!archivo) return
    setError(null)
    setCargando(true)
    try {
      const logo = await prepararLogo(archivo)
      const tonos = await coloresDelLogo(logo)
      const [sugerida] = sugerirPaletas(tonos)
      setColores(tonos)
      actualizar((x) => ({ marca: { ...x.marca, logo, ...sugerida } }))
      avisar('Logo listo: te sugerimos colores')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos usar esa imagen.')
    } finally {
      setCargando(false)
      if (entrada.current) entrada.current.value = ''
    }
  }

  return (
    <>
      <Cabecera titulo="Tu marca" texto="Tu logo y tus colores en el cotizador que ven tus clientes." />

      <div className="grid gap-6 lg:grid-cols-[1fr_340px] lg:items-start">
        <div className="grid gap-5">
          {/* Logo */}
          <section className="rounded-xl3 border border-white bg-white p-5 shadow-tarjeta">
            <h2 className="flex items-center gap-2 text-base font-extrabold"><ImagePlus size={18} className="text-cian-700" /> Logo</h2>
            <input ref={entrada} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="hidden"
              onChange={(e) => subir(e.target.files?.[0])} aria-label="Subir logo" />

            <motion.button
              type="button" onClick={() => entrada.current?.click()} disabled={cargando}
              onDragOver={(e) => { e.preventDefault(); setArrastrando(true) }}
              onDragLeave={() => setArrastrando(false)}
              onDrop={(e) => { e.preventDefault(); setArrastrando(false); subir(e.dataTransfer.files?.[0]) }}
              whileTap={{ scale: 0.98 }}
              className={cn('mt-4 flex w-full items-center gap-4 rounded-2xl border-2 border-dashed p-4 text-left transition-colors',
                arrastrando ? 'border-cian bg-cian-50' : 'border-linea hover:border-cian/60 hover:bg-fondo/60')}
            >
              <AnimatePresence mode="wait">
                <motion.span key={b.marca.logo ?? 'vacio'} initial={{ scale: 0.6, opacity: 0, rotate: -6 }} animate={{ scale: 1, opacity: 1, rotate: 0 }}
                  exit={{ scale: 0.6, opacity: 0 }} transition={resorte} className="shrink-0">
                  {cargando
                    ? <span className="grid h-20 w-20 place-items-center rounded-2xl bg-fondo text-cian-700"><Loader2 size={26} className="animate-spin" /></span>
                    : <LogoNegocio className="h-20 w-20 rounded-2xl" texto="text-2xl" />}
                </motion.span>
              </AnimatePresence>
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 text-[15px] font-bold">
                  {b.marca.logo ? <><RefreshCw size={16} /> Cambiar logo</> : <><Upload size={16} /> Subir mi logo</>}
                </span>
                <span className="mt-0.5 block text-[13px] leading-snug text-suave">PNG, JPG, WebP o SVG. Mejor con fondo transparente. Máximo 5 MB.</span>
              </span>
            </motion.button>

            <AnimatePresence>
              {error && (
                <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                  role="alert" className="mt-3 overflow-hidden rounded-xl bg-chispa-50 px-3 py-2 text-sm font-semibold text-chispa-600">{error}</motion.p>
              )}
            </AnimatePresence>

            {b.marca.logo && (
              <button type="button" onClick={() => { actualizar((x) => ({ marca: { ...x.marca, logo: null } })); avisar('Quitamos el logo') }}
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-suave hover:text-chispa-600">
                <Trash2 size={15} /> Quitar logo
              </button>
            )}
          </section>

          {/* Colores */}
          <section className="rounded-xl3 border border-white bg-white p-5 shadow-tarjeta">
            <h2 className="flex items-center gap-2 text-base font-extrabold">
              <Wand2 size={18} className="text-cian-700" /> {b.marca.logo ? 'Colores sugeridos de tu logo' : 'Colores'}
            </h2>
            {!b.marca.logo && <p className="mt-1 text-[13px] text-suave">Sube tu logo y te sugerimos colores que combinan con él.</p>}

            {colores.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-suave">En tu logo:</span>
                {colores.map((c, i) => (
                  <motion.button key={c} type="button" title={`Usar ${c} como acento`} aria-label={`Usar ${c} como acento`}
                    initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...resorte, delay: i * 0.05 }} whileTap={{ scale: 0.85 }}
                    onClick={() => actualizar((x) => ({ marca: { ...x.marca, acento: c } }))}
                    className="h-7 w-7 rounded-full shadow-tarjeta ring-2 ring-white" style={{ background: c }} />
                ))}
              </div>
            )}

            <div className="mt-4 grid gap-2 sm:grid-cols-[repeat(auto-fit,minmax(190px,1fr))]">
              {paletas.map((p, i) => {
                const on = igual(p)
                return (
                  <motion.button key={`${p.principal}${p.acento}`} type="button" onClick={() => elegir(p)} aria-pressed={on}
                    initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ ...resorte, delay: 0.05 + i * 0.06 }} whileTap={{ scale: 0.97 }}
                    className={cn('flex min-w-0 items-center gap-3 rounded-2xl border p-3 text-left transition-colors',
                      on ? 'border-tinta bg-fondo' : 'border-linea hover:border-tinta/30')}>
                    <span className="flex shrink-0 -space-x-2">
                      <span className="h-9 w-9 rounded-full ring-2 ring-white" style={{ background: p.principal }} />
                      <span className="h-9 w-9 rounded-full ring-2 ring-white" style={{ background: p.acento }} />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm font-bold">{i === 0 && b.marca.logo ? 'Recomendada' : paletas.length === 1 ? 'Colores Kotiza' : `Opción ${i + 1}`}</span>
                    {on && <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-tinta text-white"><Check size={12} strokeWidth={3} /></span>}
                  </motion.button>
                )
              })}
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <SelectorColor etiqueta="Principal" valor={b.marca.principal}
                alCambiar={(v) => actualizar((x) => ({ marca: { ...x.marca, principal: v } }))}
                alSoltar={(v) => { const ok = paraBoton(v); if (ok !== v) { actualizar((x) => ({ marca: { ...x.marca, principal: ok } })); avisar('Lo oscurecimos un poco para que se lea') } }} />
              <SelectorColor etiqueta="Acento" valor={b.marca.acento}
                alCambiar={(v) => actualizar((x) => ({ marca: { ...x.marca, acento: v } }))} />
            </div>
          </section>
        </div>

        <VistaCliente />
      </div>
    </>
  )
}

function SelectorColor({ etiqueta, valor, alCambiar, alSoltar }: { etiqueta: string; valor: string; alCambiar: (v: string) => void; alSoltar?: (v: string) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-linea p-3 transition-colors hover:border-tinta/30">
      <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-xl shadow-tarjeta" style={{ background: valor }}>
        <input type="color" value={valor} onChange={(e) => alCambiar(e.target.value)} onBlur={(e) => alSoltar?.(e.target.value)}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0" aria-label={`Color ${etiqueta.toLowerCase()}`} />
      </span>
      <span>
        <span className="block text-xs font-bold text-suave">{etiqueta}</span>
        <span className="numeros text-sm font-bold uppercase">{valor}</span>
      </span>
    </label>
  )
}

/** Así se ve el cotizador del negocio con su logo y sus colores. */
function VistaCliente() {
  const { borrador: b } = useBorrador()
  const { cuenta } = useCuenta()
  const { principal, acento } = b.marca
  // Dos servicios del propio catálogo del negocio (o un ejemplo si aún no tiene)
  const { datos } = useCarga(b.sector ? (s) => api.unidades(b.sector!, [], s) : null, `marca-${b.sector}`)
  const propios = (datos ?? []).filter((u) => u.tipo === 'SERVICIO' && u.codigo in b.unidades).slice(0, 2)
    .map((u) => ({ nombre: u.nombre, precio: b.unidades[u.codigo] }))
  const items = propios.length ? propios : [{ nombre: 'Tu servicio más pedido', precio: 80000 }, { nombre: 'Otro de tus servicios', precio: 25000 }]
  const suma = items.reduce((t, i) => t + i.precio, 0)
  const rango = [Math.round((suma * 0.95) / 1000) * 1000, Math.round((suma * 1.1) / 1000) * 1000]
  return (
    <aside className="lg:sticky lg:top-8">
      <p className="mb-2 flex items-center gap-1.5 px-1 text-xs font-bold uppercase tracking-[0.14em] text-suave"><Palette size={14} /> Así lo ve tu cliente</p>
      <motion.div layout className="overflow-hidden rounded-[2rem] border-[6px] border-tinta-900 bg-white shadow-elevada">
        <motion.div layout className="px-5 pb-6 pt-5 transition-colors duration-500" style={{ background: principal, color: textoSobre(principal) }}>
          <div className="flex items-center gap-3">
            <LogoNegocio className="h-11 w-11 rounded-xl" />
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold">{b.negocio || 'Tu negocio'}</p>
              <p className="text-[11px] opacity-75">Cotiza en 1 minuto</p>
            </div>
          </div>
        </motion.div>
        <div className="-mt-3 rounded-t-[1.4rem] bg-white px-5 pb-5 pt-5">
          <p className="text-[13px] font-extrabold text-tinta">Tu cotización</p>
          <ul className="mt-3 grid grid-cols-1 gap-2">
            {items.map((it) => (
              <li key={it.nombre} className="flex items-center gap-2.5 rounded-xl bg-fondo px-3 py-2.5 text-[12px] font-semibold">
                <span className="grid h-5 w-5 place-items-center rounded-full text-white transition-colors duration-500" style={{ background: acento }}><Check size={11} strokeWidth={3} /></span>
                <span className="min-w-0 flex-1 truncate">{it.nombre}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 rounded-2xl p-3.5 transition-colors duration-500" style={{ background: `${acento}1a` }}>
            <p className="text-[11px] font-bold text-suave">Precio aproximado</p>
            <p className="numeros text-lg font-extrabold" style={{ color: paraBoton(acento) }}>{dinero(rango[0])} – {dinero(rango[1])}</p>
          </div>
          <div className="mt-4 flex h-11 items-center justify-center gap-1.5 rounded-xl text-[13px] font-bold transition-colors duration-500"
            style={{ background: principal, color: textoSobre(principal) }}>
            <Sparkles size={14} /> Deseo continuar
          </div>
          {cuenta?.plan.marcaKotiza && <p className="mt-3 text-center text-[10px] text-suave">Hecho con Kotiza</p>}
        </div>
      </motion.div>
      <Link href="/vista" className="mt-3 flex items-center justify-center gap-2 rounded-2xl bg-white/70 py-3 text-sm font-bold text-cian-700 transition-colors hover:bg-white">
        <Eye size={16} /> Probarlo completo como cliente
      </Link>
    </aside>
  )
}
