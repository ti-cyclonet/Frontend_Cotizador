'use client'
import { MotionConfig } from 'framer-motion'
import { BorradorProvider } from '@/lib/borrador'
import { AvisoProvider } from '@/components/app/Aviso'

/** Respeta "reducir movimiento" del sistema y comparte el borrador del negocio en toda la app. */
export function Proveedores({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <BorradorProvider>
        <AvisoProvider>{children}</AvisoProvider>
      </BorradorProvider>
    </MotionConfig>
  )
}
