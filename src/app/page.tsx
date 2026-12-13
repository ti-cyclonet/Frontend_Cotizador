'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useSesion } from '@/lib/sesion'
import { bienvenidaHecha, catalogoListo, useBorrador } from '@/lib/borrador'
import { KSimbolo } from '@/components/marca/Logo'

/**
 * Arranque de la app: sin sesión, a ingresar; con sesión, al panel si ya
 * respondió la bienvenida (el cotizador se termina desde el panel) o a la
 * bienvenida, unas preguntas cortas, si es su primera vez.
 * La presentación de Kotiza vive en la landing (cyclonet.com.co/kotiza).
 */
export default function Arranque() {
  const sesion = useSesion()
  const { borrador, negocios, listo, remotoListo } = useBorrador()
  const router = useRouter()

  useEffect(() => {
    if (!sesion.listo) return
    if (!sesion.conectado) { router.replace('/ingresar'); return }
    if (!listo) return
    if (bienvenidaHecha(borrador) || negocios.some(catalogoListo)) { router.replace('/inicio'); return }
    // En un dispositivo nuevo, esperar a que lleguen los negocios guardados en la cuenta
    if (!remotoListo) return
    router.replace(negocios.some(bienvenidaHecha) ? '/inicio' : '/bienvenida')
  }, [sesion.listo, sesion.conectado, listo, remotoListo, borrador, negocios, router])

  return (
    <div className="grid min-h-dvh place-items-center">
      <div className="h-20 w-20 animate-pulse"><KSimbolo className="h-full w-full" titulo="Kotiza" /></div>
    </div>
  )
}
