'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronRight, Globe, Palette, RotateCcw, ShieldCheck, Sparkles, Stethoscope } from 'lucide-react'
import { api } from '@/lib/api'
import { useBorrador } from '@/lib/borrador'
import { useCarga } from '@/lib/useCarga'
import { cn } from '@/lib/formato'
import { Boton } from '@/components/ui/Boton'
import { Hoja } from '@/components/ui/Hoja'
import { Cabecera } from '@/components/app/Cabecera'
import { useAviso } from '@/components/app/Aviso'
import { iniciales } from '@/components/app/Navegacion'

export default function Perfil() {
  const { borrador: b, listo, actualizar, reiniciar } = useBorrador()
  const { datos: sector } = useCarga(b.sector ? (s) => api.sector(b.sector!, s) : null, `sector-${b.sector}`)
  const avisar = useAviso()
  const router = useRouter()
  const [nombre, setNombre] = useState('')
  const [confirmar, setConfirmar] = useState(false)

  useEffect(() => { if (listo) setNombre(b.negocio) }, [listo, b.negocio])
  if (!listo) return null

  const especialidades = (sector?.especialidades ?? []).filter((e) => b.especialidades.includes(e.slug)).map((e) => e.nombre)
  const cambio = nombre.trim() !== b.negocio

  const filas = [
    { icono: Stethoscope, titulo: 'Sector y especialidades', texto: sector ? `${sector.nombre} · ${especialidades.join(', ') || 'sin elegir'}` : 'Sin configurar', correr: () => { actualizar({ paso: 1 }); router.push('/empezar') } },
    { icono: Palette, titulo: 'Tu marca', texto: 'Logo, colores y diseño del cotizador', pronto: true },
    { icono: Sparkles, titulo: 'Plan', texto: 'Gratis', pronto: true },
    { icono: ShieldCheck, titulo: 'Cuenta y seguridad', texto: 'Inicio de sesión con CycloNet', pronto: true },
  ]

  return (
    <>
      <Cabecera titulo="Perfil" />

      <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center rounded-xl3 border border-white bg-white p-6 text-center shadow-tarjeta">
        <motion.span initial={{ scale: 0.6, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }}
          className="grid h-20 w-20 place-items-center rounded-[1.6rem] bg-gradient-to-br from-tinta to-tinta-700 text-2xl font-extrabold text-white shadow-elevada">
          {iniciales(b.negocio)}
        </motion.span>
        <form className="mt-5 w-full max-w-sm" onSubmit={(e) => { e.preventDefault(); actualizar({ negocio: nombre.trim() }); avisar('Nombre guardado') }}>
          <label className="block text-left text-xs font-bold uppercase tracking-[0.14em] text-suave" htmlFor="negocio">Nombre del negocio</label>
          <div className="mt-2 flex gap-2">
            <input id="negocio" value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={60} placeholder="Consultorio Dra. Ruiz"
              className="h-12 min-w-0 flex-1 rounded-2xl border border-linea px-4 text-[15px] font-semibold outline-none focus:border-cian focus:ring-4 focus:ring-cian/15" />
            <AnimatePresence>
              {cambio && (
                <motion.button type="submit" initial={{ opacity: 0, width: 0 }} animate={{ opacity: 1, width: 'auto' }} exit={{ opacity: 0, width: 0 }}
                  className="h-12 overflow-hidden whitespace-nowrap rounded-2xl bg-tinta px-4 text-sm font-bold text-white">
                  Guardar
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </form>
      </motion.section>

      <ul className="mt-4 overflow-hidden rounded-xl2 border border-white bg-white shadow-tarjeta">
        {filas.map((f, i) => (
          <motion.li key={f.titulo} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.05 }}
            className={cn(i > 0 && 'border-t border-linea/70')}>
            <button type="button" onClick={f.pronto ? () => avisar('Muy pronto') : f.correr}
              className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-fondo/60">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cian-50 text-cian-700"><f.icono size={18} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-bold">{f.titulo}</span>
                <span className="block truncate text-[13px] text-suave">{f.texto}</span>
              </span>
              {f.pronto ? <span className="rounded-full bg-fondo px-2 py-0.5 text-[10px] font-bold text-suave">Pronto</span> : <ChevronRight size={18} className="text-suave" />}
            </button>
          </motion.li>
        ))}
      </ul>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <Link href="/bienvenida" className="flex items-center gap-3 rounded-xl2 border border-white bg-white/70 px-4 py-3.5 text-sm font-bold text-tinta/80 transition-colors hover:bg-white">
          <Globe size={18} className="text-cian-700" /> Ver página de bienvenida
        </Link>
        <button type="button" onClick={() => setConfirmar(true)}
          className="flex items-center gap-3 rounded-xl2 border border-white bg-white/70 px-4 py-3.5 text-left text-sm font-bold text-chispa-600 transition-colors hover:bg-white">
          <RotateCcw size={18} /> Empezar de cero
        </button>
      </div>

      <p className="mt-8 text-center text-xs text-suave">Kotiza · versión de prueba · tus datos viven en este dispositivo</p>

      <Hoja abierta={confirmar} alCerrar={() => setConfirmar(false)} titulo="Empezar de cero">
        <div className="pb-2 pt-2">
          <h2 className="pr-10 text-xl font-extrabold">¿Empezar de cero?</h2>
          <p className="mt-2 text-sm text-suave">Se borran el nombre, las especialidades y los precios que pusiste en este dispositivo. No se puede deshacer.</p>
          <div className="mt-6 flex gap-3">
            <Boton variante="suave" className="flex-1" onClick={() => setConfirmar(false)}>Cancelar</Boton>
            <Boton className="flex-1 bg-chispa-600 hover:bg-chispa" onClick={() => { reiniciar(); router.push('/bienvenida') }}>Sí, borrar</Boton>
          </div>
        </div>
      </Hoja>
    </>
  )
}
