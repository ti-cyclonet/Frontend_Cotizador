'use client'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { config } from './config'
import { consentimientos } from './legal'

/**
 * Sesión de Kotiza con la cuenta CycloNet (Authoriza). Authoriza emite el JWT
 * (rol userKotiza) y el backend de Kotiza lo valida. El token dura poco; se
 * renueva con /auth/renew antes de vencer (Authoriza aplica la duración
 * máxima de la sesión). Mismo flujo que Magenta e InOut.
 */

const CLAVE_TOKEN = 'kotiza.token'
const CLAVE_NOMBRE = 'kotiza.nombrePendiente'

interface Carga { sub: string; email?: string; rol?: string; tenantId?: string; exp?: number }

export interface ContratoElegible { contractId: string; clientName: string; packageName: string; targetApplication?: string }

export type ResultadoIngreso =
  | { tipo: 'ok' }
  | { tipo: 'elegir'; contratos: ContratoElegible[]; tokenSeleccion: string }

export type CodigoError = 'SIN_KOTIZA' | 'CUENTA_EXISTE' | 'SIN_VERIFICAR' | 'ENLACE_VENCIDO'
export class ErrorSesion extends Error {
  constructor(message: string, readonly codigo?: CodigoError) { super(message) }
}

export interface DatosRegistro {
  email: string
  password: string
  firstName: string
  secondName?: string
  firstSurname: string
  secondSurname?: string
  /** CC, CE o PP. El documento es único en CycloNet. */
  documentType: string
  documentNumber: string
  phone: string
  /** AAAA-MM-DD; Authoriza rechaza menores de 18 años. */
  birthdate: string
  /** M, F u O */
  gender: string
  /** S, C, U, D o V */
  civilStatus: string
}

interface Ctx {
  listo: boolean
  token: string | null
  correo: string
  /** id de la cuenta CycloNet (sub del token) */
  cuentaId: string | null
  conectado: boolean
  ingresar: (correo: string, clave: string) => Promise<ResultadoIngreso>
  completarIngreso: (correo: string, contratoId: string, tokenSeleccion: string) => Promise<void>
  registrar: (d: DatosRegistro) => Promise<{ mensaje: string; verificar: boolean }>
  activar: (correo: string, clave: string) => Promise<string>
  /** ¿El correo ya tiene cuenta CycloNet en Authoriza? null si no se pudo consultar. */
  existeCuenta: (correo: string) => Promise<boolean | null>
  /** Pide el enlace para crear una contraseña nueva (responde igual exista o no la cuenta) */
  pedirClave: (correo: string) => Promise<void>
  /** Fija la contraseña con el token del enlace; sirve para todas las apps CycloNet */
  cambiarClave: (tokenEnlace: string, clave: string) => Promise<void>
  salir: () => void
}

const Contexto = createContext<Ctx | null>(null)

