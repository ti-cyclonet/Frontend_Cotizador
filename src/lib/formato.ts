import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export const cn = (...c: ClassValue[]) => twMerge(clsx(c))

const pesos = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })

/** $80.000 */
export const dinero = (n: number) => pesos.format(Math.round(n)).replace(/\s/g, '')

/** $80 mil · $1,2 M */
export function dineroCorto(n: number) {
  const a = Math.abs(n)
  const signo = n < 0 ? '-' : ''
  if (a >= 1_000_000) return `${signo}$${(a / 1_000_000).toFixed(a >= 10_000_000 ? 0 : 1).replace('.', ',').replace(',0', '')} M`
  if (a >= 1_000) return `${signo}$${Math.round(a / 1_000)} mil`
  return `${signo}$${a}`
}

/** Precio de una unidad según su modo: $80.000 o +25 % */
export const precioUnidad = (valor: number, modo: 'FIJO' | 'PORCENTAJE') =>
  modo === 'PORCENTAJE' ? `${valor > 0 ? '+' : ''}${valor} %` : dinero(valor)

/** Redondea a un paso amable para precios: 1.000 bajo 100 mil, 5.000 encima */
export const redondearPrecio = (n: number, modo: 'FIJO' | 'PORCENTAJE') =>
  modo === 'PORCENTAJE' ? Math.round(n) : Math.round(n / (n >= 100_000 ? 5_000 : 1_000)) * (n >= 100_000 ? 5_000 : 1_000)

/** Revisión sencilla para avisar antes de enviar; la API hace la completa */
export const correoValido = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())
