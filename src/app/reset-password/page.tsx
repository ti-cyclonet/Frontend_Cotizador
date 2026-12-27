'use client'
import { Suspense, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { AlertCircle, ShieldCheck } from 'lucide-react'
import { ErrorSesion, useSesion } from '@/lib/sesion'
import { BotonEnviar, Clave, useEnvio } from '@/components/app/CamposCuenta'
import { Logo } from '@/components/marca/Logo'

/**
 * Enlace del correo "Restablece tu contraseña". Authoriza lo arma igual para
 * todas las apps: /reset-password?token=…
 */
export default function PaginaClave() {
  return <Suspense><Pantalla /></Suspense>
}

const botonEnlace = 'mt-6 flex h-[3.25rem] w-full items-center justify-center rounded-2xl bg-tinta text-[15px] font-bold text-white'

function Pantalla() {
  const { cambiarClave, salir } = useSesion()
  const router = useRouter()
  const token = useSearchParams().get('token') ?? ''
  const [clave, setClave] = useState('')
  const [otra, setOtra] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [vencido, setVencido] = useState(!/^[a-f0-9]{64}$/i.test(token))
  const { cargando, enviar } = useEnvio((e) => {
    if (e instanceof ErrorSesion && e.codigo === 'ENLACE_VENCIDO') setVencido(true)
    else setError(e instanceof Error ? e.message : 'No pudimos guardar tu contraseña. Intenta de nuevo.')
  })

  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-10 pt-[calc(1.5rem+env(safe-area-inset-top,0px))]">
      <span className="flex items-center gap-1.5 self-end text-xs font-bold text-suave"><ShieldCheck size={14} className="text-cian-700" /> Cuenta CycloNet</span>
      <div className="mt-8 flex justify-center"><Logo className="text-[46px]" eslogan animada /></div>

      {vencido ? (
        <section className="mt-9 text-center">
          <h1 className="text-2xl font-extrabold tracking-[-0.02em]">Este enlace ya no sirve</h1>
          <p className="mt-2 text-[15px] text-suave">Los enlaces vencen en 1 hora y sirven una sola vez. Pide uno nuevo.</p>
          <Link href="/ingresar?modo=recuperar" className={botonEnlace}>Pedir otro enlace</Link>
        </section>
      ) : (
        <section className="mt-9">
          <h1 className="text-2xl font-extrabold tracking-[-0.02em]">Crea tu contraseña nueva</h1>
          <p className="mt-1 text-[15px] text-suave">Servirá para Kotiza y para todas las aplicaciones de CycloNet.</p>
          {error && (
            <p role="alert" className="mt-5 flex gap-2.5 rounded-2xl bg-chispa-50 p-3.5 text-sm font-semibold text-chispa-600"><AlertCircle size={18} className="mt-0.5 shrink-0" /> {error}</p>
          )}
          <form className="mt-6 grid gap-4" onSubmit={enviar(async () => {
            setError(null)
            if (clave !== otra) throw new Error('Las contraseñas no coinciden.')
            await cambiarClave(token, clave)
            // Si había una sesión abierta en este equipo, se entra de nuevo con la contraseña nueva
            salir()
            router.replace('/ingresar?aviso=clave')
          })}>
            <Clave valor={clave} setValor={setClave} nueva etiqueta="Contraseña nueva" />
            <Clave valor={otra} setValor={setOtra} nueva etiqueta="Escríbela otra vez" />
            <BotonEnviar cargando={cargando}>Guardar contraseña</BotonEnviar>
          </form>
        </section>
      )}
      <Link href="/ingresar" className="mx-auto mt-6 grid min-h-11 place-items-center text-sm font-bold text-tinta/70">Volver a ingresar</Link>
    </main>
  )
}