export function SesionProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null)
  const [listo, setListo] = useState(false)
  const renovando = useRef<Promise<void> | null>(null)

  const guardar = useCallback((t: string | null) => {
    setToken(t)
    try { if (t) localStorage.setItem(CLAVE_TOKEN, t); else localStorage.removeItem(CLAVE_TOKEN) } catch { /* sin almacenamiento */ }
  }, [])

  useEffect(() => {
    let t: string | null = null
    try { t = localStorage.getItem(CLAVE_TOKEN) } catch { /* nada */ }
    const c = decodificar(t)
    if (t && c && (!c.exp || c.exp * 1000 > Date.now())) setToken(t)
    else if (t) localStorage.removeItem(CLAVE_TOKEN)
    setListo(true)
  }, [])

  const carga = useMemo(() => decodificar(token), [token])

  // Renovar 5 minutos antes de vencer; si ya venció, cerrar la sesión.
  useEffect(() => {
    if (!token || !carga?.exp) return
    const falta = carga.exp * 1000 - Date.now()
    if (falta <= 0) { guardar(null); return }
    const id = setTimeout(() => {
      if (renovando.current) return
      renovando.current = pedir<{ access_token: string }>('/auth/renew', {}, token)
        .then((r) => guardar(r.access_token))
        .catch(() => { if (Date.now() >= (carga.exp ?? 0) * 1000) guardar(null) })
        .finally(() => { renovando.current = null })
    }, Math.max(0, falta - 5 * 60_000))
    return () => clearTimeout(id)
  }, [token, carga, guardar])

  const ingresar = useCallback(async (correo: string, clave: string): Promise<ResultadoIngreso> => {
    try {
      const r = await pedir<any>('/auth/login', { email: normal(correo), password: clave, applicationName: config.aplicacion })
      if (r?.access_token) { guardar(r.access_token); return { tipo: 'ok' } }
      if (Array.isArray(r?.contracts) && r.selectionToken) {
        const contratos: ContratoElegible[] = r.contracts
        // Con un solo contrato de Kotiza no hay nada que elegir
        if (contratos.length === 1) {
          await completar(correo, contratos[0].contractId, r.selectionToken)
          return { tipo: 'ok' }
        }
        return { tipo: 'elegir', contratos, tokenSeleccion: r.selectionToken }
      }
      throw new ErrorSesion('No pudimos iniciar tu sesión. Intenta de nuevo.')
    } catch (e) { throw traducir(e, 'ingresar') }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guardar])

  async function completar(correo: string, contratoId: string, tokenSeleccion: string) {
    const r = await pedir<any>('/auth/login/complete', {
      email: normal(correo), applicationName: config.aplicacion, contractId: contratoId, selectionToken: tokenSeleccion,
    })
    if (!r?.access_token) throw new ErrorSesion('No pudimos iniciar tu sesión. Intenta de nuevo.')
    guardar(r.access_token)
  }

  const completarIngreso = useCallback(async (correo: string, contratoId: string, tokenSeleccion: string) => {
    try { await completar(correo, contratoId, tokenSeleccion) } catch (e) { throw traducir(e, 'ingresar') }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guardar])

  const registrar = useCallback(async (d: DatosRegistro) => {
    try {
      const r = await pedir<any>('/auth/register-kotiza', { ...d, email: normal(d.email), ...consentimientos() })
      try { localStorage.setItem(CLAVE_NOMBRE, `${d.firstName} ${d.firstSurname}`.trim()) } catch { /* nada */ }
      return { mensaje: String(r?.message || ''), verificar: !!r?.verificationRequired }
    } catch (e) { throw traducir(e, 'registrar') }
  }, [])

  const activar = useCallback(async (correo: string, clave: string) => {
    try {
      const r = await pedir<any>('/auth/activate-kotiza', { email: normal(correo), password: clave, ...consentimientos() })
      return String(r?.message || 'Kotiza quedó activa en tu cuenta.')
    } catch (e) { throw traducir(e, 'activar') }
  }, [])

  const existeCuenta = useCallback(async (correo: string) => {
    try {
      const r = await pedir<{ exists?: boolean }>('/auth/check-email', { email: normal(correo) })
      return typeof r?.exists === 'boolean' ? r.exists : null
    } catch {
      return null // sin respuesta: se sigue con el registro y Authoriza decide
    }
  }, [])

  const pedirClave = useCallback(async (correo: string) => {
    try { await pedir('/auth/forgot-password', { email: normal(correo), app: 'kotiza' }) } catch (e) { throw traducir(e, 'clave') }
  }, [])

  const cambiarClave = useCallback(async (tokenEnlace: string, clave: string) => {
    try { await pedir('/auth/reset-password', { token: tokenEnlace, newPassword: clave }) } catch (e) { throw traducir(e, 'clave') }
  }, [])

  const salir = useCallback(() => guardar(null), [guardar])

  const valor: Ctx = {
    listo, token, correo: carga?.email ?? '', cuentaId: carga?.sub ?? null, conectado: !!carga,
    ingresar, completarIngreso, registrar, activar, existeCuenta, pedirClave, cambiarClave, salir,
  }
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export function useSesion() {
  const c = useContext(Contexto)
  if (!c) throw new Error('useSesion va dentro de <SesionProvider>')
  return c
}

