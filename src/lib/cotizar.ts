/**
 * Cómo se arma la cotización que ve el cliente a partir del catálogo del
 * negocio (sus unidades constructivas con su precio):
 *
 * - SERVICIO: una opción que el cliente elige, con cantidad.
 * - COMPONENTE: las partes de un servicio mayor (p. ej. una cirugía) se
 *   juntan en una sola opción "todo incluido" por categoría.
 * - RECARGO positivo: una pregunta de sí o no ("¿Lo necesitas a domicilio?").
 * - RECARGO negativo (descuento): se aplica solo desde 3 servicios.
 * - En eventos lo que se cobra "por persona" toma el número de invitados, y se
 *   cuentan servicios distintos (100 sillas son un servicio, no 100).
 * - En turismo también cuentan las noches; el descuento de niños rebaja solo
 *   la parte de los niños, y el de grupo aplica desde 10 personas.
 *
 * Total = (subtotal + recargos fijos) × (1 + recargos en %). El cliente ve
 * un rango aproximado; el negocio confirma el precio final por chat.
 */
import type { Categoria, CotizadorPublico, EnvioCotizacion, UnidadPublica } from './api'
import { dinero } from './formato'
import { urlFoto } from './fotos'

export interface Opcion {
  id: string
  nombre: string
  resumen: string
  unidad: string
  categoria: string
  precio: number
  /** Direcciones de su foto, si el negocio le puso una */
  foto?: { mini: string; grande: string }
  /** Si es un paquete de componentes, sus partes */
  partes?: { nombre: string; precio: number }[]
}

export interface Pregunta {
  id: string
  nombre: string
  resumen: string
  modo: 'FIJO' | 'PORCENTAJE'
  valor: number
}

export interface Modelo {
  grupos: { categoria: Categoria; opciones: Opcion[] }[]
  opciones: Record<string, Opcion>
  preguntas: Pregunta[]
  descuentos: Pregunta[]
  /** Cuenta servicios distintos y no cantidades (eventos) */
  porServicio: boolean
  /** Solo en turismo: rebaja a los niños y rebaja por ir en grupo */
  ninos: Pregunta | null
  grupo: Pregunta | null
}

/** Desde cuántos servicios aplica un descuento por volumen. */
export const MINIMO_DESCUENTO = 3
/** Tope por servicio; el mismo del servidor (MAX_CANTIDAD). */
export const MAXIMO_CANTIDAD = 5000
/** Desde cuántas personas aplica el descuento de grupo (turismo). */
export const MINIMO_GRUPO = 10
/** Descuentos de turismo con regla propia (Backend: prisma/datos/turismo.ts) */
const NINOS = 'TUR-REC-009', GRUPO = 'TUR-REC-010'
export const esPorPersona = (o: Pick<Opcion, 'unidad'>) => o.unidad === 'por persona' || o.unidad === 'por persona y noche'
export const esPorNoche = (o: Pick<Opcion, 'unidad'>) => o.unidad === 'por noche' || o.unidad === 'por persona y noche'

/** Para cuántos es el evento o el viaje; 0 = no lo ha dicho */
export interface Asistentes { personas: number; noches: number; ninos: number }
/** Cuántas unidades van de una vez al elegir un servicio en eventos y turismo. */
export const cantidadPara = (o: Pick<Opcion, 'unidad'>, a: Asistentes) =>
  Math.min(MAXIMO_CANTIDAD, (esPorPersona(o) ? a.personas || 1 : 1) * (esPorNoche(o) ? a.noches || 1 : 1))

