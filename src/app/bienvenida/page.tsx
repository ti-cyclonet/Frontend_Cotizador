'use client'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowRight, HeartPulse, MessagesSquare, QrCode, SlidersHorizontal } from 'lucide-react'
import { Logo } from '@/components/marca/Logo'
import { Brillo, claseBoton } from '@/components/ui/Boton'
import { DemoCotizacion } from '@/components/inicio/DemoCotizacion'

const PASOS = [
  { icono: SlidersHorizontal, titulo: 'Arma tu catálogo', texto: 'Elige tus servicios y ponles precio. Te sugerimos los del mercado.' },
  { icono: QrCode, titulo: 'Comparte tu QR', texto: 'Tus clientes lo escanean y responden unas pocas preguntas.' },
  { icono: MessagesSquare, titulo: 'Cierra por chat', texto: 'Te llega la cotización y negocias el precio final ahí mismo.' },
]

const entrar = (i: number) => ({
  initial: { opacity: 0, y: 18, filter: 'blur(6px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
  transition: { duration: 0.6, delay: 0.1 + i * 0.08, ease: [0.22, 1, 0.36, 1] },
})

export default function Inicio() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-6xl flex-col px-5 sm:px-8">
      <header className="flex items-center justify-between py-5">
        <Logo className="text-[30px]" animada />
        <Link href="/inicio" className="rounded-xl px-3 py-2 text-sm font-bold text-tinta/80 transition-colors hover:bg-white hover:text-tinta">
          Entrar
        </Link>
      </header>

      <section className="grid flex-1 items-center gap-12 py-6 lg:grid-cols-[1.1fr_1fr] lg:py-12">
        <div>
          <motion.span {...entrar(0)} className="inline-flex items-center gap-2 rounded-full border border-cian/30 bg-white/70 px-3 py-1.5 text-xs font-bold text-cian-700 backdrop-blur">
            <HeartPulse size={14} /> Empezamos por el sector salud
          </motion.span>
          <motion.h1 {...entrar(1)} className="mt-5 text-[2.6rem] font-extrabold leading-[1.04] tracking-[-0.03em] sm:text-6xl">
            Tus clientes cotizan solos.
            <span className="block bg-gradient-to-r from-cian-600 to-cian bg-clip-text text-transparent">Tú cierras el trato.</span>
          </motion.h1>
          <motion.p {...entrar(2)} className="mt-5 max-w-md text-[17px] leading-relaxed text-suave">
            Crea tu cotizador en minutos. Tu cliente ve un precio aproximado, claro y sin llamadas, y tú lo ajustas conversando.
          </motion.p>
          <motion.div {...entrar(3)} className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/empezar" className={claseBoton('primario', 'w-full sm:w-auto')}>
              <Brillo /><span className="relative inline-flex items-center gap-2">Crear mi cotizador <ArrowRight size={18} /></span>
            </Link>
            <a href="#como-funciona" className={claseBoton('suave', 'w-full sm:w-auto')}>Cómo funciona</a>
          </motion.div>
          <motion.p {...entrar(4)} className="mt-4 text-xs font-medium text-suave">Gratis para empezar · Sin tarjeta</motion.p>
        </div>

        <DemoCotizacion />
      </section>

      <section id="como-funciona" className="scroll-mt-6 pb-14 pt-4">
        <div className="grid gap-3 sm:grid-cols-3">
          {PASOS.map(({ icono: I, titulo, texto }, i) => (
            <motion.div
              key={titulo}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.55, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -4 }}
              className="rounded-xl2 border border-white/80 bg-white/80 p-5 shadow-tarjeta backdrop-blur"
            >
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-tinta text-white"><I size={19} /></span>
                <span className="text-xs font-bold text-suave">Paso {i + 1}</span>
              </div>
              <h3 className="mt-4 text-lg font-extrabold tracking-tight">{titulo}</h3>
              <p className="mt-1 text-sm leading-relaxed text-suave">{texto}</p>
            </motion.div>
          ))}
        </div>
      </section>
    </main>
  )
}
