'use client'
import { motion } from 'framer-motion'

/** Título de cada paso: entra por partes. */
export function Encabezado({ etiqueta, titulo, texto }: { etiqueta: string; titulo: string; texto?: string }) {
  const parte = (i: number) => ({
    initial: { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.5, delay: 0.05 + i * 0.06, ease: [0.22, 1, 0.36, 1] },
  })
  return (
    <div className="mb-6">
      <motion.p {...parte(0)} className="text-xs font-bold uppercase tracking-[0.16em] text-cian-700">{etiqueta}</motion.p>
      <motion.h1 {...parte(1)} className="mt-2 text-[1.9rem] font-extrabold leading-[1.1] tracking-[-0.025em] sm:text-4xl">{titulo}</motion.h1>
      {texto && <motion.p {...parte(2)} className="mt-2 max-w-lg text-[15px] leading-relaxed text-suave">{texto}</motion.p>}
    </div>
  )
}

/** Lista que aparece en cascada. */
export const cascada = {
  contenedor: { animate: { transition: { staggerChildren: 0.045, delayChildren: 0.12 } } },
  hijo: {
    initial: { opacity: 0, y: 16, scale: 0.98 },
    animate: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 300, damping: 26 } },
  },
}
