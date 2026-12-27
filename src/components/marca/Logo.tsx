'use client'
import { useId } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

// Props de animación para trazos SVG (pathLength no está en los tipos de HTML)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Anim = Record<string, any>
import { cn } from '@/lib/formato'

/*
 * La K de Kotiza en vector (ver D:/Cyclonet/kotiza/marca).
 * Trazos de línea + gráfica cian que pasa por dentro con una separación
 * hecha con máscara, así se ve igual sobre cualquier fondo.
 */
const TRAZOS = [
  'M38.9 132V16.1H82.4V96',                                                 // palo de arriba
  'M82.4 145V216.9H38.9V188Z',                                              // palo de abajo
  'M107.5 160 160 215.5H214.5L147 140.5 195.6 92V47.5H153L103 97.5 112 106.5', // brazos
  'M184.5 60.5 172 73',                                                     // punta del lápiz
]
const GRAFICA = 'M25.75 158.75 76.25 106.25 107.5 136.25 160 85'
const NODOS: [number, number][] = [[25.75, 158.75], [76.25, 106.25]]
const NODO_R = 13.75
const SEPARACION = 6.5

export const COLORES = { tinta: '#132D46', cian: '#08B4D6', chispa: '#FE5F38' }

interface KProps {
  /** color de las líneas de la K */
  tinta?: string
  /** grosor de línea: 11 en el ícono, 14 dentro de la palabra */
  grosor?: number
  /** dibuja la K al aparecer */
  animada?: boolean
  encuadre?: 'icono' | 'palabra'
  className?: string
  titulo?: string
}

export function KSimbolo({ tinta = COLORES.tinta, grosor = 11, animada = false, encuadre = 'icono', className, titulo }: KProps) {
  const id = 'k' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const reducir = useReducedMotion()
  // Con "reducir movimiento" el estado inicial es el mismo del servidor (si no, la K queda invisible
  // al hidratar) y salta al final sin animarse
  const ya = { duration: 0 }
  const vb = encuadre === 'icono' ? '5.5 0.5 232 232' : '10 8 222 216'

  const dibujar = (retraso: number): Anim => animada
    ? { initial: { pathLength: 0, opacity: 0 }, animate: { pathLength: 1, opacity: 1 }, transition: reducir ? ya : { pathLength: { duration: 0.9, delay: retraso, ease: [0.65, 0, 0.35, 1] as const }, opacity: { duration: 0.01, delay: retraso } } }
    : {}
  const aparecer = (retraso: number): Anim => animada
    ? { initial: { scale: 0, opacity: 0 }, animate: { scale: 1, opacity: 1 }, transition: reducir ? ya : { type: 'spring', stiffness: 420, damping: 16, delay: retraso } }
    : {}

  return (
    <svg viewBox={vb} className={className} role={titulo ? 'img' : undefined} aria-label={titulo} aria-hidden={titulo ? undefined : true}>
      <defs>
        <mask id={id} maskUnits="userSpaceOnUse" x="-50" y="-50" width="350" height="350">
          <rect x="-50" y="-50" width="350" height="350" fill="#fff" />
          <path d={GRAFICA} stroke="#000" strokeWidth={10 + 2 * SEPARACION} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          {NODOS.map(([x, y]) => <circle key={x} cx={x} cy={y} r={NODO_R + SEPARACION} fill="#000" />)}
        </mask>
      </defs>
      <g mask={`url(#${id})`} fill="none" stroke={tinta} strokeWidth={grosor} strokeLinecap="round" strokeLinejoin="round">
        {TRAZOS.map((d, i) => <motion.path key={i} d={d} {...dibujar(i * 0.12)} />)}
      </g>
      <motion.path d={GRAFICA} fill="none" stroke={COLORES.cian} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" {...dibujar(0.55)} />
      {NODOS.map(([x, y], i) => (
        <motion.circle key={x} cx={x} cy={y} r={NODO_R} fill={COLORES.cian} style={{ transformOrigin: `${x}px ${y}px`, transformBox: 'view-box' }} {...aparecer(0.7 + i * 0.12)} />
      ))}
      <motion.circle cx={216.25} cy={24.5} r={14.5} fill={COLORES.chispa} style={{ transformOrigin: '216.25px 24.5px', transformBox: 'view-box' }} {...aparecer(1.2)} />
    </svg>
  )
}

interface LogoProps {
  variante?: 'claro' | 'oscuro'
  eslogan?: boolean
  animada?: boolean
  className?: string
}

/** Logo completo: la K es la primera letra de "kotiza". El tamaño sale del font-size (className). */
export function Logo({ variante = 'claro', eslogan = false, animada = false, className }: LogoProps) {
  const oscuro = variante === 'oscuro'
  return (
    <span className={cn('inline-grid justify-items-start leading-none', className)} role="img" aria-label="Kotiza, cotizador inteligente">
      <span className={cn('whitespace-nowrap font-extrabold tracking-[-0.025em]', oscuro ? 'text-white' : 'text-tinta')} aria-hidden>
        <span className="mr-[0.015em] inline-block" style={{ width: 'calc(0.78em * 222 / 216)', height: '0.78em' }}>
          <KSimbolo encuadre="palabra" grosor={14} tinta={oscuro ? '#fff' : COLORES.tinta} animada={animada} className="block h-full w-full" />
        </span>
        otiza
      </span>
      {eslogan && (
        <span className={cn('mt-[0.16em] text-[0.17em] font-bold tracking-[0.265em]', oscuro ? 'text-[#9FB3CC]' : 'text-suave')} aria-hidden>
          COTIZADOR INTELIGENTE
        </span>
      )}
    </span>
  )
}