export function armarModelo(c: Pick<CotizadorPublico, 'categorias' | 'unidades' | 'sector' | 'slug'>): Modelo {
  const orden = (slug: string) => { const i = c.categorias.findIndex((x) => x.slug === slug); return i < 0 ? 99 : i }
  const catDe = (slug: string): Categoria => c.categorias.find((x) => x.slug === slug) ?? { slug, nombre: 'Otros', descripcion: '', icono: 'Circle' }

  const opciones: Opcion[] = []
  const componentes = new Map<string, UnidadPublica[]>()
  for (const u of c.unidades) {
    if (u.tipo === 'SERVICIO') opciones.push({ id: u.codigo, nombre: u.nombre, resumen: u.resumen, unidad: u.unidad, categoria: u.categoria, precio: u.precio, foto: c.slug && u.foto ? { mini: urlFoto(c.slug, u.codigo, u.foto, true), grande: urlFoto(c.slug, u.codigo, u.foto) } : undefined })
    else if (u.tipo === 'COMPONENTE') componentes.set(u.categoria, [...(componentes.get(u.categoria) ?? []), u])
  }
  for (const [cat, partes] of componentes) {
    const nombre = catDe(cat).nombre
    opciones.push({
      id: `paquete:${cat}`, nombre: `${nombre} (todo incluido)`,
      resumen: partes.map((p) => p.nombre).join(', '), unidad: partes[0].unidad, categoria: cat,
      precio: partes.reduce((t, p) => t + p.precio, 0),
      partes: partes.map((p) => ({ nombre: p.nombre, precio: p.precio })),
    })
  }

  const recargos = c.unidades.filter((u) => u.tipo === 'RECARGO')
  const aPregunta = (u: UnidadPublica): Pregunta => ({ id: u.codigo, nombre: u.nombre, resumen: u.resumen, modo: u.modo, valor: u.precio })

  const porCat = new Map<string, Opcion[]>()
  for (const o of opciones) porCat.set(o.categoria, [...(porCat.get(o.categoria) ?? []), o])
  const grupos = [...porCat.entries()].sort(([a], [b]) => orden(a) - orden(b)).map(([cat, ops]) => ({ categoria: catDe(cat), opciones: ops }))

  return {
    grupos,
    opciones: Object.fromEntries(opciones.map((o) => [o.id, o])),
    preguntas: recargos.filter((u) => u.precio > 0).map(aPregunta),
    descuentos: recargos.filter((u) => u.precio < 0 && u.codigo !== NINOS && u.codigo !== GRUPO).map(aPregunta),
    porServicio: c.sector === 'eventos' || c.sector === 'turismo',
    ninos: recargos.filter((u) => u.codigo === NINOS && u.precio < 0).map(aPregunta)[0] ?? null,
    grupo: recargos.filter((u) => u.codigo === GRUPO && u.precio < 0).map(aPregunta)[0] ?? null,
  }
}

export interface Seleccion {
  /** id de opción → cantidad */
  items: Record<string, number>
  /** ids de preguntas respondidas con "sí" */
  si: string[]
}

export const seleccionVacia = (): Seleccion => ({ items: {}, si: [] })

export interface Resultado {
  lineas: { nombre: string; cantidad: number; precio: number; total: number }[]
  ajustes: { nombre: string; valor: string; monto: number }[]
  subtotal: number
  total: number
  rango: [number, number]
  cantidad: number
}

const redondear = (n: number, paso = 1000) => Math.max(0, Math.round(n / paso) * paso)

