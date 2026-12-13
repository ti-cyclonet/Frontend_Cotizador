'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, ChevronsRight, LayoutDashboard, MapPin, MessageCircle, X } from 'lucide-react'
import { api } from '@/lib/api'
import { bienvenidaHecha, catalogoListo, useBorrador } from '@/lib/borrador'
import { useCuenta } from '@/lib/cuenta'
import { useCarga } from '@/lib/useCarga'
import { ciudadExacta } from '@/lib/ciudades'
import { cn } from '@/lib/formato'
import { KSimbolo, Logo } from '@/components/marca/Logo'
import { Boton } from '@/components/ui/Boton'
import { Icono } from '@/components/ui/Icono'
import { SugerenciasCiudad } from '@/components/app/SugerenciasCiudad'

/**
 * Bienvenida dentro de la app: cuatro preguntas cortas (nombre, a qué se
 * dedica, ciudad y WhatsApp) y de una al panel. Servicios, precios, logo y
 * QR se terminan desde el panel, en "Tu cotizador".
 */
export default function Bienvenida() {
  const { borrador: b, listo, actualizar, negocios } = useBorrador()
  const { cuenta } = useCuenta()
  const router = useRouter()
  const [fase, setFase] = useState(0)
  const [nombre, setNombre] = useState('')
  const [sector, setSector] = useState<string | null>(null)
  const [ciudad, setCiudad] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const fin = useRef<HTMLDivElement>(null)
  const otro = negocios.some((n) => n.id !== b.id && bienvenidaHecha(n))
  const { datos: sectores, error: errorSectores, reintentar } = useCarga((s) => api.sectores(s), 'sectores')

  useEffect(() => {
    if (listo) { setNombre(b.negocio); setSector(b.sector); setCiudad(b.ciudad); setWhatsapp(b.whatsapp) }
  }, [listo, b.id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const t = setTimeout(() => fin.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }), 350); return () => clearTimeout(t) }, [fase])

  if (!listo) return null

  const waValido = (v: string) => { const d = v.replace(/\D/g, ''); return !d || (d.length >= 7 && d.length <= 15) }
  const nombreSector = sectores?.find((s) => s.slug === sector)?.nombre

  /** Guarda lo respondido y lleva al panel (también al "Saltar"). */
  const alPanel = () => {
    const wa = whatsapp.replace(/\D/g, '')
    actualizar((p) => ({
      negocio: nombre.trim(), ciudad: ciudad.trim(), whatsapp: waValido(wa) ? wa : '', bienvenida: true,
      ...(sector && sector !== p.sector ? { sector, especialidades: [], unidades: {}, precargadoPara: null, paso: 1 } : {}),
    }))
    router.push('/inicio')
  }
  const elegirCiudad = (c: string) => { setCiudad(ciudadExacta(c) ?? c.trim()); setFase(3) }

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-5">
      <header className="sticky top-0 z-30 -mx-5 flex items-center justify-between bg-fondo/80 px-5 pb-3 pt-[calc(1rem+env(safe-area-inset-top,0px))] backdrop-blur-xl">
        <Logo className="text-[26px]" />
        <div className="flex items-center gap-1">
          {fase < 4 && (
            <button type="button" onClick={alPanel} title="Ir al panel; esto lo completas después"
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
          <Kotiza retraso={0.1}>{otro ? 'Vamos con tu nuevo cotizador.' : 'Hola, soy Kotiza. Te hago 4 preguntas rápidas y te llevo a tu panel.'}</Kotiza>
          <Kotiza retraso={0.5}>¿Cómo se llama tu negocio?</Kotiza>

          {fase === 0 ? (
            <Respuesta retraso={0.8} onSubmit={() => nombre.trim() && setFase(1)}>
              <input autoFocus value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={60} placeholder="Ej.: Frío Total o Consultorio Dra. Ruiz"
                aria-label="Nombre del negocio" className="min-w-0 flex-1 bg-transparent text-[15px] font-semibold outline-none placeholder:text-suave/70" />
              <Enviar activo={!!nombre.trim()} />
            </Respuesta>
          ) : <Usuario alTocar={() => setFase(0)}>{nombre.trim()}</Usuario>}

          {fase >= 1 && (
            <>
              <Kotiza retraso={0.2}>¡Qué bien, {nombre.trim()}! ¿A qué se dedica?</Kotiza>
              {fase === 1 ? (
                <motion.ul initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="ml-11 grid gap-2 sm:grid-cols-2">
                  {(sectores ?? []).filter((s) => s.activo).map((s) => (
                    <li key={s.slug}>
                      <button type="button" onClick={() => { setSector(s.slug); setFase(2) }}
                        className={cn('flex w-full items-center gap-3 rounded-2xl border bg-white p-3 text-left shadow-tarjeta transition-colors hover:border-cian',
                          sector === s.slug ? 'border-cian' : 'border-white')}>
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cian-50 text-cian-700"><Icono nombre={s.icono} size={19} /></span>
                        <span className="min-w-0">
                          <span className="block text-sm font-extrabold">{s.nombre}</span>
                          <span className="line-clamp-2 block text-xs text-suave">{s.descripcion}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                  {!sectores && !errorSectores && [0, 1].map((i) => <li key={i} className="h-[66px] animate-pulse rounded-2xl bg-white/70" />)}
                  {errorSectores && (
                    <li className="rounded-2xl bg-white p-3 text-sm text-suave shadow-tarjeta sm:col-span-2">
                      {errorSectores} <button type="button" onClick={reintentar} className="font-bold text-cian-700">Reintentar</button>
                    </li>
                  )}
                  <li className="sm:col-span-2">
                    <button type="button" onClick={() => setFase(2)} className="w-full text-right text-sm font-bold text-suave hover:text-tinta">Lo elijo después</button>
                  </li>
                </motion.ul>
              ) : <Usuario alTocar={() => setFase(1)}>{nombreSector ?? 'Lo elijo después'}</Usuario>}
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
              <Kotiza retraso={0.2}>Última: ¿a qué WhatsApp quieres que te lleguen las cotizaciones?</Kotiza>
              {fase === 3 ? (
                <>
                  <Respuesta retraso={0.5} onSubmit={() => waValido(whatsapp) && setFase(4)}>
                    <MessageCircle size={18} className="shrink-0 text-[#25D366]" />
                    <input autoFocus value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} inputMode="tel" maxLength={20} placeholder="300 123 4567"
                      aria-label="WhatsApp del negocio" className="min-w-0 flex-1 bg-transparent text-[15px] font-semibold outline-none placeholder:text-suave/70" />
                    <Enviar activo={!!whatsapp.trim() && waValido(whatsapp)} />
                  </Respuesta>
                  <motion.button type="button" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }}
                    onClick={() => { setWhatsapp(''); setFase(4) }} className="justify-self-end text-sm font-bold text-suave hover:text-tinta">
                    Lo pongo después
                  </motion.button>
                </>
              ) : <Usuario alTocar={() => setFase(3)}>{whatsapp.trim() || 'Lo pongo después'}</Usuario>}
            </>
          )}

          {fase >= 4 && (
            <>
              <Kotiza retraso={0.2}>¡Listo! En tu panel terminas tu cotizador: eliges tus servicios y precios, subes tu logo y compartes tu QR. Ahí ves cuánto te falta.</Kotiza>
              {cuenta?.prueba.activa && !otro && (
                <Kotiza retraso={0.6}>Tienes {cuenta.prueba.diasRestantes} días gratis del plan {cuenta.plan.nombre}, sin tarjeta.</Kotiza>
              )}
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }} className="ml-11 mt-2">
                <Boton brillo onClick={alPanel} className="w-full sm:w-auto"><LayoutDashboard size={18} /> Ir a mi panel <ArrowRight size={18} /></Boton>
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
