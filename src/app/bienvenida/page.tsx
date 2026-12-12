'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Check, ChevronsRight, Eye, Lightbulb, MapPin, MessageCircle, QrCode, SlidersHorizontal, X } from 'lucide-react'
import { catalogoListo, useBorrador } from '@/lib/borrador'
import { useCuenta } from '@/lib/cuenta'
import { ciudadExacta } from '@/lib/ciudades'
import { SugerenciasCiudad } from '@/components/app/SugerenciasCiudad'
import { cn } from '@/lib/formato'
import { KSimbolo, Logo } from '@/components/marca/Logo'
import { Boton } from '@/components/ui/Boton'

const PASOS = [
  { icono: SlidersHorizontal, titulo: 'Arma tu catálogo', texto: 'Eliges tus servicios y les pones precio. Kotiza te sugiere lo que cobran negocios como el tuyo en tu ciudad.' },
  { icono: Eye, titulo: 'Míralo como cliente', texto: 'Pruebas tu cotizador con tu logo y tus colores antes de compartirlo.' },
  { icono: QrCode, titulo: 'Comparte tu QR', texto: 'Tu cliente lo escanea, cotiza solo y te escribe por WhatsApp.' },
]

const CONSEJOS = [
  'Empieza con tus servicios más pedidos; puedes sumar más después.',
  'Pon precios reales: el cliente ve un rango aproximado y tú confirmas el final.',
  'Si no sabes cuánto cobrar, usa el precio que te sugiere Kotiza: aprende de todos los negocios que lo usan.',
  'Los recargos (domicilio, urgencia) se vuelven preguntas de sí o no para tu cliente.',
]

/**
 * Bienvenida dentro de la app: Kotiza conversa con el negocio, le pide lo
 * básico y le cuenta cómo va a funcionar antes de armar el catálogo.
 */
