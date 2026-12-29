'use client'
import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion'
import { Check, ChevronDown, Info, Pencil, Search, Sparkles, X } from 'lucide-react'
import { api, type Categoria, type UnidadConstructiva } from '@/lib/api'
import { useCarga } from '@/lib/useCarga'
import { cn, dinero, precioUnidad } from '@/lib/formato'
import { Icono } from '@/components/ui/Icono'
import { Hoja } from '@/components/ui/Hoja'
import { FotoServicio } from '@/components/app/FotoServicio'
import type { FotosNegocio } from '@/lib/fotos'
import { Encabezado } from './Encabezado'
import { Esqueleto, ErrorCarga } from './Esqueleto'
import { EditorPrecio } from './EditorPrecio'

export const claveEspecialidades = (e: string[]) => [...e].sort().join(',')

const normal = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export function PasoUnidades({ sector, especialidades, unidades, precargadoPara, alCambiar, ciudad, modo = 'asistente', fotos }: {
  /** Para ponerle foto a cada servicio que ofrece */
  fotos?: FotosNegocio | null
  /** asistente: armar por primera vez · gestion: sumar o quitar servicios · precios: solo los del catálogo, para ajustar su precio */
  modo?: 'asistente' | 'gestion' | 'precios'
  sector: string
  /** Con la ciudad, el precio sugerido es el que Kotiza aprendió de los negocios de esa ciudad */
  ciudad?: string
  especialidades: string[]
  unidades: Record<string, number>
  precargadoPara: string | null
  alCambiar: (unidades: Record<string, number>, precargadoPara?: string) => void
}) {
  const clave = claveEspecialidades(especialidades)
  const { datos, error, reintentar } = useCarga(
    (s) => Promise.all([api.sector(sector, s), api.unidades(sector, especialidades, s, ciudad)]),
    `${sector}|${clave}|${ciudad ?? ''}`,
  )
  const [filtro, setFiltro] = useState<string>('todas')
  const [editando, setEditando] = useState<UnidadConstructiva | null>(null)
  const [verFuente, setVerFuente] = useState(false)
  const [busqueda, setBusqueda] = useState('')

  const lista = datos?.[1] ?? []
  const referencia = datos?.[0].referencia
  const aprendidas = lista.filter((u) => u.comunidad).length

  // La primera vez con estas especialidades, marcamos las sugeridas con su precio sugerido
  useEffect(() => {
    if (!datos || precargadoPara === clave || modo === 'precios') return
    const disponibles = new Set(lista.map((u) => u.codigo))
    const next: Record<string, number> = {}
    for (const [c, v] of Object.entries(unidades)) if (disponibles.has(c)) next[c] = v
    for (const u of lista) if (u.sugerida && next[u.codigo] === undefined) next[u.codigo] = u.precio.sugerido
    alCambiar(next, clave)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datos, clave])

  const categorias = useMemo(() => {
    if (!datos) return [] as (Categoria & { total: number; elegidas: number })[]
    return datos[0].categorias
      .map((c) => ({
        ...c,
        total: lista.filter((u) => u.categoria === c.slug).length,
        elegidas: lista.filter((u) => u.categoria === c.slug && unidades[u.codigo] !== undefined).length,
      }))
      .filter((c) => (modo === 'precios' ? c.elegidas : c.total) > 0)
  }, [datos, lista, unidades, modo])

  const q = normal(busqueda.trim())
  const coincide = (u: UnidadConstructiva) => (modo !== 'precios' || unidades[u.codigo] !== undefined)
    && (!q || normal(u.nombre).includes(q) || normal(u.resumen).includes(q) || (u.cups ?? '').includes(q))
  const grupos = categorias
    .filter((c) => filtro === 'todas' || c.slug === filtro)
    .map((c) => ({ categoria: c, items: lista.filter((u) => u.categoria === c.slug && coincide(u)) }))
    .filter((g) => g.items.length)

  const alternar = (u: UnidadConstructiva) => {
    const next = { ...unidades }
    if (next[u.codigo] !== undefined) delete next[u.codigo]
    else next[u.codigo] = u.precio.sugerido
    alCambiar(next)
  }

  return (
    <>
      {modo === 'asistente' && (
        <Encabezado
          etiqueta="Paso 3 de 3"
          titulo="Tus unidades constructivas"
          texto="Son las piezas con precio con las que armamos cada cotización. Ya marcamos las más comunes con el precio que te sugiere Kotiza: ajústalas a tu medida."
        />
      )}

      {modo !== 'asistente' && (
        <label className="mb-4 flex h-12 items-center gap-3 rounded-2xl border border-white bg-white px-4 shadow-tarjeta focus-within:border-cian focus-within:ring-4 focus-within:ring-cian/15">
          <Search size={18} className="text-suave" />
          <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder={sector === 'salud' ? 'Buscar un servicio o código CUPS' : 'Buscar un servicio'}
            className="w-full bg-transparent text-[15px] font-medium outline-none placeholder:text-suave/70" aria-label="Buscar en el catálogo" />
          {busqueda && <button type="button" onClick={() => setBusqueda('')} aria-label="Borrar búsqueda" className="text-suave"><X size={16} /></button>}
        </label>
      )}

      <button type="button" onClick={() => setVerFuente((v) => !v)}
        className={cn(modo === 'asistente' && '-mt-3', 'mb-5 inline-flex items-center gap-1.5 text-xs font-bold text-cian-700')}>
        <Info size={14} /> ¿De dónde salen los precios?
        <ChevronDown size={14} className={cn('transition-transform', verFuente && 'rotate-180')} />
      </button>
      <AnimatePresence initial={false}>
        {verFuente && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="mb-5 rounded-xl2 bg-white/80 p-4 text-[13px] leading-relaxed text-suave shadow-tarjeta">
              Kotiza aprende de lo que cobran todos los negocios que lo usan: cuando ya hay varios de tu sector
              {ciudad ? <> en <b className="text-tinta">{ciudad}</b> (o en el país)</> : ' en el país'}, te sugiere el precio típico
              {aprendidas > 0 ? <> (ya lo hace en <b className="text-tinta">{aprendidas}</b> de estos servicios)</> : null}. Mientras tanto usa
              rangos de referencia del mercado particular en Colombia para 2026.
              {referencia?.uvb ? <> Como guía oficial, el {referencia.manual ?? 'manual tarifario SOAT'} valora cada servicio en UVB
                (<b className="text-tinta">{dinero(referencia.uvb.valor)}</b> en {referencia.uvb.vigencia}).</>
                : referencia?.manual ? <> {referencia.manual}.</> : null}
              {' '}Tú decides tu precio final.
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {error ? <ErrorCarga mensaje={error} reintentar={reintentar} /> : !datos ? <Esqueleto filas={6} alto="h-[72px]" /> : (
        <LayoutGroup>
          {/* Filtros por categoría */}
          <div className="sin-barra -mx-5 mb-4 flex gap-2 overflow-x-auto px-5 pb-1 sm:-mx-0 sm:px-0">
            {[{ slug: 'todas', nombre: 'Todas', icono: '', elegidas: Object.keys(unidades).length }, ...categorias].map((c) => {
              const on = filtro === c.slug
              return (
                <button key={c.slug} type="button" onClick={() => setFiltro(c.slug)}
                  className={cn('relative shrink-0 rounded-full px-4 py-2 text-sm font-bold transition-colors', on ? 'text-white' : 'text-tinta/70 hover:text-tinta')}>
                  {on && <motion.span layoutId="pildora" className="absolute inset-0 rounded-full bg-tinta shadow-elevada" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                  {!on && <span className="absolute inset-0 rounded-full border border-linea bg-white" />}
                  <span className="relative inline-flex items-center gap-1.5">
                    {c.nombre}
                    {c.elegidas > 0 && <span className={cn('numeros rounded-full px-1.5 text-[11px]', on ? 'bg-white/20' : 'bg-cian-50 text-cian-700')}>{c.elegidas}</span>}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="grid grid-cols-1 gap-6">
            {grupos.length === 0 && (
              <p className="rounded-xl2 bg-white/70 p-6 text-center text-sm text-suave">No encontramos «{busqueda}» {modo === 'precios' ? 'en tu catálogo' : 'en tus especialidades'}.</p>
            )}
            <AnimatePresence mode="popLayout" initial={false}>
              {grupos.map(({ categoria, items }) => (
                <motion.section key={categoria.slug} layout
                  initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 28 }}>
                  <div className="mb-2 flex items-center gap-2 px-1">
                    <Icono nombre={categoria.icono} size={15} className="text-cian-700" />
                    <h2 className="text-sm font-extrabold">{categoria.nombre}</h2>
                    <span className="text-xs text-suave">· {categoria.descripcion}</span>
                  </div>
                  <ul className="overflow-hidden rounded-xl2 border border-white bg-white shadow-tarjeta">
                    {items.map((u, i) => {
                      const valor = unidades[u.codigo]
                      const on = valor !== undefined
                      return (
                        <li key={u.codigo} className={cn(i > 0 && 'border-t border-linea/70')}>
                          <div className="flex items-center gap-3 px-3 py-3 sm:px-4">
                            {modo !== 'precios' && <motion.button
                              type="button" onClick={() => alternar(u)} whileTap={{ scale: 0.85 }}
                              aria-pressed={on} aria-label={on ? `Quitar ${u.nombre}` : `Agregar ${u.nombre}`}
                              className={cn('grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 transition-colors duration-200',
                                on ? 'border-cian bg-cian text-white' : 'border-linea bg-white')}
                            >
                              <AnimatePresence>
                                {on && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={{ type: 'spring', stiffness: 600, damping: 24 }}><Check size={15} strokeWidth={3} /></motion.span>}
                              </AnimatePresence>
                            </motion.button>}

                            <button type="button" onClick={() => (modo === 'precios' ? setEditando(u) : alternar(u))} className="min-w-0 flex-1 text-left">
                              <span className={cn('block text-[15px] font-bold leading-snug transition-colors', !on && 'text-tinta/55')}>
                                {u.nombre}
                                {u.tipo === 'COMPONENTE' && <span className="ml-1.5 rounded-md bg-fondo px-1.5 py-0.5 align-middle text-[10px] font-bold text-suave">componente</span>}
                              </span>
                              <span className="block truncate text-[13px] text-suave">{u.resumen}</span>
                              <span className="mt-0.5 block text-[11px] font-semibold text-suave/80">
                                {u.unidad}{u.cups && <> · CUPS {u.cups}</>}
                              </span>
                              {u.comunidad && (
                                <span className="mt-0.5 flex items-center gap-1 text-[11px] font-bold text-cian-700">
                                  <Sparkles size={11} className="shrink-0" />
                                  <span className="truncate">
                                    Kotiza sugiere {precioUnidad(u.comunidad.sugerido, u.modo)} · {u.comunidad.negocios} negocios {u.comunidad.alcance === 'ciudad' && ciudad ? `en ${ciudad}` : 'en el país'}
                                  </span>
                                </span>
                              )}
                            </button>

                            <motion.button
                              type="button" onClick={() => setEditando(u)} whileTap={{ scale: 0.95 }}
                              className={cn('group flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-2 text-right transition-colors',
                                on ? 'bg-cian-50 hover:bg-cian-100' : 'hover:bg-fondo')}
                              aria-label={`Precio de ${u.nombre}`}
                            >
                              <span className={cn('numeros text-sm font-extrabold', on ? 'text-tinta' : 'text-suave')}>
                                {precioUnidad(on ? valor : u.precio.sugerido, u.modo)}
                              </span>
                              <Pencil size={13} className="text-suave transition-transform group-hover:rotate-[-12deg]" />
                            </motion.button>
                          </div>
                          {fotos && u.tipo === 'SERVICIO' && (on || fotos.fotos[u.codigo]) && <FotoServicio codigo={u.codigo} nombre={u.nombre} f={fotos} />}
                        </li>
                      )
                    })}
                  </ul>
                </motion.section>
              ))}
            </AnimatePresence>
          </div>
        </LayoutGroup>
      )}

      <Hoja abierta={!!editando} alCerrar={() => setEditando(null)} titulo="Ajustar precio">
        {editando && (
          <EditorPrecio
            unidad={editando}
            ciudad={ciudad}
            activa={unidades[editando.codigo] !== undefined}
            valorInicial={unidades[editando.codigo] ?? editando.precio.sugerido}
            alGuardar={(v) => { alCambiar({ ...unidades, [editando.codigo]: v }); setEditando(null) }}
            alQuitar={() => { const n = { ...unidades }; delete n[editando.codigo]; alCambiar(n); setEditando(null) }}
          />
        )}
      </Hoja>
    </>
  )
}
