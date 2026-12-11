export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4400/api'

export interface SectorResumen {
  slug: string
  nombre: string
  descripcion: string
  icono: string
  activo: boolean
  totalUnidades: number
}

export interface Especialidad {
  slug: string
  nombre: string
  descripcion: string
  icono: string
  totalUnidades: number
}

export interface Categoria {
  slug: string
  nombre: string
  descripcion: string
  icono: string
}

export interface SectorDetalle extends Omit<SectorResumen, 'totalUnidades'> {
  referencia: {
    uvb?: { valor: number; vigencia: number; norma: string }
    manual?: string
    codificacion?: string
  } | null
  especialidades: Especialidad[]
  categorias: Categoria[]
}

export type TipoUnidad = 'SERVICIO' | 'COMPONENTE' | 'RECARGO'
export type ModoPrecio = 'FIJO' | 'PORCENTAJE'

export interface UnidadConstructiva {
  codigo: string
  cups: string | null
  nombre: string
  resumen: string
  unidad: string
  tipo: TipoUnidad
  modo: ModoPrecio
  precio: { min: number; max: number; sugerido: number }
  fuente: string
  duracionMin: number | null
  categoria: string
  especialidades: { slug: string; sugerida: boolean }[]
  sugerida: boolean
}

async function pedir<T>(ruta: string, señal?: AbortSignal): Promise<T> {
  const r = await fetch(`${API_URL}${ruta}`, { signal: señal })
  if (!r.ok) throw new Error(`No pudimos cargar ${ruta} (${r.status})`)
  return r.json() as Promise<T>
}

export const api = {
  sectores: (s?: AbortSignal) => pedir<SectorResumen[]>('/sectores', s),
  sector: (slug: string, s?: AbortSignal) => pedir<SectorDetalle>(`/sectores/${slug}`, s),
  unidades: (slug: string, especialidades: string[], s?: AbortSignal) =>
    pedir<UnidadConstructiva[]>(`/sectores/${slug}/unidades?especialidades=${encodeURIComponent(especialidades.join(','))}`, s),
}

/* ---------------- con la cuenta (token de Authoriza) ---------------- */

export class ErrorApi extends Error {
  constructor(mensaje: string, readonly status: number, readonly code?: string) { super(mensaje) }
}

async function conToken<T>(ruta: string, token: string | null, init: RequestInit = {}): Promise<T> {
  let r: Response
  try {
    r = await fetch(`${API_URL}${ruta}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(init.headers ?? {}) },
    })
  } catch {
    throw new ErrorApi('Sin conexión. Revisa tu internet.', 0)
  }
  if (r.status === 204) return null as T
  const datos = await r.json().catch(() => null)
  if (!r.ok) throw new ErrorApi(datos?.error ?? `Algo falló (${r.status})`, r.status, datos?.code)
  return datos as T
}

export type ClavePlan = 'gratis' | 'basico' | 'negocio' | 'pro'
export interface Plan {
  clave: ClavePlan; nombre: string; precioMes: number; precioAnual: number
  negocios: number; cotizacionesMes: number | null; marcaKotiza: boolean; destacado?: boolean; incluye: string[]
}
export interface Cuenta {
  plan: Plan
  prueba: { activa: boolean; inicio: string; fin: string; diasRestantes: number }
  uso: { negocios: number; cotizacionesMes: number }
  planes: Plan[]
  diasPrueba: number
  facturacion: string
}

export interface MarcaApi { logo: string | null; principal: string; acento: string }
export interface NegocioApi {
  id: string; slug: string; nombre: string; sector: string; especialidades: string[]
  unidades: Record<string, number>; marca: MarcaApi; whatsapp: string | null; creado: string; actualizado: string
}
export type DatosNegocioApi = Pick<NegocioApi, 'nombre' | 'sector' | 'especialidades' | 'unidades' | 'marca' | 'whatsapp'>

export type EstadoCotizacion = 'nueva' | 'en-chat' | 'cerrada' | 'descartada'
export interface LineaCotizacion { nombre: string; cantidad: number; precio: number }
export interface Cotizacion {
  id: string; negocioId: string; creado: string
  cliente: { nombre: string; celular: string | null }
  items: LineaCotizacion[]; ajustes: { nombre: string; valor: string }[]
  total: number; rango: [number, number]; nota: string | null; estado: EstadoCotizacion
}

export const cuentaApi = {
  cuenta: (t: string | null) => conToken<Cuenta>('/cuenta', t),
  negocios: (t: string | null) => conToken<NegocioApi[]>('/negocios', t),
  guardar: (t: string | null, id: string, d: DatosNegocioApi) => conToken<NegocioApi>(`/negocios/${id}`, t, { method: 'PUT', body: JSON.stringify(d) }),
  borrar: (t: string | null, id: string) => conToken<null>(`/negocios/${id}`, t, { method: 'DELETE' }),
  cotizaciones: (t: string | null, id: string) => conToken<Cotizacion[]>(`/negocios/${id}/cotizaciones`, t),
  estado: (t: string | null, id: string, cid: string, estado: EstadoCotizacion) =>
    conToken<Cotizacion>(`/negocios/${id}/cotizaciones/${cid}`, t, { method: 'PATCH', body: JSON.stringify({ estado }) }),
}

/* ---------------- página pública (sin cuenta) ---------------- */

export interface UnidadPublica {
  codigo: string; nombre: string; resumen: string; unidad: string
  tipo: TipoUnidad; modo: ModoPrecio; categoria: string; precio: number
}
export interface CotizadorPublico {
  slug: string | null
  nombre: string
  marca: MarcaApi
  whatsapp: string | null
  sector: string
  categorias: Categoria[]
  unidades: UnidadPublica[]
  marcaKotiza: boolean
  recibe: boolean
}
export interface EnvioCotizacion {
  cliente: { nombre: string; celular: string | null }
  items: LineaCotizacion[]; ajustes: { nombre: string; valor: string }[]
  total: number; rango: [number, number]; nota: string | null; acepta: true
}

export const publicoApi = {
  cotizador: (slug: string, s?: AbortSignal) => conToken<CotizadorPublico>(`/publico/${encodeURIComponent(slug)}`, null, { signal: s }),
  enviar: (slug: string, c: EnvioCotizacion) =>
    conToken<{ guardada: boolean; id?: string; motivo?: string }>(`/publico/${encodeURIComponent(slug)}/cotizaciones`, null, { method: 'POST', body: JSON.stringify(c) }),
}
