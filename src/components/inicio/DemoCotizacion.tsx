'use client'
import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, MessageCircle, Stethoscope } from 'lucide-react'
import { Contador } from '@/components/ui/Contador'
import { dineroCorto, cn } from '@/lib/formato'

const OPCIONES = ['Consulta general', 'Exámenes de sangre', 'Ecografía']
const RANGOS: [number, number][] = [[0, 0], [80000, 95000], [140000, 175000], [290000, 340000]]

/** Lo que ve el paciente, en bucle: elige, ve su precio y conversa con el consultorio. */
export function DemoCotizacion() {
  const [fase, setFase] = useState(0)

  useEffect(() => {
    const t = setInterval(() => setFase((f) => (f + 1) % 6), 1700)
    return () => clearInterval(t)
  }, [])

  const elegidas = Math.min(fase, 3)
  const [min, max] = RANGOS[elegidas]
  const chat = fase >= 4

  return (
    <motion.div
      initial={{ opacity: 0, y: 30, rotate: -2 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 120, damping: 18, delay: 0.3 }}
      className="relative mx-auto w-full max-w-[340px]"
    >
      <div className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-gradient-to-br from-cian/30 via-white/0 to-chispa/20 blur-2xl" />
      <div className="rounded-[2rem] border border-white/70 bg-white/85 p-5 shadow-elevada backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-cian-50 text-cian-700"><Stethoscope size={20} /></span>
          <div className="leading-tight">
            <p className="text-sm font-bold">Consultorio Dra. Ruiz</p>
            <p className="text-xs text-suave">Cotiza en 1 minuto</p>
          </div>
        </div>

        <p className="mt-5 text-[13px] font-semibold text-suave">¿Qué necesitas?</p>
        <div className="mt-2 grid gap-2">
          {OPCIONES.map((o, i) => {
            const on = i < elegidas
            return (
              <motion.div
                key={o}
                animate={{ scale: on ? [1, 1.03, 1] : 1 }}
                transition={{ duration: 0.35 }}
                className={cn(
                  'flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition-colors duration-300',
                  on ? 'border-cian bg-cian-50 text-tinta' : 'border-linea bg-white text-tinta/70',
                )}
              >
                {o}
                <span className={cn('grid h-5 w-5 place-items-center rounded-full transition-all duration-300', on ? 'bg-cian text-white' : 'border border-linea')}>
                  {on && <Check size={13} strokeWidth={3} />}
                </span>
              </motion.div>
            )
          })}
        </div>

        <div className="mt-4 rounded-2xl bg-tinta p-4 text-white">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/60">Tu precio aproximado</p>
          <p className="numeros mt-1 text-2xl font-extrabold">
            {elegidas === 0 ? <span className="text-white/40">Elige un servicio</span> : (
              <><Contador valor={min} formato={dineroCorto} /> <span className="text-white/40">–</span> <Contador valor={max} formato={dineroCorto} /></>
            )}
          </p>
        </div>

        <div className="relative mt-3 h-12">
          <AnimatePresence>
            {chat && (
              <motion.div
                initial={{ opacity: 0, y: 12, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ type: 'spring', stiffness: 380, damping: 24 }}
                className="absolute inset-x-0 flex items-start gap-2"
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-chispa text-white"><MessageCircle size={15} /></span>
                <p className="rounded-2xl rounded-tl-md bg-fondo px-3 py-2 text-[13px] font-medium">Si vienes el martes te lo dejo en $300 mil</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  )
}
