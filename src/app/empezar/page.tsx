'use client'
import { useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, X } from 'lucide-react'
import { catalogoListo, useBorrador } from '@/lib/borrador'
import { KSimbolo } from '@/components/marca/Logo'
import { Boton } from '@/components/ui/Boton'
import { Contador } from '@/components/ui/Contador'
import { PasoSector } from '@/components/empezar/PasoSector'
import { PasoEspecialidades } from '@/components/empezar/PasoEspecialidades'
import { PasoUnidades } from '@/components/empezar/PasoUnidades'
import { PasoListo } from '@/components/empezar/PasoListo'

const TOTAL = 3

const transicion = {
  entrar: (dir: number) => ({ opacity: 0, x: dir * 48, filter: 'blur(6px)' }),
  centro: { opacity: 1, x: 0, filter: 'blur(0px)' },
  salir: (dir: number) => ({ opacity: 0, x: dir * -48, filter: 'blur(6px)' }),
}

export default function Empezar() {
  const { borrador: b, listo, actualizar, negocios } = useBorrador()
  const [dir, setDir] = useState(1)

  const ir = (paso: number) => {
    setDir(paso >= b.paso ? 1 : -1)
    actualizar({ paso })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const elegidas = Object.keys(b.unidades).length

  const accion = (() => {
    if (b.paso === 1) return { texto: 'Continuar', listo: b.especialidades.length > 0, resumen: b.especialidades.length ? `${b.especialidades.length} elegidas` : 'Elige al menos una' }
    if (b.paso === 2) return { texto: 'Terminar', listo: elegidas > 0, resumen: null }
    return null
  })()

  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-5">
      {/* Barra superior */}
      <header className="sticky top-0 z-30 -mx-5 bg-fondo/80 px-5 pb-3 pt-4 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <AnimatePresence mode="wait" initial={false}>
            {b.paso > 0 && b.paso <= TOTAL ? (
              <motion.button key="atras" initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}
                onClick={() => ir(b.paso - 1)} aria-label="Atrás"
                className="grid h-10 w-10 place-items-center rounded-full bg-white shadow-tarjeta transition-colors hover:bg-white/70">
                <ArrowLeft size={18} />
              </motion.button>
            ) : (
              <motion.span key="marca" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-10 w-10 p-0.5">
                <KSimbolo className="h-full w-full" titulo="Kotiza" />
              </motion.span>
            )}
          </AnimatePresence>

          <div className="h-2 flex-1 overflow-hidden rounded-full bg-white shadow-inner">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-cian to-cian-600"
              initial={false}
              animate={{ width: `${(Math.min(b.paso, TOTAL) / TOTAL) * 100}%` }}
              transition={{ type: 'spring', stiffness: 120, damping: 20 }}
            />
          </div>

          <Link href={negocios.some(catalogoListo) ? '/inicio' : '/bienvenida'} aria-label="Salir" className="grid h-10 w-10 place-items-center rounded-full text-suave transition-colors hover:bg-white">
            <X size={18} />
          </Link>
        </div>
      </header>

      <main className="relative flex-1 pb-40 pt-4">
        {listo && (
          <AnimatePresence mode="wait" custom={dir} initial={false}>
            <motion.div
              key={b.paso}
              custom={dir}
              variants={transicion}
              initial="entrar"
              animate="centro"
              exit="salir"
              transition={{ type: 'spring', stiffness: 260, damping: 30, mass: 0.8 }}
            >
              {b.paso === 0 && (
                <PasoSector
                  elegido={b.sector}
                  alElegir={(slug) => {
                    actualizar((p) => ({ sector: slug, ...(p.sector !== slug ? { especialidades: [], unidades: {}, precargadoPara: null } : {}) }))
                    setTimeout(() => ir(1), 280)
                  }}
                />
              )}
              {b.paso === 1 && b.sector && (
                <PasoEspecialidades sector={b.sector} elegidas={b.especialidades} alCambiar={(especialidades) => actualizar({ especialidades })} />
              )}
              {b.paso === 2 && b.sector && (
                <PasoUnidades
                  sector={b.sector}
                  ciudad={b.ciudad || undefined}
                  especialidades={b.especialidades}
                  unidades={b.unidades}
                  precargadoPara={b.precargadoPara}
                  alCambiar={(unidades, precargadoPara) => actualizar(precargadoPara ? { unidades, precargadoPara } : { unidades })}
                />
              )}
              {b.paso === 3 && b.sector && (
                <PasoListo sector={b.sector} especialidades={b.especialidades} unidades={b.unidades} alRevisar={() => ir(2)} />
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </main>

      {/* Barra de acción */}
      <AnimatePresence>
        {accion && (
          <motion.div
            initial={{ y: 120 }} animate={{ y: 0 }} exit={{ y: 120 }}
            transition={{ type: 'spring', stiffness: 260, damping: 30 }}
            className="seguro-abajo fixed inset-x-0 bottom-0 z-40 border-t border-white/60 bg-white/80 px-5 pt-3 backdrop-blur-xl"
          >
            <div className="mx-auto flex max-w-2xl items-center gap-4">
              <div className="min-w-0 flex-1 text-sm">
                {b.paso === 2 ? (
                  <>
                    <p className="numeros font-extrabold"><Contador valor={elegidas} formato={(n) => String(Math.round(n))} duracion={0.4} /> en tu catálogo</p>
                    <p className="truncate text-xs text-suave">Toca un precio para ajustarlo</p>
                  </>
                ) : <p className="font-bold text-suave">{accion.resumen}</p>}
              </div>
              <Boton disabled={!accion.listo} brillo={accion.listo} onClick={() => ir(b.paso + 1)} className="min-w-[150px]">
                {accion.texto} <ArrowRight size={18} />
              </Boton>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
