'use client'
import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Sparkles } from 'lucide-react'
import type { UnidadConstructiva } from '@/lib/api'
import { cn, dinero, precioUnidad, redondearPrecio } from '@/lib/formato'
import { Boton } from '@/components/ui/Boton'
import { Contador } from '@/components/ui/Contador'

/** Ajuste del precio de una unidad: deslizador con la franja del mercado + atajos. */
export function EditorPrecio({ unidad, valorInicial, alGuardar, alQuitar, activa, ciudad }: {
  unidad: UnidadConstructiva
  ciudad?: string
  valorInicial: number
  activa: boolean
  alGuardar: (valor: number) => void
  alQuitar: () => void
}) {
  const { min, max, sugerido } = unidad.precio
  const pct = unidad.modo === 'PORCENTAJE'
  const lo = pct ? min - 15 : Math.max(0, redondearPrecio(min * 0.5, 'FIJO'))
  const hi = pct ? max + 15 : redondearPrecio(max * 1.5, 'FIJO')
  const paso = pct ? 1 : hi > 400_000 ? 5_000 : 1_000

  const [valor, setValor] = useState(valorInicial)
  const [texto, setTexto] = useState(String(valorInicial))
  useEffect(() => { setValor(valorInicial); setTexto(String(valorInicial)) }, [valorInicial, unidad.codigo])

  const fijar = (v: number) => { const c = Math.round(v); setValor(c); setTexto(String(c)) }
  const posicion = (v: number) => `${((Math.min(Math.max(v, lo), hi) - lo) / (hi - lo)) * 100}%`

  const c = unidad.comunidad
  const zona = valor < min ? 'Por debajo del mercado' : valor > max ? 'Por encima del mercado' : 'Dentro del rango del mercado'

  return (
    <div className="pb-2">
      <p className="pr-10 text-xs font-bold uppercase tracking-[0.14em] text-cian-700">{unidad.unidad}</p>
      <h2 className="mt-1 pr-10 text-xl font-extrabold tracking-tight">{unidad.nombre}</h2>
      <p className="mt-1 text-sm text-suave">{unidad.resumen}</p>

      {c && (
        <div className="mt-4 flex gap-3 rounded-xl bg-cian-50 p-3.5 text-[13px] leading-snug text-tinta/80">
          <Sparkles size={18} className="mt-0.5 shrink-0 text-cian-700" />
          <p>
            <b className="text-tinta">Kotiza sugiere {precioUnidad(c.sugerido, unidad.modo)}.</b> Lo aprendió de {c.negocios} negocios
            {c.alcance === 'ciudad' && ciudad ? ` en ${ciudad}` : ' en el país'}: la mitad cobra entre {precioUnidad(c.desde, unidad.modo)} y {precioUnidad(c.hasta, unidad.modo)}.
            {unidad.referencia != null && unidad.referencia !== c.sugerido && <> Referencia de mercado: {precioUnidad(unidad.referencia, unidad.modo)}.</>}
          </p>
        </div>
      )}

      <div className="mt-6 text-center">
        <Contador valor={valor} formato={(n) => precioUnidad(Math.round(n), unidad.modo)} duracion={0.35} className="numeros text-[2.6rem] font-extrabold tracking-tight" />
        <motion.p key={zona} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
          className={cn('mt-1 text-xs font-bold', zona.startsWith('Dentro') ? 'text-cian-700' : 'text-chispa-600')}>
          {zona}
        </motion.p>
      </div>

      <div className="relative mt-6 px-1">
        <div className="relative h-2 rounded-full bg-fondo">
          <div className="absolute inset-y-0 rounded-full bg-cian/30" style={{ left: posicion(min), right: `calc(100% - ${posicion(max)})` }} />
          <div className="absolute inset-y-0 left-0 rounded-full bg-tinta/80" style={{ width: posicion(valor) }} />
          <div className="absolute -top-1 h-4 w-0.5 rounded bg-cian-700" style={{ left: posicion(sugerido) }} />
        </div>
        <input
          type="range" min={lo} max={hi} step={paso} value={valor}
          onChange={(e) => fijar(Number(e.target.value))}
          aria-label={`Precio de ${unidad.nombre}`}
          className="deslizador absolute inset-x-1 top-0"
        />
        <div className="mt-3 flex justify-between text-[11px] font-semibold text-suave">
          <span>{precioUnidad(lo, unidad.modo)}</span>
          <span className="text-cian-700">Mercado: {precioUnidad(min, unidad.modo)} – {precioUnidad(max, unidad.modo)}</span>
          <span>{precioUnidad(hi, unidad.modo)}</span>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-2">
        {([['Económico', min], [c ? 'Kotiza' : 'Sugerido', sugerido], ['Premium', max]] as const).map(([n, v]) => (
          <button key={n} type="button" onClick={() => fijar(v)}
            className={cn('rounded-xl border px-2 py-2.5 text-center transition-colors', valor === v ? 'border-tinta bg-tinta text-white' : 'border-linea hover:border-tinta/30')}>
            <span className="block text-[11px] font-bold opacity-70">{n}</span>
            <span className="numeros block text-sm font-extrabold">{precioUnidad(v, unidad.modo)}</span>
          </button>
        ))}
      </div>

      <label className="mt-4 flex items-center gap-3 rounded-xl border border-linea px-4 py-3 focus-within:border-cian focus-within:ring-4 focus-within:ring-cian/15">
        <span className="text-sm font-bold text-suave">{pct ? '%' : '$'}</span>
        <input
          inputMode="numeric"
          value={texto}
          onChange={(e) => {
            const limpio = e.target.value.replace(pct ? /[^\d-]/g : /\D/g, '')
            setTexto(limpio)
            const n = Number(limpio)
            if (limpio !== '' && limpio !== '-' && Number.isFinite(n)) setValor(n)
          }}
          aria-label="Escribe el precio"
          className="numeros w-full bg-transparent text-base font-bold outline-none"
        />
        {!pct && <span className="whitespace-nowrap text-xs text-suave">{dinero(valor)}</span>}
      </label>

      <div className="mt-5 flex gap-3">
        {activa && <Boton variante="suave" className="flex-1" onClick={alQuitar}>No lo ofrezco</Boton>}
        <Boton className="flex-[2]" onClick={() => alGuardar(valor)}>{activa ? 'Guardar precio' : 'Agregar a mi catálogo'}</Boton>
      </div>
    </div>
  )
}