export function calcular(m: Modelo, s: Seleccion, a?: Asistentes): Resultado {
  const elegidas = Object.entries(s.items).filter(([id, n]) => m.opciones[id] && n > 0)
  const lineas = elegidas
    .map(([id, cantidad]) => { const o = m.opciones[id]; return { nombre: esPorNoche(o) ? `${o.nombre} (${o.unidad})` : o.nombre, cantidad, precio: o.precio, total: o.precio * cantidad } })
  const subtotal = lineas.reduce((t, l) => t + l.total, 0)
  const cantidad = m.porServicio ? lineas.length : lineas.reduce((t, l) => t + l.cantidad, 0)

  const activas = [
    ...m.preguntas.filter((p) => s.si.includes(p.id)),
    ...(cantidad >= MINIMO_DESCUENTO ? m.descuentos : []),
    ...(m.grupo && (a?.personas ?? 0) >= MINIMO_GRUPO ? [m.grupo] : []),
  ]
  // La rebaja de los niños es sobre su parte de lo que se cobra por persona
  const porPersona = elegidas.reduce((t, [id, n]) => t + (esPorPersona(m.opciones[id]) ? m.opciones[id].precio * n : 0), 0)
  if (m.ninos && a?.ninos && a.personas && porPersona) {
    const parte = porPersona * Math.min(1, a.ninos / a.personas)
    activas.push({ ...m.ninos, nombre: `${m.ninos.nombre} (${a.ninos})`, modo: 'FIJO', valor: Math.round((parte * m.ninos.valor) / 100) })
  }
  const fijos = activas.filter((p) => p.modo === 'FIJO').reduce((t, p) => t + p.valor, 0)
  const pct = activas.filter((p) => p.modo === 'PORCENTAJE').reduce((t, p) => t + p.valor, 0)
  const base = subtotal + fijos
  const total = lineas.length ? Math.max(0, base * (1 + pct / 100)) : 0

  const ajustes = activas.map((p) => {
    const monto = p.modo === 'FIJO' ? p.valor : (base * p.valor) / 100
    const valor = p.modo === 'FIJO' ? `${p.valor < 0 ? '-' : '+'}${dinero(Math.abs(p.valor))}` : `${p.valor > 0 ? '+' : ''}${p.valor}%`
    return { nombre: p.nombre, valor, monto }
  })

  return {
    lineas, ajustes, subtotal, total, cantidad,
    rango: total ? [redondear(total * 0.95), Math.max(redondear(total * 1.1), redondear(total * 0.95) + 1000)] : [0, 0],
  }
}

/** Número para wa.me: solo dígitos; los celulares colombianos de 10 dígitos llevan el 57. */
export function numeroWhatsapp(n: string | null | undefined) {
  const d = (n ?? '').replace(/\D/g, '')
  if (!d) return null
  return d.length === 10 && d.startsWith('3') ? `57${d}` : d
}

export function mensajeWhatsapp(negocio: string, r: Resultado, cliente: { nombre: string; nota?: string | null }, cita?: { cuando: string; enlace: string | null; apartada?: boolean } | null) {
  const filas = [
    `Hola${negocio ? ` ${negocio}` : ''}, soy ${cliente.nombre}. Hice esta cotización:`,
    '',
    ...r.lineas.map((l) => `• ${l.cantidad > 1 ? `${l.cantidad} × ` : ''}${l.nombre}: ${dinero(l.total)}`),
    ...(r.ajustes.length ? ['', ...r.ajustes.map((a) => `• ${a.nombre}: ${a.valor}`)] : []),
    '',
    `Precio aproximado: ${dinero(r.rango[0])} a ${dinero(r.rango[1])}`,
    ...(cliente.nota ? ['', `Nota: ${cliente.nota}`] : []),
    ...(cita ? ['', cita.apartada === false ? `Quisiera una cita el ${cita.cuando} ¿Tienes disponible?` : `Pedí cita para el ${cita.cuando} ¿Me la confirmas?`] : []),
    ...(cita?.enlace ? [cita.enlace] : []),
  ]
  return filas.join('\n')
}

export const enlaceWhatsapp = (numero: string, texto: string) => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`

export function paraEnviar(r: Resultado, cliente: { nombre: string; celular: string; nota: string }): EnvioCotizacion {
  return {
    cliente: { nombre: cliente.nombre.trim(), celular: cliente.celular.trim() || null },
    items: r.lineas.map((l) => ({ nombre: l.nombre.slice(0, 120), cantidad: Math.min(MAXIMO_CANTIDAD, l.cantidad), precio: Math.round(l.precio) })),
    ajustes: r.ajustes.map((a) => ({ nombre: a.nombre.slice(0, 120), valor: a.valor.slice(0, 40) })),
    total: Math.round(r.total),
    rango: r.rango,
    nota: cliente.nota.trim().slice(0, 500) || null,
    acepta: true,
  }
}
