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
