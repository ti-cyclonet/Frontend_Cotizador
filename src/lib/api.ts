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
  /** Lo que cobran otros negocios: Kotiza lo aprende de todos (null si aún son pocos) */
  comunidad?: Comunidad | null
  /** Precio de referencia de mercado, antes de aprender */
  referencia?: number
}

export interface Comunidad {
  sugerido: number
  desde: number
  hasta: number
  negocios: number
  alcance: 'ciudad' | 'pais'
}

const SIN_SERVIDOR = 'No pudimos conectar con Kotiza. Revisa tu internet e intenta de nuevo en un momento.'
const espera = (ms: number) => new Promise((ok) => setTimeout(ok, ms))

/** Lectura pública del catálogo. Si el servidor no responde, reintenta un par de veces antes de rendirse. */
async function pedir<T>(ruta: string, señal?: AbortSignal): Promise<T> {
  for (let intento = 0; ; intento++) {
    let r: Response | null = null
    try { r = await fetch(`${API_URL}${ruta}`, { signal: señal }) } catch (e) { if (señal?.aborted) throw e }
    if (r?.ok) return r.json() as Promise<T>
    const caido = !r || r.status >= 500
    if (caido && intento < 2 && !señal?.aborted) { await espera(800 * (intento + 1)); continue }
    throw new Error(caido ? SIN_SERVIDOR : 'No encontramos esta información.')
  }
}

export const api = {
  sectores: (s?: AbortSignal) => pedir<SectorResumen[]>('/sectores', s),
  sector: (slug: string, s?: AbortSignal) => pedir<SectorDetalle>(`/sectores/${slug}`, s),
  /** Con la ciudad, el precio sugerido es el que Kotiza aprendió de los negocios de esa ciudad */
  unidades: (slug: string, especialidades: string[], s?: AbortSignal, ciudad?: string | null) =>
    pedir<UnidadConstructiva[]>(`/sectores/${slug}/unidades?especialidades=${encodeURIComponent(especialidades.join(','))}${ciudad ? `&ciudad=${encodeURIComponent(ciudad)}` : ''}`, s),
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
    throw new ErrorApi(SIN_SERVIDOR, 0)
  }
  if (r.status === 204) return null as T
  const datos = await r.json().catch(() => null)
  if (!r.ok) throw new ErrorApi(datos?.error ?? (r.status >= 500 ? SIN_SERVIDOR : 'Algo falló. Intenta de nuevo.'), r.status, datos?.code)
  return datos as T
}

export type ClavePlan = 'gratis' | 'basico' | 'negocio' | 'pro'
export interface Plan {
  clave: ClavePlan; nombre: string; precioMes: number; precioAnual: number
  negocios: number; cotizacionesMes: number | null; marcaKotiza: boolean; destacado?: boolean; incluye: string[]
  /** Paquete en Authoriza; null = no se puede contratar ahora (o es Gratis) */
  packageId?: string | null
}
export interface Cuenta {
  plan: Plan
  prueba: { activa: boolean; inicio: string; fin: string; diasRestantes: number }
  uso: { negocios: number; cotizacionesMes: number }
  planes: Plan[]
  /** Authoriza respondió con los planes que se venden */
  planesDisponibles?: boolean
  diasPrueba: number
  facturacion: string
  /** Contrato de Kotiza en Authoriza */
  contrato?: { paquete: string | null; pagado: boolean; conexion: boolean }
}

export type EstadoFactura = 'por_pagar' | 'vence_hoy' | 'vencida' | 'suspendida' | 'en_revision' | 'pagada'
export interface Factura {
  codigo: string; estado: EstadoFactura; total: number
  emitida: string | null; vence: string | null; pagada: string | null
  periodo: { desde: string | null; hasta: string | null }; plan: string | null; url: string
}

export interface MarcaApi { logo: string | null; principal: string; acento: string }
/** Portada que ve el cliente antes de cotizar. */
export interface Presentacion {
  activa: boolean
  titulo: string
  texto: string
  /** Foto de portada (data URL reducido) */
  portada: string | null
  destacados: string[]
  direccion: string
  horario: string
  boton: string
}

export interface NegocioApi {
  id: string; slug: string; nombre: string; sector: string; ciudad: string | null; especialidades: string[]
  unidades: Record<string, number>; marca: MarcaApi; whatsapp: string | null; presentacion: Presentacion | null; creado: string; actualizado: string
}
export type DatosNegocioApi = Pick<NegocioApi, 'nombre' | 'sector' | 'ciudad' | 'especialidades' | 'unidades' | 'marca' | 'whatsapp' | 'presentacion'>

export type EstadoCotizacion = 'nueva' | 'en-chat' | 'cerrada' | 'descartada'
export interface LineaCotizacion { nombre: string; cantidad: number; precio: number }
export interface Cotizacion {
  id: string; negocioId: string; creado: string
  cliente: { nombre: string; celular: string | null }
  items: LineaCotizacion[]; ajustes: { nombre: string; valor: string }[]
  total: number; rango: [number, number]; nota: string | null; estado: EstadoCotizacion
}

export const cuentaApi = {
  cuenta: (t: string | null, fresco = false) => conToken<Cuenta>(`/cuenta${fresco ? '?fresco=1' : ''}`, t),
  /** Contrata o cambia el plan (Authoriza); la factura se paga en FactoNet */
  contratar: (t: string | null, plan: Exclude<ClavePlan, 'gratis'>, ciclo: 'mensual' | 'anual') =>
    conToken<Cuenta & { mensaje: string; pendiente: boolean; factonet: string }>('/cuenta/plan', t, { method: 'POST', body: JSON.stringify({ plan, ciclo, acepta: true }) }),
  facturas: (t: string | null) => conToken<{ disponible: boolean; facturas: Factura[]; factonet: string }>('/cuenta/facturas', t),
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
  /** Portada antes de cotizar (null: el cliente entra directo a elegir) */
  presentacion?: Presentacion | null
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
