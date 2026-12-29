'use client'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useSesion } from './sesion'
export type { Presentacion } from './api'
import { cuentaApi, ErrorApi, type NegocioApi, type Presentacion } from './api'

/**
 * Los negocios (cotizadores) de la cuenta. Una cuenta puede tener varios
 * según su plan; uno está activo y es el que ven el inicio, el catálogo, la
 * marca, el QR y la vista del cliente.
 *
 * Se guardan en el navegador (para trabajar sin esperar a la red) y se
 * sincronizan con el backend de Kotiza en cuanto el catálogo está listo.
 * El backend da el enlace público (slug) que abre el QR.
 */
export interface Borrador {
  paso: number
  negocio: string
  sector: string | null
  especialidades: string[]
  /** codigo → precio elegido; si no está, la unidad no se ofrece */
  unidades: Record<string, number>
  /** combinación de especialidades para la que ya se marcaron las sugeridas */
  precargadoPara: string | null
  /** Marca del negocio: logo (data URL reducido) y colores del cotizador */
  marca: Marca
  /** WhatsApp al que llegan las cotizaciones ('' si no lo ha puesto) */
  whatsapp: string
  /** Portada que ve el cliente antes de cotizar */
  presentacion: Presentacion
  /** Ciudad donde atiende ('' si no la ha puesto): con ella Kotiza sugiere los precios de su zona */
  ciudad: string
  /** Ya pasó (o saltó) las preguntas de bienvenida: entra directo al panel */
  bienvenida: boolean
  actualizado: number
}

export interface Marca {
  logo: string | null
  principal: string
  acento: string
}

export interface NegocioLocal extends Borrador {
  id: string
  /** Enlace público; null hasta la primera vez que se guarda en el servidor */
  slug: string | null
  /** `actualizado` de la última versión que quedó en el servidor */
  sincronizado: number | null
  /** Código del último error al guardar (p. ej. LIMITE_NEGOCIOS) */
  error: string | null
  /** Ya abrió o compartió su QR */
  compartido: boolean
}

interface Almacen { activo: string; orden: string[]; negocios: Record<string, NegocioLocal> }

export const marcaVacia = (): Marca => ({ logo: null, principal: '#132D46', acento: '#08B4D6' })

export const presentacionVacia = (): Presentacion => ({
  activa: false, titulo: '', texto: '', portada: null, destacados: [], direccion: '', horario: '', boton: '', rnt: '',
})

export const borradorVacio = (): Borrador => ({
  paso: 0, negocio: '', sector: null, especialidades: [], unidades: {}, precargadoPara: null, marca: marcaVacia(), presentacion: presentacionVacia(), whatsapp: '', ciudad: '', bienvenida: false, actualizado: Date.now(),
})

const nuevoId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto
  ? crypto.randomUUID()
  : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  }))

const negocioVacio = (): NegocioLocal => ({ ...borradorVacio(), id: nuevoId(), slug: null, sincronizado: null, error: null, compartido: false })

/**
 * Versión anterior: un solo borrador por dispositivo, sin dueño. Ya no se le
 * pasa a nadie (se iba a la primera cuenta que entraba, aunque fuera de otra
 * persona): se borra al cargar.
 */
const CLAVE_V1 = 'kotiza-borrador-v1'
if (typeof window !== 'undefined') { try { localStorage.removeItem(CLAVE_V1) } catch { /* sin almacenamiento */ } }
const claveCuenta = (cuentaId: string) => `kotiza-negocios-v2:${cuentaId}`

/** El negocio ya armó su catálogo (terminó el asistente). */
export const catalogoListo = (b: Borrador) => Boolean(b.sector && Object.keys(b.unidades).length)

/** Ya respondió (o saltó) la bienvenida: su lugar es el panel, donde termina el cotizador */
export const bienvenidaHecha = (b: Borrador) => Boolean(b.bienvenida || b.sector || b.negocio.trim() || catalogoListo(b))

