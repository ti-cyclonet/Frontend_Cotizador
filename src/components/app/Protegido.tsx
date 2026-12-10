'use client'
import { useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useSesion } from '@/lib/sesion'
import { KSimbolo } from '@/components/marca/Logo'

/** La app pide la cuenta CycloNet; sin sesión lleva a /ingresar y vuelve aquí. */
export function Protegido({ children }: { children: React.ReactNode }) {
  const { listo, conectado } = useSesion()
  const router = useRouter()
  const ruta = usePathname()

  useEffect(() => {
    if (listo && !conectado) router.replace(`/ingresar?siguiente=${encodeURIComponent(ruta)}`)
  }, [listo, conectado, router, ruta])

  if (!listo || !conectado) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <div className="h-16 w-16 animate-pulse"><KSimbolo className="h-full w-full" titulo="Kotiza" /></div>
      </div>
    )
  }
  return <>{children}</>
}
