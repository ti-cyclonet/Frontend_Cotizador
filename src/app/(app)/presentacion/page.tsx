'use client'
import { useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import { BadgeCheck, Clock, Eye, ImagePlus, LayoutGrid, Loader2, MapPin, Plus, RefreshCw, Sparkles, Trash2, X } from 'lucide-react'
import { api, type CotizadorPublico } from '@/lib/api'
import { catalogoListo, useBorrador, type Presentacion } from '@/lib/borrador'
import { useCuenta } from '@/lib/cuenta'
import { useCarga } from '@/lib/useCarga'
import { prepararPortada } from '@/lib/colores'
import { cn } from '@/lib/formato'
import { claseBoton } from '@/components/ui/Boton'
import { Cabecera, Vacio } from '@/components/app/Cabecera'
import { useAviso } from '@/components/app/Aviso'
import { CotizadorCliente } from '@/components/cotizador/CotizadorCliente'

const MAX_DESTACADOS = 4
const IDEAS = ['Resultados el mismo día', 'Atención a domicilio', 'Más de 10 años de experiencia', 'Aceptamos todos los medios de pago']

/** La portada que ve el cliente antes de cotizar: foto, mensaje, lo que los distingue y dónde están. */
export default function PaginaPresentacion() {
  const { borrador: b, listo, actualizar } = useBorrador()
  const { cuenta } = useCuenta()
  const avisar = useAviso()
  const entrada = useRef<HTMLInputElement>(null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const p = b.presentacion
  const listoCatalogo = catalogoListo(b)

  const { datos } = useCarga(
    listoCatalogo ? (s) => Promise.all([api.sector(b.sector!, s), api.unidades(b.sector!, [], s)]) : null,
    `presentacion-${b.sector}`,
  )

  // La vista previa siempre muestra la portada, aunque esté apagada
  const vista = useMemo<CotizadorPublico>(() => {
    const [sector, todas] = datos ?? [null, []]
    return {
      slug: b.slug, nombre: b.negocio, marca: b.marca, whatsapp: b.whatsapp || null, sector: b.sector ?? '',
      presentacion: { ...p, activa: true },
      categorias: sector?.categorias ?? [],
      unidades: todas.filter((u) => u.codigo in b.unidades).map((u) => ({
        codigo: u.codigo, nombre: u.nombre, resumen: u.resumen, unidad: u.unidad, tipo: u.tipo, modo: u.modo, categoria: u.categoria, precio: b.unidades[u.codigo],
      })),
      marcaKotiza: cuenta?.plan.marcaKotiza ?? false,
      rnt: b.sector === 'turismo' ? b.presentacion.rnt || null : null,
      recibe: true,
    }
  }, [datos, b, p, cuenta])

  if (!listo) return null

  if (!listoCatalogo) {
    return (
      <>
        <Cabecera titulo="Presentación" />
        <Vacio icono={<Sparkles size={28} />} titulo="Primero arma tu catálogo" texto="Cuando tengas tus servicios y precios, aquí armas la portada que ve tu cliente antes de cotizar.">
          <Link href="/empezar" className={claseBoton('primario', 'h-12')}><LayoutGrid size={18} /> Armar mi catálogo</Link>
        </Vacio>
      </>
    )
  }

  const cambiar = (c: Partial<Presentacion>) => actualizar((x) => ({ presentacion: { ...x.presentacion, ...c } }))
  const destacados = p.destacados

  async function subir(archivo: File | undefined) {
    if (!archivo) return
    setError(null)
    setCargando(true)
    try {
      cambiar({ portada: await prepararPortada(archivo) })
      avisar('Foto lista')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos usar esa foto.')
    } finally {
      setCargando(false)
      if (entrada.current) entrada.current.value = ''
    }
  }

  return (
    <>
      <Cabecera titulo="Presentación" texto="Lo primero que ve tu cliente al abrir tu enlace o tu QR, antes de cotizar." />

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_380px]">
        <div className="grid gap-5">
          {/* Encender */}
          <section className="flex items-center gap-4 rounded-xl3 border border-white bg-white p-5 shadow-tarjeta">
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-extrabold">Mostrar la presentación</h2>
              <p className="mt-0.5 text-[13px] leading-snug text-suave">
                {p.activa ? 'Tu cliente la ve primero y luego cotiza.' : 'Apagada: tu cliente entra directo a elegir servicios.'}
              </p>
            </div>
            <button type="button" role="switch" aria-checked={p.activa} aria-label="Mostrar la presentación"
              onClick={() => { cambiar({ activa: !p.activa }); avisar(p.activa ? 'Presentación apagada' : 'Presentación encendida') }}
              className={cn('relative h-8 w-14 shrink-0 rounded-full transition-colors', p.activa ? 'bg-cian' : 'bg-linea')}>
              <motion.span layout transition={{ type: 'spring', stiffness: 500, damping: 34 }}
                className={cn('absolute top-1 h-6 w-6 rounded-full bg-white shadow-tarjeta', p.activa ? 'right-1' : 'left-1')} />
            </button>
          </section>

          {b.sector === 'turismo' && (
            <section className="rounded-xl3 border border-white bg-white p-5 shadow-tarjeta">
              <Campo etiqueta="Registro Nacional de Turismo (RNT)" icono={<BadgeCheck size={16} />} valor={p.rnt ?? ''} max={20} numerico marcador="Solo el número" alCambiar={(rnt) => cambiar({ rnt: rnt.replace(/\D/g, '') })} />
              <p className="mt-2 text-[13px] leading-snug text-suave">La ley pide mostrarlo donde anuncias tus servicios. Lo ponemos al final de tu cotizador, aunque la presentación esté apagada.</p>
            </section>
          )}

          {/* Foto */}
          <section className="rounded-xl3 border border-white bg-white p-5 shadow-tarjeta">
            <h2 className="flex items-center gap-2 text-base font-extrabold"><ImagePlus size={18} className="text-cian-700" /> Foto de portada</h2>
            <p className="mt-1 text-[13px] text-suave">Tu local, tu equipo o tu trabajo. Se recorta en horizontal.</p>
            <input ref={entrada} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => subir(e.target.files?.[0])} aria-label="Subir foto de portada" />
            <button type="button" onClick={() => entrada.current?.click()} disabled={cargando}
              className="mt-4 block w-full overflow-hidden rounded-2xl border-2 border-dashed border-linea text-left transition-colors hover:border-cian/60">
              {p.portada ? (
                <span className="relative block aspect-[3/2]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.portada} alt="Foto de portada" className="h-full w-full object-cover" />
                  <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-bold shadow-tarjeta">
                    {cargando ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />} Cambiar foto
                  </span>
                </span>
              ) : (
                <span className="flex aspect-[3/1] flex-col items-center justify-center gap-1.5 text-sm font-bold text-tinta/70">
                  {cargando ? <Loader2 size={22} className="animate-spin text-cian-700" /> : <ImagePlus size={22} className="text-cian-700" />}
                  Subir una foto
                  <span className="text-xs font-medium text-suave">JPG, PNG o WebP</span>
                </span>
              )}
            </button>
            <AnimatePresence>
              {error && (
                <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                  role="alert" className="mt-3 overflow-hidden rounded-xl bg-chispa-50 px-3 py-2 text-sm font-semibold text-chispa-600">{error}</motion.p>
              )}
            </AnimatePresence>
            {p.portada && (
              <button type="button" onClick={() => { cambiar({ portada: null }); avisar('Quitamos la foto') }}
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-suave hover:text-chispa-600">
                <Trash2 size={15} /> Quitar foto
              </button>
            )}
          </section>

          {/* Textos */}
          <section className="grid gap-4 rounded-xl3 border border-white bg-white p-5 shadow-tarjeta">
            <Campo etiqueta="Título" valor={p.titulo} max={80} marcador={b.negocio || 'El nombre de tu negocio'} alCambiar={(titulo) => cambiar({ titulo })} />
            <label className="block">
              <span className="flex items-baseline justify-between text-xs font-bold uppercase tracking-[0.12em] text-suave">
                Mensaje de bienvenida <span className="numeros normal-case tracking-normal">{p.texto.length}/500</span>
              </span>
              <textarea value={p.texto} onChange={(e) => cambiar({ texto: e.target.value })} maxLength={500} rows={4}
                placeholder="Cuéntale a tu cliente quiénes son y por qué elegirlos."
                className="mt-1.5 w-full resize-none rounded-2xl border border-linea bg-white px-4 py-3 text-[15px] outline-none focus:border-cian focus:ring-4 focus:ring-cian/15" />
            </label>
            <Campo etiqueta="Texto del botón" valor={p.boton} max={30} marcador="Cotizar ahora" alCambiar={(boton) => cambiar({ boton })} />
          </section>

          {/* Destacados */}
          <section className="rounded-xl3 border border-white bg-white p-5 shadow-tarjeta">
            <h2 className="text-base font-extrabold">Lo que te distingue</h2>
            <p className="mt-1 text-[13px] text-suave">Hasta {MAX_DESTACADOS} frases cortas.</p>
            <div className="mt-4 grid gap-2">
              {destacados.map((d, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input value={d} maxLength={60} aria-label={`Destacado ${i + 1}`}
                    onChange={(e) => cambiar({ destacados: destacados.map((x, j) => (j === i ? e.target.value : x)) })}
                    className="h-11 min-w-0 flex-1 rounded-2xl border border-linea px-4 text-[15px] font-semibold outline-none focus:border-cian focus:ring-4 focus:ring-cian/15" />
                  <button type="button" onClick={() => cambiar({ destacados: destacados.filter((_, j) => j !== i) })} aria-label="Quitar"
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-suave hover:bg-fondo hover:text-chispa-600"><X size={17} /></button>
                </div>
              ))}
            </div>
            {destacados.length < MAX_DESTACADOS && (
              <>
                <button type="button" onClick={() => cambiar({ destacados: [...destacados, ''] })}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-linea py-3 text-sm font-bold text-tinta/70 hover:border-cian hover:text-cian-700">
                  <Plus size={16} /> Agregar
                </button>
                <div className="mt-3 flex flex-wrap gap-2">
                  {IDEAS.filter((idea) => !destacados.includes(idea)).map((idea) => (
                    <button key={idea} type="button" onClick={() => cambiar({ destacados: [...destacados.filter((x) => x.trim()), idea].slice(0, MAX_DESTACADOS) })}
                      className="rounded-full bg-fondo px-3 py-1.5 text-xs font-bold text-tinta/70 hover:text-cian-700">+ {idea}</button>
                  ))}
                </div>
              </>
            )}
          </section>

          {/* Dónde y cuándo */}
          <section className="grid gap-4 rounded-xl3 border border-white bg-white p-5 shadow-tarjeta">
            <Campo etiqueta="Dirección" icono={<MapPin size={16} />} valor={p.direccion} max={120} marcador="Calle 10 # 20-30, Barrio Centro" alCambiar={(direccion) => cambiar({ direccion })} />
            <Campo etiqueta="Horario" icono={<Clock size={16} />} valor={p.horario} max={120} marcador="Lunes a sábado, 7:00 a. m. a 6:00 p. m." alCambiar={(horario) => cambiar({ horario })} />
          </section>
        </div>

        {/* Vista previa */}
        <aside className="lg:sticky lg:top-8">
          <p className="mb-2 flex items-center gap-1.5 px-1 text-xs font-bold uppercase tracking-[0.14em] text-suave"><Eye size={14} /> Así la ve tu cliente</p>
          <div className="relative mx-auto w-full max-w-[380px] rounded-[2.6rem] bg-tinta-900 p-2.5 shadow-elevada">
            <div aria-hidden className="absolute left-1/2 top-2.5 z-20 h-5 w-24 -translate-x-1/2 rounded-b-2xl bg-tinta-900" />
            <div className="h-[min(680px,calc(100dvh-12rem))] min-h-[520px] overflow-y-auto overscroll-contain rounded-[2.1rem] bg-fondo [scrollbar-width:thin]">
              <CotizadorCliente key={JSON.stringify({ ...p, portada: p.portada?.length ?? 0 })} datos={vista} modo="vista" />
            </div>
          </div>
          {!p.activa && <p className="mt-3 text-center text-[13px] font-semibold text-suave">Está apagada: enciéndela para que tus clientes la vean.</p>}
        </aside>
      </div>
    </>
  )
}

function Campo({ etiqueta, valor, alCambiar, max, marcador, icono, numerico }: {
  etiqueta: string; valor: string; alCambiar: (v: string) => void; max: number; marcador?: string; icono?: React.ReactNode; numerico?: boolean
}) {
  return (
    <label className="block">
      <span className="text-xs font-bold uppercase tracking-[0.12em] text-suave">{etiqueta}</span>
      <span className="mt-1.5 flex h-12 items-center gap-2 rounded-2xl border border-linea px-4 focus-within:border-cian focus-within:ring-4 focus-within:ring-cian/15">
        {icono && <span className="shrink-0 text-suave">{icono}</span>}
        <input value={valor} onChange={(e) => alCambiar(e.target.value)} maxLength={max} placeholder={marcador} inputMode={numerico ? 'numeric' : undefined}
          className="min-w-0 flex-1 bg-transparent text-[15px] font-semibold outline-none placeholder:font-medium placeholder:text-suave/70" />
      </span>
    </label>
  )
}
