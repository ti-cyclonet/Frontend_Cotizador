'use client'
import { forwardRef } from 'react'
import { motion, type HTMLMotionProps } from 'framer-motion'
import { cn } from '@/lib/formato'

type Variante = 'primario' | 'suave' | 'fantasma'

const estilos: Record<Variante, string> = {
  primario: 'bg-tinta text-white shadow-elevada hover:bg-tinta-700 disabled:bg-tinta/30 disabled:shadow-none',
  suave: 'bg-white text-tinta border border-linea shadow-tarjeta hover:border-tinta/20',
  fantasma: 'text-tinta hover:bg-tinta/5',
}

const base = 'relative inline-flex h-14 items-center justify-center gap-2 overflow-hidden rounded-2xl px-6 text-[15px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-cian/40'

/** Clases de botón para enlaces (<Link>), con el mismo "apretón" al tocar. */
export const claseBoton = (variante: Variante = 'primario', className?: string) =>
  cn(base, 'transition-[transform,background-color,border-color] duration-150 active:scale-[0.97]', estilos[variante], className)

/** Brillo que pasa por encima del botón principal. */
export const Brillo = () => (
  <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-1/3 animate-brillo bg-gradient-to-r from-transparent via-white/20 to-transparent" />
)

export interface BotonProps extends HTMLMotionProps<'button'> {
  variante?: Variante
  brillo?: boolean
}

export const Boton = forwardRef<HTMLButtonElement, BotonProps>(function Boton(
  { variante = 'primario', brillo = false, className, children, disabled, ...p }, ref,
) {
  return (
    <motion.button
      ref={ref}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      disabled={disabled}
      className={cn(base, 'disabled:cursor-not-allowed', estilos[variante], className)}
      {...p}
    >
      {brillo && !disabled && <Brillo />}
      <span className="relative inline-flex items-center gap-2">{children as React.ReactNode}</span>
    </motion.button>
  )
})
