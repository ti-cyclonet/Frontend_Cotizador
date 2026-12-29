'use client'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Camera, LayoutGrid, Plus } from 'lucide-react'
import { api } from '@/lib/api'
import { useBorrador } from '@/lib/borrador'
import { useFotos } from '@/lib/fotos'
import { useCarga } from '@/lib/useCarga'
import { cn } from '@/lib/formato'
import { claseBoton } from '@/components/ui/Boton'
import { Icono } from '@/components/ui/Icono'
import { Cabecera, Vacio } from '@/components/app/Cabecera'
import { PasoUnidades } from '@/components/empezar/PasoUnidades'

export default function Catalogo() {
  const { borrador: b, listo, actualizar } = useBorrador()
  const fotos = useFotos(b)
  const { datos: sector } = useCarga(b.sector ? (s) => api.sector(b.sector!, s) : null, `sector-${b.sector}`)
  if (!listo) return null

  if (!b.sector || !b.especialidades.length) {
    return (
      <>
        <Cabecera titulo="Tu catálogo" />
        <Vacio icono={<LayoutGrid size={28} />} titulo="Aún no tienes catálogo" texto="Elige tu sector y tus servicios; te sugerimos los precios del mercado.">
          <Link href="/empezar" className={claseBoton('primario', 'h-12')}>Armar mi catálogo</Link>
        </Vacio>
      </>
    )
  }

  const alternar = (slug: string) => {
    const next = b.especialidades.includes(slug) ? b.especialidades.filter((e) => e !== slug) : [...b.especialidades, slug]
    if (next.length) actualizar({ especialidades: next })
  }

  return (
    <>
      <Cabecera titulo="Tu catálogo" texto="Elige qué servicios ofreces: toca para sumar o quitar. Los precios los ajustas en Precios." />

      {/* Especialidades: tocar para sumar o quitar */}
      <div className="sin-barra -mx-5 mb-5 flex gap-2 overflow-x-auto px-5 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
        {(sector?.especialidades ?? []).map((e) => {
          const on = b.especialidades.includes(e.slug)
          return (
            <motion.button key={e.slug} type="button" whileTap={{ scale: 0.95 }} onClick={() => alternar(e.slug)} aria-pressed={on}
              className={cn('flex shrink-0 items-center gap-2 rounded-2xl border px-3 py-2 text-sm font-bold transition-colors',
                on ? 'border-cian bg-cian-50 text-tinta' : 'border-dashed border-linea bg-white/60 text-tinta/50 hover:text-tinta')}>
              {on ? <Icono nombre={e.icono} size={16} className="text-cian-700" /> : <Plus size={15} />}
              {e.nombre}
            </motion.button>
          )
        })}
      </div>

      {fotos && (
        <div className="mb-4 flex items-start gap-3 rounded-xl2 border border-white bg-white p-4 shadow-tarjeta">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cian-50 text-cian-700"><Camera size={19} /></span>
          <p className="min-w-0 flex-1 text-[13px] leading-snug text-suave">
            <b className="block text-sm text-tinta">Muestra tus servicios con fotos <span className="numeros font-semibold text-suave">· {Object.keys(fotos.fotos).length} de {fotos.tope}</span></b>
            Usa fotos reales de lo que ofreces. Si sale alguien, pídele permiso antes de publicarla.
          </p>
        </div>
      )}

      <PasoUnidades
        modo="gestion"
        fotos={fotos}
        sector={b.sector}
        ciudad={b.ciudad || undefined}
        especialidades={b.especialidades}
        unidades={b.unidades}
        precargadoPara={b.precargadoPara}
        alCambiar={(unidades, precargadoPara) => actualizar(precargadoPara ? { unidades, precargadoPara } : { unidades })}
      />
    </>
  )
}
