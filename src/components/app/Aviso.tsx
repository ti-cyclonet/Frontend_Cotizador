'use client'
import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Sparkles } from 'lucide-react'

/** Avisos cortos que suben desde abajo ("Muy pronto", "Guardado"). */
const Ctx = createContext<(texto: string) => void>(() => {})

export function AvisoProvider({ children }: { children: React.ReactNode }) {
  const [texto, setTexto] = useState<string | null>(null)
  const t = useRef<ReturnType<typeof setTimeout>>(undefined)

  const avisar = useCallback((m: string) => {
    setTexto(m)
    clearTimeout(t.current)
    t.current = setTimeout(() => setTexto(null), 2200)
  }, [])

  return (
    <Ctx.Provider value={avisar}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(6.5rem+env(safe-area-inset-bottom,0px))] z-[80] flex justify-center px-4 lg:bottom-8">
        <AnimatePresence>
          {texto && (
            <motion.div
              key={texto}
              role="status"
              initial={{ opacity: 0, y: 16, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 420, damping: 30 }}
              className="flex items-center gap-2 rounded-full bg-tinta px-4 py-2.5 text-sm font-bold text-white shadow-elevada"
            >
              <Sparkles size={15} className="text-cian" /> {texto}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  )
}

export const useAviso = () => useContext(Ctx)
