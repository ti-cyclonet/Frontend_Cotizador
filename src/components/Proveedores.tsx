'use client'
import { MotionConfig } from 'framer-motion'
import { BorradorProvider } from '@/lib/borrador'
import { AvisoProvider } from '@/components/app/Aviso'
import { SesionProvider } from '@/lib/sesion'

/** Respeta "reducir movimiento" del sistema y comparte el borrador del negocio en toda la app. */
export function Proveedores({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <SesionProvider>
        <BorradorProvider>
          <AvisoProvider>{children}</AvisoProvider>
        </BorradorProvider>
      </SesionProvider>
    </MotionConfig>
  )
}
