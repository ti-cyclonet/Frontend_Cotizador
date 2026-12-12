'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronRight, ChevronsUpDown, ExternalLink, Globe, LogOut, MapPin, Palette, Presentation, ReceiptText, RotateCcw, ShieldCheck, Sparkles, Store } from 'lucide-react'
import { ciudadExacta } from '@/lib/ciudades'
import { SugerenciasCiudad } from '@/components/app/SugerenciasCiudad'
import { useSesion } from '@/lib/sesion'
import { config } from '@/lib/config'
import { api } from '@/lib/api'
import { useBorrador } from '@/lib/borrador'
import { etiquetaPlan, useCuenta } from '@/lib/cuenta'
import { SelectorNegocio } from '@/components/app/SelectorNegocio'
import { useCarga } from '@/lib/useCarga'
import { cn } from '@/lib/formato'
import { Boton } from '@/components/ui/Boton'
import { Hoja } from '@/components/ui/Hoja'
import { Cabecera } from '@/components/app/Cabecera'
import { useAviso } from '@/components/app/Aviso'
import { LogoNegocio } from '@/components/app/LogoNegocio'

export default function Perfil() {
  const { borrador: b, listo, actualizar, reiniciar, negocios } = useBorrador()
  const { cuenta } = useCuenta()
  const [selector, setSelector] = useState(false)
  const [borrando, setBorrando] = useState(false)
  const { datos: sector } = useCarga(b.sector ? (s) => api.sector(b.sector!, s) : null, `sector-${b.sector}`)
  const avisar = useAviso()
  const router = useRouter()
  const sesion = useSesion()
  const [nombre, setNombre] = useState('')
  const [confirmar, setConfirmar] = useState(false)
  const [editaCiudad, setEditaCiudad] = useState(false)
  const [ciudad, setCiudad] = useState('')
  const guardarCiudad = (c: string) => {
    const final = ciudadExacta(c) ?? c.trim()
    actualizar({ ciudad: final }); setEditaCiudad(false)
    avisar(final ? `Ciudad: ${final}` : 'Atiendes en todo el país')
  }

  useEffect(() => { if (listo) setNombre(b.negocio) }, [listo, b.negocio])
  if (!listo) return null

  const especialidades = (sector?.especialidades ?? []).filter((e) => b.especialidades.includes(e.slug)).map((e) => e.nombre)
  const cambio = nombre.trim() !== b.negocio

  const filas = [
    { icono: ChevronsUpDown, titulo: 'Mis cotizadores', texto: negocios.length > 1 ? `${negocios.length} cotizadores · cambia o crea otro` : 'Crea otro para otra sede o negocio', correr: () => setSelector(true) },
    { icono: Store, titulo: 'Sector y especialidades', texto: sector ? `${sector.nombre} · ${especialidades.join(', ') || 'sin elegir'}` : 'Sin configurar', correr: () => { actualizar({ paso: 1 }); router.push('/empezar') } },
    { icono: MapPin, titulo: 'Ciudad', texto: b.ciudad ? `${b.ciudad} · Kotiza te sugiere los precios de tu zona` : 'Ponla para ver los precios de tu zona', correr: () => { setCiudad(b.ciudad); setEditaCiudad(true) } },
    { icono: Palette, titulo: 'Tu marca', texto: b.marca.logo ? 'Logo y colores listos' : 'Sube tu logo y elige tus colores', correr: () => router.push('/marca') },
    { icono: Presentation, titulo: 'Presentación', texto: b.presentacion.activa ? 'Tu cliente la ve antes de cotizar' : 'Una portada con tu foto antes de cotizar', correr: () => router.push('/presentacion') },
    { icono: Sparkles, titulo: 'Plan', texto: etiquetaPlan(cuenta), correr: () => router.push('/planes') },
  ]

  return (
    <>
      <Cabecera titulo="Perfil" />

      <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center rounded-xl3 border border-white bg-white p-6 text-center shadow-tarjeta">
        <motion.button type="button" onClick={() => router.push('/marca')} aria-label="Cambiar logo"
          initial={{ scale: 0.6, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }}
          whileTap={{ scale: 0.94 }} className="group relative rounded-[1.6rem] shadow-elevada">
          <LogoNegocio className="h-20 w-20 rounded-[1.6rem]" texto="text-2xl" />
          <span className="absolute -bottom-1 -right-1 grid h-7 w-7 place-items-center rounded-full bg-cian text-white ring-4 ring-white"><Palette size={13} /></span>
        </motion.button>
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
            <button type="button" onClick={f.correr}
              className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-fondo/60">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cian-50 text-cian-700"><f.icono size={18} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-bold">{f.titulo}</span>
                <span className="block truncate text-[13px] text-suave">{f.texto}</span>
              </span>
              <ChevronRight size={18} className="text-suave" />
            </button>
          </motion.li>
        ))}
      </ul>

      {/* Cuenta CycloNet (Authoriza) y facturación (FactoNet) */}
      <p className="mb-2 mt-7 px-1 text-xs font-bold uppercase tracking-[0.14em] text-suave">Cuenta CycloNet</p>
      <div className="overflow-hidden rounded-xl2 border border-white bg-white shadow-tarjeta">
        <div className="flex items-center gap-3 px-4 py-3.5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cian-50 text-cian-700"><ShieldCheck size={18} /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-bold">Sesión iniciada</span>
            <span className="block truncate text-[13px] text-suave">{sesion.correo || 'Cuenta CycloNet'}</span>
          </span>
        </div>
        <a href={config.factonet} target="_blank" rel="noopener noreferrer"
          className="flex items-center gap-3 border-t border-linea/70 px-4 py-3.5 transition-colors hover:bg-fondo/60">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cian-50 text-cian-700"><ReceiptText size={18} /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-bold">Contrato y facturas</span>
            <span className="block truncate text-[13px] text-suave">En FactoNet, con el mismo correo y contraseña</span>
          </span>
          <ExternalLink size={17} className="text-suave" />
        </a>
        <button type="button" onClick={() => { sesion.salir(); router.replace('/ingresar') }}
          className="flex w-full items-center gap-3 border-t border-linea/70 px-4 py-3.5 text-left transition-colors hover:bg-fondo/60">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-fondo text-tinta/70"><LogOut size={18} /></span>
          <span className="text-[15px] font-bold">Cerrar sesión</span>
        </button>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <a href={config.landing} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-xl2 border border-white bg-white/70 px-4 py-3.5 text-sm font-bold text-tinta/80 transition-colors hover:bg-white">
          <Globe size={18} className="text-cian-700" /> Conoce Kotiza
        </a>
        <button type="button" onClick={() => setConfirmar(true)}
          className="flex items-center gap-3 rounded-xl2 border border-white bg-white/70 px-4 py-3.5 text-left text-sm font-bold text-chispa-600 transition-colors hover:bg-white">
          <RotateCcw size={18} /> Borrar este cotizador
        </button>
      </div>

      <p className="mt-8 text-center text-xs text-suave">Kotiza · tus cotizadores se guardan en tu cuenta CycloNet</p>

      <SelectorNegocio abierto={selector} alCerrar={() => setSelector(false)} />

      <Hoja abierta={editaCiudad} alCerrar={() => setEditaCiudad(false)} titulo="Ciudad">
        <form className="pb-2 pt-2" onSubmit={(e) => { e.preventDefault(); guardarCiudad(ciudad) }}>
          <h2 className="pr-10 text-xl font-extrabold">¿En qué ciudad atiendes?</h2>
          <p className="mt-2 text-sm text-suave">Kotiza aprende de lo que cobran los negocios de cada ciudad y te sugiere precios de tu zona.</p>
          <input autoFocus value={ciudad} onChange={(e) => setCiudad(e.target.value)} maxLength={60} placeholder="Escribe tu ciudad" aria-label="Ciudad" autoComplete="off"
            className="mt-4 h-12 w-full rounded-2xl border border-linea px-4 text-[15px] font-semibold outline-none focus:border-cian focus:ring-4 focus:ring-cian/15" />
          <SugerenciasCiudad texto={ciudad} elegida={b.ciudad} alElegir={guardarCiudad} className="mt-3" />
          <div className="mt-5 flex gap-3">
            {b.ciudad && <Boton type="button" variante="suave" className="flex-1" onClick={() => guardarCiudad('')}>Todo el país</Boton>}
            <Boton type="submit" className="flex-1" disabled={!ciudad.trim()}>Guardar</Boton>
          </div>
        </form>
      </Hoja>

      <Hoja abierta={confirmar} alCerrar={() => setConfirmar(false)} titulo="Borrar este cotizador">
        <div className="pb-2 pt-2">
          <h2 className="pr-10 text-xl font-extrabold">¿Borrar {b.negocio || 'este cotizador'}?</h2>
          <p className="mt-2 text-sm text-suave">Se borran su catálogo, su marca y sus cotizaciones, y su QR deja de funcionar. No se puede deshacer.</p>
          <div className="mt-6 flex gap-3">
            <Boton variante="suave" className="flex-1" onClick={() => setConfirmar(false)}>Cancelar</Boton>
            <Boton className="flex-1 bg-chispa-600 hover:bg-chispa" disabled={borrando} onClick={async () => {
              setBorrando(true)
              try { await reiniciar(); setConfirmar(false); router.push('/') } catch (e) { avisar(e instanceof Error ? e.message : 'No pudimos borrarlo') } finally { setBorrando(false) }
            }}>{borrando ? 'Borrando…' : 'Sí, borrar'}</Boton>
          </div>
        </div>
      </Hoja>
    </>
  )
}
