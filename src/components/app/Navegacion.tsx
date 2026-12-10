'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { Bell, Eye, Plus, QrCode, Sparkles, Tags, X } from 'lucide-react'
import { useBorrador } from '@/lib/borrador'
import { cn } from '@/lib/formato'
import { Logo } from '@/components/marca/Logo'
import { useAviso } from './Aviso'
import { MENU, MENU_DER, MENU_IZQ, activo, type ItemMenu } from './menu'

const resorte = { type: 'spring' as const, stiffness: 420, damping: 32 }

export const iniciales = (nombre: string) =>
  (nombre.trim() ? nombre.trim().split(/\s+/).map((p) => p[0]).join('').slice(0, 2) : 'K').toUpperCase()

/** Acciones del botón central (las que aún no existen avisan "muy pronto"). */
function useAcciones() {
  const router = useRouter()
  const avisar = useAviso()
  return [
    { clave: 'qr', etiqueta: 'Mi QR', icono: QrCode, correr: () => avisar('Tu QR llega muy pronto') },
    { clave: 'precios', etiqueta: 'Precios', icono: Tags, grande: true, correr: () => router.push('/catalogo') },
    { clave: 'vista', etiqueta: 'Vista cliente', icono: Eye, correr: () => avisar('La vista del cliente llega muy pronto') },
  ]
}

/* ------------------------------------------------------------------ */
/* Celular: barra superior                                              */
/* ------------------------------------------------------------------ */
export function BarraSuperior() {
  const { borrador } = useBorrador()
  const [avisos, setAvisos] = useState(false)

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/60 bg-fondo/75 pt-[env(safe-area-inset-top,0px)] backdrop-blur-xl lg:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <Link href="/perfil" aria-label="Perfil"
            className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-tinta to-tinta-700 text-xs font-extrabold text-white shadow-tarjeta">
            {iniciales(borrador.negocio)}
          </Link>
          <Link href="/inicio" aria-label="Inicio"><Logo className="text-[22px]" /></Link>
          <button type="button" onClick={() => setAvisos((v) => !v)} aria-label="Notificaciones" aria-expanded={avisos}
            className="grid h-9 w-9 place-items-center rounded-xl text-tinta/70 transition-colors hover:bg-white">
            <Bell size={20} />
          </button>
        </div>
      </header>
      <PanelAvisos abierto={avisos} alCerrar={() => setAvisos(false)} />
    </>
  )
}

