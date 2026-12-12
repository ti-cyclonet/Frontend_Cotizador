'use client'
import { motion } from 'framer-motion'
import { useBorrador } from '@/lib/borrador'
import { textoSobre } from '@/lib/colores'
import { cn } from '@/lib/formato'
import type { useCompartir } from '@/lib/compartir'

/** La tarjeta con el QR del cotizador, en los colores del negocio. */
export function TarjetaQr({ c, className }: { c: ReturnType<typeof useCompartir>; className?: string }) {
  const { borrador: b } = useBorrador()
  return (
    <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
      className={cn('overflow-hidden rounded-xl3 bg-white shadow-elevada', className)}>
      <div className="px-5 pb-4 pt-5 text-center" style={{ background: b.marca.principal, color: textoSobre(b.marca.principal) }}>
        <p className="truncate text-lg font-extrabold">{b.negocio || 'Tu negocio'}</p>
        <p className="text-sm opacity-75">Escanea y cotiza en un minuto</p>
      </div>
      <div className="grid place-items-center p-6">
        {c.qr ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={c.qr} alt={`Código QR de ${b.negocio || 'tu cotizador'}`} className="aspect-square w-full max-w-[240px]" />
        ) : (
          <div className="grid aspect-square w-full max-w-[240px] place-items-center rounded-2xl bg-fondo p-4 text-center text-sm text-suave">
            {c.error ? c.error.texto : 'Creando tu enlace…'}
          </div>
        )}
        {c.enlace && <p className="mt-3 max-w-full break-all text-center text-xs font-semibold text-suave">{c.enlace.replace(/^https?:\/\//, '')}</p>}
      </div>
      {c.error && !c.error.code && (
        <button type="button" onClick={() => c.publicar()} className="w-full border-t border-linea py-3 text-sm font-bold text-cian-700">Reintentar</button>
      )}
    </motion.div>
  )
}
