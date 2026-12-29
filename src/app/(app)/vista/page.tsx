'use client'
import { useMemo, useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { ExternalLink, Eye, LayoutGrid, Palette, RotateCcw, Sparkles } from 'lucide-react'
import { api, publicoApi, type CotizadorPublico } from '@/lib/api'
import { catalogoListo, useBorrador } from '@/lib/borrador'
import { useCuenta } from '@/lib/cuenta'
import { useFotos } from '@/lib/fotos'
import { useCarga } from '@/lib/useCarga'
import { claseBoton } from '@/components/ui/Boton'
import { Cabecera, Vacio } from '@/components/app/Cabecera'
import { CotizadorCliente } from '@/components/cotizador/CotizadorCliente'

/** Vista del cliente: el negocio prueba su cotizador tal cual lo verá quien escanee el QR. */
export default function Vista() {
  const { borrador: b, listo } = useBorrador()
  const { cuenta } = useCuenta()
  const [vez, setVez] = useState(0)
  const listoCatalogo = catalogoListo(b)
  const { datos, error, reintentar } = useCarga(
    listoCatalogo ? (s) => Promise.all([api.sector(b.sector!, s), api.unidades(b.sector!, [], s)]) : null,
    `vista-${b.sector}`,
  )

  // La agenda se guarda aparte: la página pública dice si ya reciben citas
  const { datos: publica } = useCarga(b.slug ? (s) => publicoApi.cotizador(b.slug!, s) : null, `vista-publica-${b.slug}`)

  const fotos = useFotos(b)

  const cotizador = useMemo<CotizadorPublico | null>(() => {
    if (!datos) return null
    const [sector, todas] = datos
    return {
      slug: b.slug, nombre: b.negocio, marca: b.marca, whatsapp: b.whatsapp || null, sector: b.sector!, presentacion: b.presentacion,
      categorias: sector.categorias,
      unidades: todas.filter((u) => u.codigo in b.unidades).map((u) => ({
        codigo: u.codigo, nombre: u.nombre, resumen: u.resumen, unidad: u.unidad, tipo: u.tipo, modo: u.modo, categoria: u.categoria, precio: b.unidades[u.codigo], foto: fotos?.fotos[u.codigo],
      })),
      marcaKotiza: cuenta?.plan.marcaKotiza ?? false,
      rnt: b.sector === 'turismo' ? b.presentacion.rnt || null : null,
      recibe: true,
      agenda: publica?.agenda,
    }
  }, [datos, b, cuenta, publica, fotos])

  if (!listo) return null

  if (!listoCatalogo) {
    return (
      <>
        <Cabecera titulo="Vista del cliente" />
        <Vacio icono={<Eye size={28} />} titulo="Primero arma tu catálogo" texto="Cuando elijas tus servicios y precios, aquí ves lo que verá tu cliente.">
          <Link href="/empezar" className={claseBoton('primario', 'h-12')}><LayoutGrid size={18} /> Armar mi catálogo</Link>
        </Vacio>
      </>
    )
  }

  return (
    <>
      <Cabecera titulo="Vista del cliente" texto="Pruébalo como si fueras tu cliente. Nada de lo que hagas aquí se envía." />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,380px)_1fr]">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          className="relative mx-auto w-full max-w-[380px] rounded-[2.6rem] bg-tinta-900 p-2.5 shadow-elevada">
          <div aria-hidden className="absolute left-1/2 top-2.5 z-20 h-5 w-24 -translate-x-1/2 rounded-b-2xl bg-tinta-900" />
          <div className="h-[min(720px,calc(100dvh-13rem))] min-h-[520px] overflow-y-auto overscroll-contain rounded-[2.1rem] bg-fondo [scrollbar-width:thin]">
            {cotizador ? <CotizadorCliente key={vez} datos={cotizador} modo="vista" horarios={b.slug ? (s) => publicoApi.horarios(b.slug!, s) : undefined} />
              : error ? (
                <div className="grid h-full place-items-center p-6 text-center text-sm text-suave">
                  <div>{error}<button type="button" onClick={reintentar} className="mt-3 block w-full font-bold text-cian-700">Reintentar</button></div>
                </div>
              ) : <div className="grid h-full place-items-center"><span className="h-10 w-10 animate-spin rounded-full border-4 border-cian/20 border-t-cian" /></div>}
          </div>
        </motion.div>

        <div className="grid gap-3">
          <div className="rounded-xl2 border border-white bg-white p-5 shadow-tarjeta">
            <p className="text-sm font-extrabold">Así funciona para tu cliente</p>
            <ol className="mt-3 grid gap-2.5 text-sm text-tinta/80">
              <li><b>1.</b> Elige tus servicios y la cantidad.</li>
              <li><b>2.</b> Responde sí o no a tus recargos (domicilio, urgencia…).</li>
              <li><b>3.</b> Ve un precio aproximado con el detalle.</li>
              <li><b>4.</b> Deja su nombre y te lo manda a Kotiza y a tu WhatsApp.</li>
            </ol>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Link href="/catalogo" className={claseBoton('suave', 'h-12 text-sm')}><LayoutGrid size={17} /> Precios</Link>
            <Link href="/marca" className={claseBoton('suave', 'h-12 text-sm')}><Palette size={17} /> Colores</Link>
          </div>
          <Link href="/presentacion" className={claseBoton('suave', 'h-12 text-sm')}><Sparkles size={17} /> {b.presentacion.activa ? 'Editar la presentación' : 'Agregar una presentación'}</Link>
          <button type="button" onClick={() => setVez((v) => v + 1)} className={claseBoton('fantasma', 'h-11 text-sm')}><RotateCcw size={16} /> Empezar la prueba otra vez</button>
          {b.slug && (
            <a href={`/c/${b.slug}`} target="_blank" rel="noopener noreferrer" className={claseBoton('fantasma', 'h-11 text-sm text-cian-700')}>
              <ExternalLink size={16} /> Abrir la página real
            </a>
          )}
        </div>
      </div>
    </>
  )
}
