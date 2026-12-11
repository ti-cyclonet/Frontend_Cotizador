'use client'
import { MotionConfig } from 'framer-motion'
import { BorradorProvider } from '@/lib/borrador'
import { CuentaProvider } from '@/lib/cuenta'
import { AvisoProvider } from '@/components/app/Aviso'
import { SesionProvider } from '@/lib/sesion'

/** Respeta "reducir movimiento" del sistema y comparte sesión, plan y negocios en toda la app. */
export function Proveedores({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <SesionProvider>
        <CuentaProvider>
          <BorradorProvider>
            <AvisoProvider>{children}</AvisoProvider>
          </BorradorProvider>
        </CuentaProvider>
      </SesionProvider>
    </MotionConfig>
  )
}