function PanelAvisos({ abierto, alCerrar }: { abierto: boolean; alCerrar: () => void }) {
  return (
    <AnimatePresence>
      {abierto && (
        <motion.div className="fixed inset-0 z-[60] pt-[calc(3.5rem+env(safe-area-inset-top,0px))] lg:pt-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-tinta/25" onClick={alCerrar} />
          <motion.div
            initial={{ y: -12, scale: 0.97 }} animate={{ y: 0, scale: 1 }} exit={{ y: -8, scale: 0.98 }} transition={resorte}
            className="relative mx-3 mt-2 rounded-xl2 bg-white p-5 shadow-elevada lg:absolute lg:bottom-24 lg:left-4 lg:mx-0 lg:w-80"
          >
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-2 text-sm font-extrabold"><Bell size={16} className="text-cian-700" /> Notificaciones</p>
              <button onClick={alCerrar} aria-label="Cerrar" className="grid h-8 w-8 place-items-center rounded-full text-suave hover:bg-fondo"><X size={16} /></button>
            </div>
            <div className="py-8 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-fondo text-suave"><Bell size={22} /></span>
              <p className="mt-3 text-sm font-bold">Todo tranquilo por ahora</p>
              <p className="mt-1 text-xs text-suave">Cuando un cliente cotice, te avisamos aquí.</p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/* ------------------------------------------------------------------ */
/* Celular: barra inferior flotante con botón central                    */
/* ------------------------------------------------------------------ */
export function BarraInferior() {
  const pathname = usePathname()
  const [abierto, setAbierto] = useState(false)
  const oculta = useOcultarAlBajar(abierto)
  const acciones = useAcciones()

  useEffect(() => setAbierto(false), [pathname])

  return (
    <div className="lg:hidden">
      <AnimatePresence>
        {abierto && (
          <motion.div className="fixed inset-0 z-[55]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
            <div className="absolute inset-0 bg-tinta/55 backdrop-blur-sm" onClick={() => setAbierto(false)} />
            <div className="pointer-events-none absolute inset-x-0 bottom-[calc(7.5rem+env(safe-area-inset-bottom,0px))] flex items-end justify-center gap-6">
              {acciones.map((a, i) => (
                <motion.button
                  key={a.clave} type="button"
                  initial={{ opacity: 0, y: 60, scale: 0.4 }}
                  animate={{ opacity: 1, y: a.grande ? -18 : 0, scale: 1 }}
                  exit={{ opacity: 0, y: 50, scale: 0.4 }}
                  transition={{ ...resorte, delay: i * 0.045 }}
                  whileTap={{ scale: 0.88 }}
                  onClick={() => { setAbierto(false); a.correr() }}
                  className="pointer-events-auto flex flex-col items-center gap-1.5"
                >
                  <span className={cn('grid place-items-center rounded-2xl text-white shadow-xl',
                    a.grande ? 'h-16 w-16 bg-gradient-to-br from-cian to-cian-700' : 'h-14 w-14 bg-tinta-700')}>
                    <a.icono size={a.grande ? 28 : 24} />
                  </span>
                  <span className="text-[11px] font-bold text-white drop-shadow">{a.etiqueta}</span>
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        className={cn('pointer-events-none fixed inset-x-0 bottom-0 px-3 pb-[calc(0.6rem+env(safe-area-inset-bottom,0px))]', abierto ? 'z-[60]' : 'z-50')}
        initial={false}
        animate={{ y: oculta ? 120 : 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 34 }}
      >
        <nav aria-label="Navegación principal"
          className="pointer-events-auto relative mx-auto flex h-[66px] max-w-md items-center rounded-[26px] bg-gradient-to-r from-tinta to-tinta-900 px-2 shadow-[0_14px_34px_-10px_rgba(11,29,47,.6)] ring-1 ring-white/10">
          {MENU_IZQ.map((it) => <ItemBarra key={it.href} {...it} on={activo(pathname, it.href)} />)}
          <div className="w-[76px] shrink-0" aria-hidden />
          {MENU_DER.map((it) => <ItemBarra key={it.href} {...it} on={activo(pathname, it.href)} />)}

          <div className="absolute -top-7 left-1/2 -translate-x-1/2">
            <motion.button
              type="button" onClick={() => setAbierto((v) => !v)}
              aria-label={abierto ? 'Cerrar acciones rápidas' : 'Acciones rápidas'} aria-expanded={abierto}
              whileTap={{ scale: 0.9 }} animate={{ rotate: abierto ? 135 : 0 }} transition={resorte}
              className={cn('grid h-[60px] w-[60px] place-items-center rounded-full shadow-lg ring-[6px] ring-fondo',
                abierto ? 'bg-white text-tinta' : 'bg-gradient-to-br from-cian to-cian-700 text-white shadow-cian')}
            >
              <Plus size={28} strokeWidth={2.6} />
            </motion.button>
          </div>
        </nav>
      </motion.div>
    </div>
  )
}

function ItemBarra({ etiqueta, icono: I, href, on }: ItemMenu & { on: boolean }) {
  return (
    <Link href={href} aria-current={on ? 'page' : undefined} className="relative flex h-full flex-1 select-none flex-col items-center justify-center gap-0.5">
      {on && <motion.span layoutId="barra-activo" transition={resorte} className="absolute inset-x-1.5 inset-y-2 rounded-2xl bg-white/15" />}
      <motion.span animate={{ y: on ? -2 : 0, scale: on ? 1.12 : 1 }} transition={resorte} className="relative">
        <I size={20} strokeWidth={on ? 2.5 : 1.9} className={cn('transition-colors', on ? 'text-white' : 'text-white/60')} />
      </motion.span>
      <span className={cn('relative text-[10px] transition-colors', on ? 'font-bold text-white' : 'font-medium text-white/65')}>{etiqueta}</span>
    </Link>
  )
}

/** Esconde la barra al bajar la página y la muestra al subir. */
function useOcultarAlBajar(bloqueado: boolean) {
  const [oculta, setOculta] = useState(false)
  const ultimo = useRef(0)
  useEffect(() => {
    if (bloqueado) { setOculta(false); return }
    const alDesplazar = () => {
      const y = window.scrollY
      const d = y - ultimo.current
      if (y < 80) setOculta(false)
      else if (d > 8) setOculta(true)
      else if (d < -8) setOculta(false)
      ultimo.current = y
    }
    window.addEventListener('scroll', alDesplazar, { passive: true })
    return () => window.removeEventListener('scroll', alDesplazar)
  }, [bloqueado])
  return oculta
}

/* ------------------------------------------------------------------ */
/* Computador: menú lateral                                              */
/* ------------------------------------------------------------------ */
export function MenuLateral() {
  const pathname = usePathname()
  const { borrador } = useBorrador()
  const acciones = useAcciones()
  const [avisos, setAvisos] = useState(false)

  return (
    <aside className="sticky top-0 hidden h-dvh w-[264px] shrink-0 flex-col border-r border-white/70 bg-white/55 px-4 py-6 backdrop-blur-xl lg:flex">
      <Link href="/inicio" className="px-3"><Logo className="text-[30px]" eslogan /></Link>

      <nav aria-label="Navegación principal" className="mt-9 grid gap-1">
        {MENU.map(({ etiqueta, icono: I, href }) => {
          const on = activo(pathname, href)
          return (
            <Link key={href} href={href} aria-current={on ? 'page' : undefined}
              className={cn('group relative flex h-12 items-center gap-3 rounded-2xl px-3 text-[15px] font-bold transition-colors', on ? 'text-tinta' : 'text-tinta/55 hover:text-tinta')}>
              {on && <motion.span layoutId="lateral-activo" transition={resorte} className="absolute inset-0 rounded-2xl bg-white shadow-tarjeta" />}
              <span className={cn('relative grid h-8 w-8 place-items-center rounded-xl transition-colors', on ? 'bg-tinta text-white' : 'bg-transparent group-hover:bg-white')}>
                <I size={18} strokeWidth={on ? 2.4 : 2} />
              </span>
              <span className="relative">{etiqueta}</span>
            </Link>
          )
        })}
      </nav>

      <p className="mt-8 px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-suave">Atajos</p>
      <div className="mt-2 grid gap-1">
        {acciones.map((a) => (
          <button key={a.clave} type="button" onClick={a.correr}
            className="flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-tinta/70 transition-colors hover:bg-white hover:text-tinta">
            <a.icono size={17} /> {a.etiqueta}
          </button>
        ))}
        <button type="button" onClick={() => setAvisos(true)}
          className="flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-tinta/70 transition-colors hover:bg-white hover:text-tinta">
          <Bell size={17} /> Notificaciones
        </button>
      </div>

      <Link href="/perfil" className="mt-auto flex items-center gap-3 rounded-2xl bg-white p-3 shadow-tarjeta transition-transform hover:-translate-y-0.5">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-tinta to-tinta-700 text-sm font-extrabold text-white">{iniciales(borrador.negocio)}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-extrabold">{borrador.negocio || 'Tu negocio'}</span>
          <span className="flex items-center gap-1 text-xs font-semibold text-cian-700"><Sparkles size={12} /> Plan gratis</span>
        </span>
      </Link>
      <PanelAvisos abierto={avisos} alCerrar={() => setAvisos(false)} />
    </aside>
  )
}
