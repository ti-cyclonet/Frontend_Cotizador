import { CalendarDays, FileText, House, LayoutGrid, Tags, UserRound, type LucideIcon } from 'lucide-react'

export interface ItemMenu { etiqueta: string; icono: LucideIcon; href: string }

/** Menú principal: 2 a cada lado del botón central en el celular. El perfil va en el logo de arriba a la izquierda. */
export const MENU_IZQ: ItemMenu[] = [
  { etiqueta: 'Inicio', icono: House, href: '/inicio' },
  { etiqueta: 'Cotizaciones', icono: FileText, href: '/cotizaciones' },
]
export const MENU_DER: ItemMenu[] = [
  { etiqueta: 'Catálogo', icono: LayoutGrid, href: '/catalogo' },
  { etiqueta: 'Precios', icono: Tags, href: '/precios' },
]
/** En el computador el menú lateral también lleva la agenda y el perfil; en el celular la agenda va en el botón central. */
export const MENU = [...MENU_IZQ, { etiqueta: 'Agenda', icono: CalendarDays, href: '/agenda' }, ...MENU_DER, { etiqueta: 'Perfil', icono: UserRound, href: '/perfil' }]

export const activo = (pathname: string, href: string) => pathname === href || pathname.startsWith(href + '/')
