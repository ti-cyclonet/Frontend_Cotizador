import { FileText, House, LayoutGrid, UserRound, type LucideIcon } from 'lucide-react'

export interface ItemMenu { etiqueta: string; icono: LucideIcon; href: string }

/** Menú principal: 2 a cada lado del botón central en el celular. */
export const MENU_IZQ: ItemMenu[] = [
  { etiqueta: 'Inicio', icono: House, href: '/inicio' },
  { etiqueta: 'Cotizaciones', icono: FileText, href: '/cotizaciones' },
]
export const MENU_DER: ItemMenu[] = [
  { etiqueta: 'Catálogo', icono: LayoutGrid, href: '/catalogo' },
  { etiqueta: 'Perfil', icono: UserRound, href: '/perfil' },
]
export const MENU = [...MENU_IZQ, ...MENU_DER]

export const activo = (pathname: string, href: string) => pathname === href || pathname.startsWith(href + '/')