const pendiente = (n: NegocioLocal) => catalogoListo(n) && n.sincronizado !== n.actualizado && n.error !== 'LIMITE_NEGOCIOS'
const enBlanco = (n: NegocioLocal) => !n.sector && !n.negocio && !n.slug

function normalizar(n: Partial<NegocioLocal>): NegocioLocal {
  return { ...negocioVacio(), ...n, marca: { ...marcaVacia(), ...(n.marca ?? {}) }, presentacion: { ...presentacionVacia(), ...(n.presentacion ?? {}) }, whatsapp: n.whatsapp ?? '', ciudad: n.ciudad ?? '' } as NegocioLocal
}

function unico(): Almacen {
  const n = negocioVacio()
  return { activo: n.id, orden: [n.id], negocios: { [n.id]: n } }
}

function leer(cuentaId: string): Almacen {
  try {
    const crudo = localStorage.getItem(claveCuenta(cuentaId))
    if (crudo) {
      const a = JSON.parse(crudo) as Almacen
      const negocios = Object.fromEntries(Object.entries(a.negocios ?? {}).map(([id, n]) => [id, normalizar({ ...n, id })]))
      const orden = (a.orden ?? []).filter((id) => negocios[id])
      if (orden.length) return { activo: negocios[a.activo] ? a.activo : orden[0], orden, negocios }
    }
    return unico()
  } catch {
    return unico()
  }
}

const desdeServidor = (s: NegocioApi, local?: NegocioLocal): NegocioLocal => {
  const actualizado = new Date(s.actualizado).getTime()
  return normalizar({
    ...(local ?? {}),
    id: s.id, slug: s.slug, negocio: s.nombre, sector: s.sector, especialidades: s.especialidades, unidades: s.unidades,
    marca: s.marca, presentacion: { ...presentacionVacia(), ...(s.presentacion ?? {}) }, whatsapp: s.whatsapp ?? '', ciudad: s.ciudad ?? '', paso: 3, actualizado, sincronizado: actualizado, error: null,
    precargadoPara: local?.precargadoPara ?? [...s.especialidades].sort().join(','),
  })
}

/** Lo que se guarda: textos recortados; sin nada escrito y apagada no hace falta guardarla. */
const limpiarPresentacion = (p: Presentacion): Presentacion | null => {
  const l: Presentacion = {
    activa: p.activa, titulo: p.titulo.trim().slice(0, 80), texto: p.texto.trim().slice(0, 500), portada: p.portada,
    destacados: p.destacados.map((d) => d.trim().slice(0, 60)).filter(Boolean).slice(0, 4),
    direccion: p.direccion.trim().slice(0, 120), horario: p.horario.trim().slice(0, 120), boton: p.boton.trim().slice(0, 30),
    rnt: (p.rnt ?? '').replace(/\D/g, '').slice(0, 20),
  }
  const vacia = !l.titulo && !l.texto && !l.portada && !l.destacados.length && !l.direccion && !l.horario && !l.boton && !l.rnt
  return !l.activa && vacia ? null : l
}

const aServidor = (n: NegocioLocal) => ({
  nombre: n.negocio.trim().slice(0, 60), sector: n.sector!, especialidades: n.especialidades, unidades: n.unidades,
  marca: n.marca, presentacion: limpiarPresentacion(n.presentacion), whatsapp: n.whatsapp.trim() || null, ciudad: n.ciudad.trim().slice(0, 60) || null,
})

type Cambio = Partial<Borrador> | ((b: Borrador) => Partial<Borrador>)

interface Ctx {
  /** El negocio activo */
  borrador: NegocioLocal
  listo: boolean
  actualizar: (c: Cambio) => void
  /** Borra el negocio activo (también en el servidor) y deja uno nuevo en blanco */
  reiniciar: () => Promise<void>
  negocios: NegocioLocal[]
  cambiar: (id: string) => void
  /** Crea un negocio en blanco, lo deja activo y devuelve su id */
  crear: () => string
  borrar: (id: string) => Promise<void>
  /** Marca datos que no cambian el catálogo (no lo vuelve a subir) */
  marcar: (id: string, c: Partial<Pick<NegocioLocal, 'compartido'>>) => void
  /** Sube ya el negocio activo y devuelve el resultado (con su slug) */
  guardarAhora: () => Promise<NegocioLocal>
  sincronizando: boolean
  /** Ya se consultó el servidor al entrar (o no hubo red) */
  remotoListo: boolean
}

