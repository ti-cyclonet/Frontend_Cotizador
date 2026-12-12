'use client'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, MapPin } from 'lucide-react'
import { buscarCiudades, ciudadExacta, sinTildes } from '@/lib/ciudades'
import { cn } from '@/lib/formato'

/**
 * Sugerencias de ciudad como fichas que cambian mientras se escribe
 * (en vez de la lista nativa del navegador). Se puede usar cualquier ciudad:
 * si no está en la lista, aparece "Usar «lo escrito»".
 */
export function SugerenciasCiudad({ texto, elegida, alElegir, className }: {
  texto: string
  /** La ciudad guardada, para marcarla */
  elegida?: string
  alElegir: (ciudad: string) => void
  className?: string
}) {
  const lista = buscarCiudades(texto)
  const escrito = texto.trim()
  // "Usar lo escrito" solo cuando ninguna ciudad de la lista empieza así (ciudad fuera de la lista)
  const propia = escrito.length >= 3 && !ciudadExacta(escrito) && !buscarCiudades(escrito, 40).some((c) => sinTildes(c).startsWith(sinTildes(escrito))) ? escrito : null

  return (
    <motion.ul layout className={cn('flex flex-wrap gap-2', className)} aria-label="Ciudades sugeridas">
      <AnimatePresence mode="popLayout" initial={false}>
        {lista.map((c) => {
          const activa = elegida && ciudadExacta(elegida) === c
          return (
            <motion.li key={c} layout initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.85 }}
              transition={{ type: 'spring', stiffness: 420, damping: 30 }}>
              <button type="button" onClick={() => alElegir(c)}
                className={cn('inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-bold transition-colors',
                  activa ? 'border-tinta bg-tinta text-white' : 'border-linea bg-white text-tinta/80 hover:border-cian hover:text-tinta')}>
                {activa ? <Check size={14} strokeWidth={3} /> : <MapPin size={14} className="text-chispa" />} {c}
              </button>
            </motion.li>
          )
        })}
        {propia && (
          <motion.li key="propia" layout initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.85 }}>
            <button type="button" onClick={() => alElegir(propia)}
              className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-cian bg-cian-50 px-3.5 py-1.5 text-sm font-bold text-cian-700">
              Usar «{propia}»
            </button>
          </motion.li>
        )}
      </AnimatePresence>
    </motion.ul>
  )
}
