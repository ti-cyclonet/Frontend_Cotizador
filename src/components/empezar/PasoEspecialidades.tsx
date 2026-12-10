'use client'
import { AnimatePresence, motion } from 'framer-motion'
import { Check } from 'lucide-react'
import { api } from '@/lib/api'
import { useCarga } from '@/lib/useCarga'
import { cn } from '@/lib/formato'
import { Icono } from '@/components/ui/Icono'
import { Encabezado, cascada } from './Encabezado'
import { Esqueleto, ErrorCarga } from './Esqueleto'

export function PasoEspecialidades({ sector, elegidas, alCambiar }: {
  sector: string
  elegidas: string[]
  alCambiar: (slugs: string[]) => void
}) {
  const { datos, error, reintentar } = useCarga((s) => api.sector(sector, s), `sector-${sector}`)

  const alternar = (slug: string) =>
    alCambiar(elegidas.includes(slug) ? elegidas.filter((e) => e !== slug) : [...elegidas, slug])

  return (
    <>
      <Encabezado etiqueta="Paso 2 de 3" titulo="¿Qué servicios prestas?" texto="Elige uno o varios. Puedes cambiarlo cuando quieras." />
      {error ? <ErrorCarga mensaje={error} reintentar={reintentar} /> : !datos ? <Esqueleto filas={6} alto="h-[120px]" className="grid-cols-2" /> : (
        <motion.ul variants={cascada.contenedor} initial="initial" animate="animate" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {datos.especialidades.map((e) => {
            const on = elegidas.includes(e.slug)
            return (
              <motion.li key={e.slug} variants={cascada.hijo}>
                <motion.button
                  type="button"
                  onClick={() => alternar(e.slug)}
                  whileTap={{ scale: 0.96 }}
                  aria-pressed={on}
                  className={cn(
                    'relative flex h-full w-full flex-col items-start rounded-xl2 border p-4 text-left transition-all duration-300',
                    on ? 'border-tinta bg-tinta text-white shadow-elevada' : 'border-white bg-white shadow-tarjeta hover:border-cian/40',
                  )}
                >
                  <span className={cn('grid h-10 w-10 place-items-center rounded-xl transition-colors duration-300', on ? 'bg-white/15 text-white' : 'bg-cian-50 text-cian-700')}>
                    <Icono nombre={e.icono} size={20} />
                  </span>
                  <span className="mt-3 text-[15px] font-extrabold leading-tight">{e.nombre}</span>
                  <span className={cn('mt-1 text-xs leading-snug', on ? 'text-white/70' : 'text-suave')}>{e.descripcion}</span>
                  <AnimatePresence>
                    {on && (
                      <motion.span
                        initial={{ scale: 0, rotate: -45 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }}
                        transition={{ type: 'spring', stiffness: 500, damping: 22 }}
                        className="absolute right-3 top-3 grid h-6 w-6 place-items-center rounded-full bg-cian text-white"
                      >
                        <Check size={14} strokeWidth={3} />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>
              </motion.li>
            )
          })}
        </motion.ul>
      )}
    </>
  )
}