const Contexto = createContext<Ctx | null>(null)

export function BorradorProvider({ children }: { children: React.ReactNode }) {
  const sesion = useSesion()
  const { cuentaId, token } = sesion
  const [a, setA] = useState<Almacen | null>(null)
  const [sincronizando, setSincronizando] = useState(false)
  const [remotoListo, setRemotoListo] = useState(false)
  const ref = useRef<Almacen | null>(null)
  ref.current = a

  // Cargar los de la cuenta que entró (o vaciar al salir)
  useEffect(() => {
    if (!sesion.listo) return
    if (!cuentaId) { setA(null); return }
    setA(leer(cuentaId))
    const alGuardar = (e: StorageEvent) => { if (e.key === claveCuenta(cuentaId)) setA(leer(cuentaId)) }
    window.addEventListener('storage', alGuardar)
    return () => window.removeEventListener('storage', alGuardar)
  }, [sesion.listo, cuentaId])

  // Persistir
  useEffect(() => {
    if (!a || !cuentaId) return
    try { localStorage.setItem(claveCuenta(cuentaId), JSON.stringify(a)) } catch { /* sin espacio: seguimos en memoria */ }
  }, [a, cuentaId])

  // Traer lo que está en el servidor (otro dispositivo, o después de borrar el navegador)
  useEffect(() => {
    if (!cuentaId || !token) return
    let vivo = true
    setRemotoListo(false)
    cuentaApi.negocios(token).then((lista) => {
      if (!vivo || !lista.length) return
      setA((prev) => {
        if (!prev) return prev
        const negocios = { ...prev.negocios }
        let orden = [...prev.orden]
        // Un negocio en blanco que nunca se guardó sobra si la cuenta ya tiene negocios
        const sobrantes = orden.filter((id) => enBlanco(negocios[id]))
        for (const s of lista) {
          const local = negocios[s.id]
          const t = new Date(s.actualizado).getTime()
          if (!local) { negocios[s.id] = desdeServidor(s); orden.push(s.id) }
          else if (t > local.actualizado) negocios[s.id] = desdeServidor(s, local)
          else if (!local.slug) negocios[s.id] = { ...local, slug: s.slug }
        }
        for (const id of sobrantes) { delete negocios[id]; orden = orden.filter((x) => x !== id) }
        if (!orden.length) return prev
        return { activo: negocios[prev.activo] ? prev.activo : orden[0], orden, negocios }
      })
    }).catch(() => { /* sin red: se trabaja con lo local */ })
      .finally(() => { if (vivo) setRemotoListo(true) })
    return () => { vivo = false }
  }, [cuentaId, token])

  const subir = useCallback(async (id: string): Promise<NegocioLocal> => {
    const n = ref.current?.negocios[id]
    if (!n) throw new Error('Negocio no encontrado')
    if (!catalogoListo(n)) throw new ErrorApi('Primero arma tu catálogo', 400, 'SIN_CATALOGO')
    const enviado = n.actualizado
    try {
      const s = await cuentaApi.guardar(token, id, aServidor(n))
      setA((prev) => prev?.negocios[id]
        ? { ...prev, negocios: { ...prev.negocios, [id]: { ...prev.negocios[id], slug: s.slug, sincronizado: enviado, error: null } } }
        : prev)
      return { ...n, slug: s.slug, sincronizado: enviado, error: null }
    } catch (e) {
      if (e instanceof ErrorApi && e.code) {
        const code = e.code
        setA((prev) => prev?.negocios[id] ? { ...prev, negocios: { ...prev.negocios, [id]: { ...prev.negocios[id], error: code } } } : prev)
      }
      throw e
    }
  }, [token])

  // Subir los cambios con una pausa corta (mientras escribe no se manda nada)
  useEffect(() => {
    if (!a || !token) return
    const ids = a.orden.filter((id) => pendiente(a.negocios[id]))
    if (!ids.length) return
    const t = setTimeout(async () => {
      setSincronizando(true)
      for (const id of ids) { try { await subir(id) } catch { /* se reintenta con el siguiente cambio */ } }
      setSincronizando(false)
    }, 1500)
    return () => clearTimeout(t)
  }, [a, token, subir])

  const actualizar = useCallback((cambio: Cambio) => {
    setA((prev) => {
      if (!prev) return prev
      const n = prev.negocios[prev.activo]
      const parcial = typeof cambio === 'function' ? cambio(n) : cambio
      const next = { ...n, ...parcial, actualizado: Date.now(), error: n.error === 'LIMITE_NEGOCIOS' ? n.error : null }
      return { ...prev, negocios: { ...prev.negocios, [prev.activo]: next } }
    })
  }, [])

  const marcar = useCallback((id: string, c: Partial<Pick<NegocioLocal, 'compartido'>>) => {
    setA((prev) => prev?.negocios[id] ? { ...prev, negocios: { ...prev.negocios, [id]: { ...prev.negocios[id], ...c } } } : prev)
  }, [])

  const cambiar = useCallback((id: string) => {
    setA((prev) => (prev?.negocios[id] ? { ...prev, activo: id } : prev))
  }, [])

  const crear = useCallback(() => {
    const n = negocioVacio()
    setA((prev) => {
      if (!prev) return prev
      // No acumular negocios en blanco
      const negocios = { ...prev.negocios }
      const orden = prev.orden.filter((id) => !enBlanco(negocios[id]) || (delete negocios[id], false))
      return { activo: n.id, orden: [...orden, n.id], negocios: { ...negocios, [n.id]: n } }
    })
    return n.id
  }, [])

  const quitar = useCallback((id: string, reemplazo?: NegocioLocal) => {
    setA((prev) => {
      if (!prev) return prev
      const negocios = { ...prev.negocios }
      delete negocios[id]
      let orden = prev.orden.filter((x) => x !== id)
      if (reemplazo) { negocios[reemplazo.id] = reemplazo; orden = [...orden, reemplazo.id] }
      if (!orden.length) { const v = negocioVacio(); negocios[v.id] = v; orden = [v.id] }
      // Si estaba en el tope del plan, otro negocio puede subirse ahora
      for (const x of orden) if (negocios[x].error === 'LIMITE_NEGOCIOS') negocios[x] = { ...negocios[x], error: null }
      const activo = reemplazo ? reemplazo.id : prev.activo === id ? orden[0] : prev.activo
      return { activo, orden, negocios }
    })
  }, [])

  const borrar = useCallback(async (id: string) => {
    if (ref.current?.negocios[id]?.slug) await cuentaApi.borrar(token, id)
    quitar(id)
  }, [token, quitar])

  const reiniciar = useCallback(async () => {
    const id = ref.current?.activo
    if (!id) return
    if (ref.current?.negocios[id]?.slug) await cuentaApi.borrar(token, id)
    quitar(id, negocioVacio())
  }, [token, quitar])

  const guardarAhora = useCallback(async () => {
    const id = ref.current?.activo
    if (!id) throw new Error('Sin negocio')
    const n = ref.current!.negocios[id]
    if (n.slug && n.sincronizado === n.actualizado) return n
    return subir(id)
  }, [subir])

  const valor = useMemo<Ctx>(() => ({
    borrador: a ? a.negocios[a.activo] : VACIO,
    listo: !!a,
    actualizar, reiniciar, cambiar, crear, borrar, marcar, guardarAhora, sincronizando, remotoListo,
    negocios: a ? a.orden.map((id) => a.negocios[id]) : [],
  }), [a, actualizar, reiniciar, cambiar, crear, borrar, marcar, guardarAhora, sincronizando, remotoListo])

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

const VACIO = negocioVacio()

export function useBorrador() {
  const c = useContext(Contexto)
  if (!c) throw new Error('useBorrador va dentro de <BorradorProvider>')
  return c
}
