'use client'
import { motion } from 'framer-motion'
import { cn } from '@/lib/formato'

export function Interruptor({ etiqueta, activo, bloqueado, alCambiar }: { etiqueta: string; activo: boolean; bloqueado?: boolean; alCambiar: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={activo} aria-label={etiqueta} disabled={bloqueado} onClick={alCambiar}
      className={cn('relative h-8 w-14 shrink-0 rounded-full transition-colors disabled:opacity-40', activo ? 'bg-cian' : 'bg-linea')}>
      <motion.span layout transition={{ type: 'spring', stiffness: 500, damping: 34 }} className={cn('absolute top-1 h-6 w-6 rounded-full bg-white shadow-tarjeta', activo ? 'right-1' : 'left-1')} />
    </button>
  )
}
