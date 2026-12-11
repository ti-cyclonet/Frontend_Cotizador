'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useSesion } from '@/lib/sesion'
import { catalogoListo, useBorrador } from '@/lib/borrador'
import { KSimbolo } from '@/components/marca/Logo'

/**
 * Arranque de la app: sin sesión, a ingresar; con sesión, al panel si el
 * negocio ya armó su catálogo o a la bienvenida (dentro de la app) si no.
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
    if (catalogoListo(borrador) || negocios.some(catalogoListo)) { router.replace('/inicio'); return }
    // En un dispositivo nuevo, esperar a que lleguen los negocios guardados en la cuenta
    if (!remotoListo) return
    if (negocios.some(catalogoListo)) router.replace('/inicio')
    else router.replace(borrador.paso > 0 || borrador.sector ? '/empezar' : '/bienvenida')
  }, [sesion.listo, sesion.conectado, listo, remotoListo, borrador, negocios, router])

  return (
    <div className="grid min-h-dvh place-items-center">
      <div className="h-20 w-20 animate-pulse"><KSimbolo className="h-full w-full" titulo="Kotiza" /></div>
    </div>
  )
}
