'use client'
import { motion } from 'framer-motion'

/** Título de cada sección de la app. */
export function Cabecera({ titulo, texto, accion }: { titulo: string; texto?: string; accion?: React.ReactNode }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        <motion.h1 initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
          className="text-[1.75rem] font-extrabold leading-tight tracking-[-0.025em] lg:text-[2.1rem]">
          {titulo}
        </motion.h1>
        {texto && <p className="mt-1 text-[15px] text-suave">{texto}</p>}
      </div>
      {accion}
    </div>
  )
}

/** Estado vacío con ícono que flota. */
export function Vacio({ icono, titulo, texto, children }: { icono: React.ReactNode; titulo: string; texto: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-xl3 border border-white bg-white/80 px-6 py-10 text-center shadow-tarjeta">
      <motion.span
        animate={{ y: [0, -6, 0] }} transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        className="mx-auto grid h-16 w-16 place-items-center rounded-[1.4rem] bg-gradient-to-br from-cian-50 to-white text-cian-700 shadow-tarjeta"
      >
        {icono}
      </motion.span>
      <p className="mt-4 text-lg font-extrabold">{titulo}</p>
      <p className="mx-auto mt-1 max-w-xs text-sm leading-relaxed text-suave">{texto}</p>
      {children && <div className="mt-5">{children}</div>}
    </div>
  )
}
