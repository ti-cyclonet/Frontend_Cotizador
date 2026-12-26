'use client'
import { useParams } from 'next/navigation'
import { CircleOff, PauseCircle } from 'lucide-react'
import { ErrorApi, publicoApi } from '@/lib/api'
import { useCarga } from '@/lib/useCarga'
import { CotizadorCliente } from '@/components/cotizador/CotizadorCliente'
import { KSimbolo } from '@/components/marca/Logo'

/** Página pública de cada negocio: la abre el QR. No pide cuenta. */
export default function PaginaCotizador() {
  const { slug } = useParams<{ slug: string }>()
  const { datos, error, reintentar } = useCarga((s) => publicoApi.cotizador(slug, s), `publico-${slug}`)

  if (error) {
    const pausado = /pausa/i.test(error)
    const noExiste = /no existe/i.test(error)
    return (
      <main className="grid min-h-dvh place-items-center px-6 text-center">
        <div className="max-w-sm">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-white text-suave shadow-tarjeta">
            {pausado ? <PauseCircle size={30} /> : <CircleOff size={30} />}
          </span>
          <h1 className="mt-5 text-xl font-extrabold">{pausado ? 'Cotizador en pausa' : noExiste ? 'Este cotizador no existe' : 'No pudimos abrirlo'}</h1>
          <p className="mt-2 text-sm text-suave">{error}</p>
          {!pausado && !noExiste && (
            <button type="button" onClick={reintentar} className="mt-5 h-11 rounded-2xl bg-tinta px-5 text-sm font-bold text-white">Intentar de nuevo</button>
          )}
        </div>
      </main>
    )
  }

  if (!datos) {
    return (
      <div className="grid min-h-dvh place-items-center">
        <div className="h-14 w-14 animate-pulse"><KSimbolo className="h-full w-full" titulo="Cargando" /></div>
      </div>
    )
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col bg-fondo sm:my-6 sm:min-h-[calc(100dvh-3rem)] sm:rounded-[2rem] sm:shadow-elevada">
      <CotizadorCliente datos={datos} horarios={(s) => publicoApi.horarios(slug, s)} alEnviar={(c) => publicoApi.enviar(slug, c).catch((e) => {
        throw e instanceof ErrorApi && e.status === 429 ? new Error('Enviaste varias cotizaciones seguidas. Espera unos minutos.') : e
      })} />
    </main>
  )
}
