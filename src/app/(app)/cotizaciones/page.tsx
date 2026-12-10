'use client'
import { useState } from 'react'
import { motion } from 'framer-motion'
import { FileText, MessagesSquare, QrCode, Trophy } from 'lucide-react'
import { cn } from '@/lib/formato'
import { claseBoton } from '@/components/ui/Boton'
import { Cabecera, Vacio } from '@/components/app/Cabecera'
import { useAviso } from '@/components/app/Aviso'

const PESTAÑAS = [
  { clave: 'nuevas', etiqueta: 'Nuevas', icono: FileText, vacio: 'Cuando un cliente termine su cotización, aparece aquí con todo lo que respondió.' },
  { clave: 'chat', etiqueta: 'En chat', icono: MessagesSquare, vacio: 'Aquí quedan las cotizaciones que estás negociando con tu cliente.' },
  { clave: 'cerradas', etiqueta: 'Cerradas', icono: Trophy, vacio: 'Las cotizaciones aceptadas, con su precio final, quedan guardadas aquí.' },
]

export default function Cotizaciones() {
  const [pestaña, setPestaña] = useState('nuevas')
  const avisar = useAviso()
  const actual = PESTAÑAS.find((p) => p.clave === pestaña)!

  return (
    <>
      <Cabecera titulo="Cotizaciones" texto="Lo que tus clientes cotizan y lo que cierras con ellos." />

      <div role="tablist" className="mb-5 grid grid-cols-3 rounded-2xl border border-white bg-white/70 p-1 shadow-tarjeta">
        {PESTAÑAS.map((p) => {
          const on = p.clave === pestaña
          return (
            <button key={p.clave} role="tab" aria-selected={on} type="button" onClick={() => setPestaña(p.clave)}
              className={cn('relative flex h-11 items-center justify-center gap-1.5 rounded-xl text-sm font-bold transition-colors', on ? 'text-white' : 'text-tinta/60 hover:text-tinta')}>
              {on && <motion.span layoutId="pestaña-cotizaciones" className="absolute inset-0 rounded-xl bg-tinta shadow-elevada" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
              <span className="relative inline-flex items-center gap-1.5"><p.icono size={15} /> {p.etiqueta}</span>
            </button>
          )
        })}
      </div>

      <motion.div key={pestaña} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 26 }}>
        <Vacio icono={<actual.icono size={28} />} titulo="Nada por aquí todavía" texto={actual.vacio}>
          {pestaña === 'nuevas' && (
            <button type="button" onClick={() => avisar('Tu QR llega muy pronto')} className={claseBoton('primario', 'h-12')}>
              <QrCode size={18} /> Compartir mi QR
            </button>
          )}
        </Vacio>
      </motion.div>
    </>
  )
}
