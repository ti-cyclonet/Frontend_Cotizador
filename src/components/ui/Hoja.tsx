'use client'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'

/**
 * Hoja que sube desde abajo (en escritorio, ventana centrada). Se cierra arrastrando hacia abajo.
 * Va en un portal: los pasos animan con transform/filter y eso rompería el position: fixed.
 */
export function Hoja({ abierta, alCerrar, titulo, children }: {
  abierta: boolean
  alCerrar: () => void
  titulo: string
  children: React.ReactNode
}) {
  const [montada, setMontada] = useState(false)
  useEffect(() => setMontada(true), [])

  useEffect(() => {
    if (!abierta) return
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && alCerrar()
    window.addEventListener('keydown', esc)
    const previo = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', esc); document.body.style.overflow = previo }
  }, [abierta, alCerrar])

  if (!montada) return null
  return createPortal(
    <AnimatePresence>
      {abierta && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={titulo}>
          <motion.div
            className="absolute inset-0 bg-tinta/40 backdrop-blur-[2px]"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={alCerrar}
          />
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 36 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, i) => { if (i.offset.y > 120 || i.velocity.y > 600) alCerrar() }}
            className="seguro-abajo relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-[1.75rem] bg-white px-5 pt-3 shadow-elevada sm:rounded-[1.75rem] sm:pb-6"
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-linea sm:hidden" />
            <button onClick={alCerrar} aria-label="Cerrar" className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full text-suave transition-colors hover:bg-fondo">
              <X size={18} />
            </button>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