/* ------------------------------------------------------------------ */

class ErrorHttp extends Error {
  constructor(readonly estado: number, readonly cuerpo: any) { super(`HTTP ${estado}`) }
}

async function pedir<T>(ruta: string, cuerpo: unknown, token?: string | null): Promise<T> {
  let r: Response
  try {
    r = await fetch(`${config.authoriza}${ruta}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(cuerpo),
    })
  } catch {
    throw new ErrorHttp(0, null)
  }
  const datos = await r.json().catch(() => null)
  if (!r.ok) throw new ErrorHttp(r.status, datos)
  return datos as T
}

const normal = (c: string) => c.trim().toLowerCase()

function decodificar(token: string | null): Carga | null {
  if (!token) return null
  try {
    const parte = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const json = decodeURIComponent(
      atob(parte.padEnd(parte.length + ((4 - (parte.length % 4)) % 4), '='))
        .split('').map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join(''),
    )
    const p = JSON.parse(json) as Carga
    return p?.sub ? p : null
  } catch {
    return null
  }
}

/** Mensaje de Nest: string, arreglo (validación) u objeto { message }. */
function mensajeDe(cuerpo: any): string {
  const m = cuerpo?.message
  if (Array.isArray(m)) return m.join('. ')
  if (typeof m === 'string') return m
  if (m && typeof m.message === 'string') return m.message
  return ''
}

/** Traduce las respuestas de Authoriza (algunas en inglés) a mensajes claros. */
function traducir(e: unknown, accion: 'ingresar' | 'registrar' | 'activar' | 'clave'): ErrorSesion {
  if (e instanceof ErrorSesion) return e
  if (!(e instanceof ErrorHttp)) return new ErrorSesion('Ocurrió un error inesperado. Intenta de nuevo.')
  if (e.estado === 0) return new ErrorSesion('No hay conexión con CycloNet. Revisa tu internet e intenta de nuevo.')
  if (e.estado === 429) return new ErrorSesion('Hiciste demasiados intentos. Espera unos minutos e intenta de nuevo.')
  const msg = mensajeDe(e.cuerpo)
  const codigo = e.cuerpo?.message?.code ?? e.cuerpo?.code
  if (accion === 'ingresar' && e.estado === 401) {
    if (msg === 'UNAUTHORIZED') return new ErrorSesion('Tu cuenta CycloNet todavía no tiene Kotiza activa.', 'SIN_KOTIZA')
    if (msg === 'Incorrect credentials') return new ErrorSesion('Correo o contraseña incorrectos.')
    if (msg.startsWith('Inactive')) return new ErrorSesion('Tu cuenta no está activa. Si te acabas de registrar, abre el enlace que te enviamos al correo.', 'SIN_VERIFICAR')
    if (msg.startsWith('This account type')) return new ErrorSesion('Este tipo de cuenta no puede ingresar a las aplicaciones.')
    return new ErrorSesion(msg && !/^[A-Z_]+$/.test(msg) ? msg : 'No pudimos iniciar tu sesión.')
  }
  if (accion === 'clave' && /enlace no es válido/i.test(msg)) return new ErrorSesion(msg, 'ENLACE_VENCIDO')
  if (codigo === 'ACCOUNT_EXISTS') return new ErrorSesion(msg || 'Ese correo ya tiene una cuenta CycloNet.', 'CUENTA_EXISTE')
  if (e.estado >= 500) return new ErrorSesion('El servidor tuvo un problema. Intenta de nuevo en unos minutos.')
  return new ErrorSesion(msg || 'No se pudo completar la solicitud.')
}
