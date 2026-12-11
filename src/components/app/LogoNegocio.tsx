'use client'
import { useBorrador, type Borrador } from '@/lib/borrador'
import { textoSobre } from '@/lib/colores'
import { cn } from '@/lib/formato'

export const iniciales = (nombre: string) =>
  (nombre.trim() ? nombre.trim().split(/\s+/).map((p) => p[0]).join('').slice(0, 2) : 'K').toUpperCase()

/** Logo del negocio (el activo, o el que se pase); si aún no lo sube, sus iniciales con su color principal. */
export function LogoNegocio({ className, texto = 'text-xs', negocio }: { className?: string; texto?: string; negocio?: Borrador }) {
  const { borrador: activo } = useBorrador()
  const b = negocio ?? activo
  if (b.marca.logo) {
    return (
      <span className={cn('grid place-items-center overflow-hidden bg-white ring-1 ring-linea', className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={b.marca.logo} alt={b.negocio ? `Logo de ${b.negocio}` : 'Logo del negocio'} className="h-[82%] w-[82%] object-contain" />
      </span>
    )
  }
  return (
    <span className={cn('grid place-items-center font-extrabold', texto, className)}
      style={{ background: `linear-gradient(135deg, ${b.marca.principal}, ${b.marca.principal}cc)`, color: textoSobre(b.marca.principal) }}>
      {iniciales(b.negocio)}
    </span>
  )
}
