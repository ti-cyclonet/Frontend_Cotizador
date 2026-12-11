'use client'
import { motion } from 'framer-motion'
import { ArrowRight, Check } from 'lucide-react'
import { api } from '@/lib/api'
import { useCarga } from '@/lib/useCarga'
import { cn } from '@/lib/formato'
import { Icono } from '@/components/ui/Icono'
import { Encabezado, cascada } from './Encabezado'
import { Esqueleto, ErrorCarga } from './Esqueleto'

export function PasoSector({ elegido, alElegir }: { elegido: string | null; alElegir: (slug: string) => void }) {
  const { datos, error, reintentar } = useCarga(api.sectores, 'sectores')

  return (
    <>
      <Encabezado etiqueta="Paso 1 de 3" titulo="¿A qué se dedica tu negocio?" texto="Así te mostramos los servicios y precios de tu sector." />
      {error ? <ErrorCarga mensaje={error} reintentar={reintentar} /> : !datos ? <Esqueleto filas={4} alto="h-[88px]" /> : (
        <motion.ul variants={cascada.contenedor} initial="initial" animate="animate" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {datos.map((s) => {
            const on = elegido === s.slug
            return (
              <motion.li key={s.slug} variants={cascada.hijo}>
                <motion.button
                  type="button"
                  disabled={!s.activo}
                  onClick={() => alElegir(s.slug)}
                  whileHover={s.activo ? { y: -3 } : undefined}
                  whileTap={s.activo ? { scale: 0.98 } : undefined}
                  className={cn(
                    'group relative flex w-full items-center gap-4 rounded-xl2 border bg-white p-4 text-left shadow-tarjeta transition-colors',
                    on ? 'border-cian ring-4 ring-cian/15' : 'border-white hover:border-cian/40',
                    !s.activo && 'cursor-default bg-white/50 shadow-none',
                  )}
                >
                  <span className={cn('grid h-12 w-12 shrink-0 place-items-center rounded-2xl transition-colors',
                    s.activo ? 'bg-gradient-to-br from-cian to-cian-600 text-white shadow-cian' : 'bg-fondo text-suave')}>
                    <Icono nombre={s.icono} size={22} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn('block text-base font-extrabold', !s.activo && 'text-tinta/50')}>{s.nombre}</span>
                    <span className="block truncate text-sm text-suave">{s.descripcion}</span>
                  </span>
                  {s.activo ? (
                    on
                      ? <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="grid h-7 w-7 place-items-center rounded-full bg-cian text-white"><Check size={16} strokeWidth={3} /></motion.span>
                      : <ArrowRight size={18} className="text-suave transition-transform group-hover:translate-x-1" />
                  ) : (
                    <span className="rounded-full bg-fondo px-2.5 py-1 text-[11px] font-bold text-suave">Pronto</span>
                  )}
                </motion.button>
              </motion.li>
            )
          })}
        </motion.ul>
      )}
    </>
  )
}
