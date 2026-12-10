'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { catalogoListo, useBorrador } from '@/lib/borrador'
import { KSimbolo } from '@/components/marca/Logo'

/** Arranque de la app: si ya hay catálogo va al panel; si no, a la bienvenida. */
export default function Arranque() {
  const { borrador, listo } = useBorrador()
  const router = useRouter()

  useEffect(() => {
    if (!listo) return
    router.replace(catalogoListo(borrador) ? '/inicio' : '/bienvenida')
  }, [listo, borrador, router])

  return (
    <div className="grid min-h-dvh place-items-center">
      <div className="h-20 w-20 animate-pulse"><KSimbolo className="h-full w-full" titulo="Kotiza" /></div>
    </div>
  )
}
