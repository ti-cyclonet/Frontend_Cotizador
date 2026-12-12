'use client'
import Link from 'next/link'
import { LayoutGrid, Tags } from 'lucide-react'
import { catalogoListo, useBorrador } from '@/lib/borrador'
import { claseBoton } from '@/components/ui/Boton'
import { Cabecera, Vacio } from '@/components/app/Cabecera'
import { PasoUnidades } from '@/components/empezar/PasoUnidades'

/** Precios: solo los servicios que ya están en el catálogo, para ajustar lo que cobra cada uno. */
export default function Precios() {
  const { borrador: b, listo, actualizar } = useBorrador()
  if (!listo) return null

  if (!catalogoListo(b)) {
    return (
      <>
        <Cabecera titulo="Precios" />
        <Vacio icono={<Tags size={28} />} titulo="Primero elige tus servicios"
          texto="Cuando tengas servicios en tu catálogo, aquí ajustas lo que cobras por cada uno. Kotiza te sugiere el precio de tu zona.">
          <Link href="/empezar" className={claseBoton('primario', 'h-12')}><LayoutGrid size={18} /> Elegir mis servicios</Link>
        </Vacio>
      </>
    )
  }

  return (
    <>
      <Cabecera titulo="Precios"
        texto={`Toca un servicio para cambiar su precio. Kotiza te muestra lo que cobran negocios como el tuyo${b.ciudad ? ` en ${b.ciudad}` : ''}.`} />
      <PasoUnidades
        modo="precios"
        sector={b.sector!}
        ciudad={b.ciudad || undefined}
        especialidades={b.especialidades}
        unidades={b.unidades}
        precargadoPara={b.precargadoPara}
        alCambiar={(unidades) => actualizar({ unidades })}
      />
      <p className="mt-6 text-center text-sm text-suave">
        ¿Te falta un servicio? <Link href="/catalogo" className="font-bold text-cian-700">Agrégalo en tu catálogo</Link>
      </p>
    </>
  )
}