export default function Bienvenida() {
  const { borrador: b, listo, actualizar, negocios } = useBorrador()
  const { cuenta } = useCuenta()
  const router = useRouter()
  const [fase, setFase] = useState(0)
  const [nombre, setNombre] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [ciudad, setCiudad] = useState('')
  const fin = useRef<HTMLDivElement>(null)
  const otro = negocios.some((n) => n.id !== b.id && catalogoListo(n))

  useEffect(() => { if (listo) { setNombre(b.negocio); setWhatsapp(b.whatsapp); setCiudad(b.ciudad) } }, [listo, b.id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const t = setTimeout(() => fin.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }), 350); return () => clearTimeout(t) }, [fase])

  if (!listo) return null

  const waValido = (v: string) => { const d = v.replace(/\D/g, ''); return !d || (d.length >= 7 && d.length <= 15) }
  const seguir = () => {
    const wa = whatsapp.replace(/\D/g, '')
    actualizar({ negocio: nombre.trim(), whatsapp: waValido(wa) ? wa : '', ciudad: ciudad.trim(), paso: 0 })
    router.push('/empezar')
  }
  const elegirCiudad = (c: string) => { setCiudad(ciudadExacta(c) ?? c.trim()); setFase(3) }

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-5">
      <header className="sticky top-0 z-30 -mx-5 flex items-center justify-between bg-fondo/80 px-5 pb-3 pt-[calc(1rem+env(safe-area-inset-top,0px))] backdrop-blur-xl">
        <Logo className="text-[26px]" />
        <div className="flex items-center gap-1">
          {fase < 3 && (
            <button type="button" onClick={seguir} title="Ir directo a armar el catálogo; esto lo puedes completar después en Perfil"
              className="inline-flex h-10 items-center gap-1 rounded-full px-3.5 text-sm font-bold text-suave transition-colors hover:bg-white hover:text-tinta">
              Saltar <ChevronsRight size={16} />
            </button>
          )}
          {(otro || catalogoListo(b)) && (
            <Link href="/inicio" aria-label="Ir a mi panel" className="grid h-10 w-10 place-items-center rounded-full text-suave transition-colors hover:bg-white"><X size={18} /></Link>
          )}
        </div>
      </header>

      <main className="flex-1 pb-16 pt-4">
        <div className="grid gap-3">
          <Kotiza retraso={0.1}>{otro ? 'Vamos con tu nuevo cotizador.' : 'Hola, soy Kotiza.'}</Kotiza>
          {!otro && <Kotiza retraso={0.5}>Te ayudo a armar el cotizador de tu negocio en unos minutos. Tus clientes cotizan solos y tú cierras por WhatsApp.</Kotiza>}
          <Kotiza retraso={otro ? 0.5 : 0.9}>¿Cómo se llama tu negocio?</Kotiza>

          {fase === 0 ? (
            <Respuesta retraso={otro ? 0.8 : 1.2} onSubmit={() => nombre.trim() && setFase(1)}>
              <input autoFocus value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={60} placeholder="Ej.: Frío Total o Consultorio Dra. Ruiz"
                aria-label="Nombre del negocio" className="min-w-0 flex-1 bg-transparent text-[15px] font-semibold outline-none placeholder:text-suave/70" />
              <Enviar activo={!!nombre.trim()} />
            </Respuesta>
          ) : <Usuario alTocar={() => setFase(0)}>{nombre.trim()}</Usuario>}

          {fase >= 1 && (
            <>
              <Kotiza retraso={0.2}>¡Qué bien, {nombre.trim()}! ¿A qué WhatsApp quieres que te lleguen las cotizaciones?</Kotiza>
              {fase === 1 ? (
                <>
                  <Respuesta retraso={0.5} onSubmit={() => waValido(whatsapp) && setFase(2)}>
                    <MessageCircle size={18} className="shrink-0 text-[#25D366]" />
                    <input autoFocus value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} inputMode="tel" maxLength={20} placeholder="300 123 4567"
                      aria-label="WhatsApp del negocio" className="min-w-0 flex-1 bg-transparent text-[15px] font-semibold outline-none placeholder:text-suave/70" />
                    <Enviar activo={!!whatsapp.trim() && waValido(whatsapp)} />
                  </Respuesta>
                  <motion.button type="button" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }}
                    onClick={() => { setWhatsapp(''); setFase(2) }} className="justify-self-end text-sm font-bold text-suave hover:text-tinta">
                    Lo pongo después
                  </motion.button>
                </>
              ) : <Usuario alTocar={() => setFase(1)}>{whatsapp.trim() || 'Lo pongo después'}</Usuario>}
            </>
          )}

          {fase >= 2 && (
            <>
              <Kotiza retraso={0.2}>¿En qué ciudad atiendes? Así te sugiero precios con lo que cobran negocios como el tuyo allí.</Kotiza>
              {fase === 2 ? (
                <>
                  <Respuesta retraso={0.5} onSubmit={() => ciudad.trim() && elegirCiudad(ciudad)}>
                    <MapPin size={18} className="shrink-0 text-chispa" />
                    <input autoFocus value={ciudad} onChange={(e) => setCiudad(e.target.value)} maxLength={60} placeholder="Escribe tu ciudad" autoComplete="off"
                      aria-label="Ciudad del negocio" className="min-w-0 flex-1 bg-transparent text-[15px] font-semibold outline-none placeholder:text-suave/70" />
                    <Enviar activo={!!ciudad.trim()} />
                  </Respuesta>
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }} className="ml-11 grid gap-2">
                    <SugerenciasCiudad texto={ciudad} alElegir={elegirCiudad} />
                    <button type="button" onClick={() => { setCiudad(''); setFase(3) }} className="justify-self-end text-sm font-bold text-suave hover:text-tinta">
                      Atiendo en todo el país
                    </button>
                  </motion.div>
                </>
              ) : <Usuario alTocar={() => setFase(2)}>{ciudad.trim() || 'Atiendo en todo el país'}</Usuario>}
            </>
          )}

          {fase >= 3 && (
            <>
              <Kotiza retraso={0.2}>Listo. Así va a funcionar:</Kotiza>
              <motion.ol initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="ml-11 grid gap-2">
                {PASOS.map((p, i) => (
                  <li key={p.titulo} className="flex gap-3 rounded-2xl border border-white bg-white p-3.5 shadow-tarjeta">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-cian-50 text-cian-700"><p.icono size={17} /></span>
                    <span>
                      <span className="block text-sm font-extrabold">{i + 1}. {p.titulo}</span>
                      <span className="block text-[13px] text-suave">{p.texto}</span>
                    </span>
                  </li>
                ))}
              </motion.ol>
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}
                className="ml-11 rounded-2xl bg-white/70 p-4">
                <p className="flex items-center gap-2 text-sm font-extrabold"><Lightbulb size={16} className="text-chispa" /> Consejos</p>
                <ul className="mt-2 grid gap-1.5 text-[13px] text-tinta/80">
                  {CONSEJOS.map((c) => <li key={c} className="flex gap-2"><Check size={14} className="mt-0.5 shrink-0 text-cian-700" strokeWidth={3} /> {c}</li>)}
                </ul>
              </motion.div>
              {cuenta?.prueba.activa && !otro && (
                <Kotiza retraso={1}>Tienes {cuenta.prueba.diasRestantes} días gratis del plan {cuenta.plan.nombre}, sin tarjeta.</Kotiza>
              )}
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2 }} className="ml-11 mt-2">
                <Boton brillo onClick={seguir} className="w-full sm:w-auto">Elegir mi sector <ArrowRight size={18} /></Boton>
              </motion.div>
            </>
          )}
          <div ref={fin} />
        </div>
      </main>
    </div>
  )
}

function Kotiza({ children, retraso = 0 }: { children: React.ReactNode; retraso?: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 26, delay: retraso }}
      className="flex items-end gap-2.5">
      <span className="h-8 w-8 shrink-0"><KSimbolo className="h-full w-full" titulo="Kotiza" /></span>
      <p className="max-w-[85%] rounded-2xl rounded-bl-md border border-white bg-white px-4 py-3 text-[15px] leading-snug shadow-tarjeta">{children}</p>
    </motion.div>
  )
}

function Usuario({ children, alTocar }: { children: React.ReactNode; alTocar: () => void }) {
  return (
    <motion.button type="button" onClick={alTocar} title="Cambiar" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }}
      className="max-w-[85%] justify-self-end rounded-2xl rounded-br-md bg-tinta px-4 py-3 text-left text-[15px] font-semibold text-white shadow-elevada">
      {children}
    </motion.button>
  )
}

function Respuesta({ children, onSubmit, retraso = 0 }: { children: React.ReactNode; onSubmit: () => void; retraso?: number }) {
  return (
    <AnimatePresence>
      <motion.form initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: retraso }}
        onSubmit={(e) => { e.preventDefault(); onSubmit() }}
        className="ml-11 flex items-center gap-3 rounded-2xl border border-white bg-white p-2 pl-4 shadow-tarjeta focus-within:border-cian focus-within:ring-4 focus-within:ring-cian/15">
        {children}
      </motion.form>
    </AnimatePresence>
  )
}

function Enviar({ activo }: { activo: boolean }) {
  return (
    <button type="submit" disabled={!activo} aria-label="Responder"
      className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-tinta text-white transition-opacity', !activo && 'opacity-30')}>
      <ArrowRight size={18} />
    </button>
  )
}
