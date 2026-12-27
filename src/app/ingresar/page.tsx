'use client'
import { Suspense, useEffect, useRef, useState } from 'react'
import { config } from '@/lib/config'
import { useRouter, useSearchParams } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, ArrowLeft, Building2, IdCard, KeyRound, Loader2, Mail, MailCheck, Phone, ShieldCheck, UserRound, CalendarDays } from 'lucide-react'
import { useSesion, ErrorSesion, type ContratoElegible, type DatosRegistro } from '@/lib/sesion'
import { type LegalDocKey } from '@/lib/legal'
import { BotonEnviar, Campo, Clave, claseInput, Lista, useEnvio } from '@/components/app/CamposCuenta'
import { DocumentoLegal } from '@/components/app/DocumentoLegal'
import { cn } from '@/lib/formato'
import { Logo } from '@/components/marca/Logo'
import { Boton } from '@/components/ui/Boton'

type Modo = 'ingresar' | 'registro' | 'activar' | 'enviado' | 'elegir' | 'recuperar' | 'recuperado'

export default function Ingresar() {
  return <Suspense><Pantalla /></Suspense>
}

function Pantalla() {
  const sesion = useSesion()
  const router = useRouter()
  const params = useSearchParams()
  const siguiente = seguro(params.get('siguiente'))
  const [modo, setModo] = useState<Modo>(() => { const m = params.get('modo'); return m === 'registro' || m === 'recuperar' ? m : 'ingresar' })
  const [correo, setCorreo] = useState('')
  const [aviso, setAviso] = useState<{ texto: string; tipo: 'error' | 'ok'; codigo?: string } | null>(
    // Viene de crear una contraseña nueva con el enlace del correo
    params.get('aviso') === 'clave' ? { texto: 'Tu contraseña quedó cambiada. Ingresa con la nueva.', tipo: 'ok' } : null)
  const [elegibles, setElegibles] = useState<{ contratos: ContratoElegible[]; token: string } | null>(null)
  const [doc, setDoc] = useState<LegalDocKey | null>(null)

  useEffect(() => { if (sesion.listo && sesion.conectado) router.replace(siguiente) }, [sesion.listo, sesion.conectado, router, siguiente])

  const ir = (m: Modo) => { setAviso(null); setModo(m) }
  const fallo = (e: unknown) => {
    setAviso({ texto: e instanceof Error ? e.message : 'Ocurrió un error.', tipo: 'error', codigo: e instanceof ErrorSesion ? e.codigo : undefined })
    // El aviso sale arriba y el botón del registro queda abajo: sin subir no se ve
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-10 pt-[calc(1.5rem+env(safe-area-inset-top,0px))]">
      <div className="flex items-center justify-between">
        <a href={config.landing} aria-label="Conoce Kotiza" className="grid h-10 w-10 place-items-center rounded-xl text-tinta/70 hover:bg-white"><ArrowLeft size={20} /></a>
        <span className="flex items-center gap-1.5 text-xs font-bold text-suave"><ShieldCheck size={14} className="text-cian-700" /> Cuenta CycloNet</span>
      </div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-8 flex justify-center">
        <Logo className="text-[46px]" eslogan animada />
      </motion.div>

      {(modo === 'ingresar' || modo === 'registro') && (
        <div role="tablist" className="mt-9 grid grid-cols-2 rounded-2xl border border-white bg-white/70 p-1 shadow-tarjeta">
          {(['ingresar', 'registro'] as const).map((m) => (
            <button key={m} role="tab" type="button" aria-selected={modo === m} onClick={() => ir(m)}
              className={cn('relative h-11 rounded-xl text-sm font-bold transition-colors', modo === m ? 'text-white' : 'text-tinta/60 hover:text-tinta')}>
              {modo === m && <motion.span layoutId="pestaña-ingreso" className="absolute inset-0 rounded-xl bg-tinta" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
              <span className="relative">{m === 'ingresar' ? 'Ingresar' : 'Crear cuenta'}</span>
            </button>
          ))}
        </div>
      )}

      <AnimatePresence>
        {aviso && (
          <motion.div key={aviso.texto} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div role="alert" className={cn('mt-5 flex gap-2.5 rounded-2xl p-3.5 text-sm font-semibold', aviso.tipo === 'error' ? 'bg-chispa-50 text-chispa-600' : 'bg-cian-50 text-cian-700')}>
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <span>
                {aviso.texto}
                {(aviso.codigo === 'SIN_KOTIZA' || aviso.codigo === 'CUENTA_EXISTE') && (
                  <button type="button" onClick={() => ir('activar')} className="mt-1 block font-extrabold underline underline-offset-2">Activar Kotiza en mi cuenta</button>
                )}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait" initial={false}>
        <motion.section key={modo} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }}
          transition={{ type: 'spring', stiffness: 320, damping: 32 }} className="mt-5">
          {modo === 'ingresar' && (
            <FormIngreso correo={correo} setCorreo={setCorreo} alError={fallo} alOlvidar={() => ir('recuperar')}
              alEntrar={async (c, clave) => {
                const r = await sesion.ingresar(c, clave)
                if (r.tipo === 'elegir') { setElegibles({ contratos: r.contratos, token: r.tokenSeleccion }); ir('elegir') }
              }} />
          )}
          {modo === 'registro' && (
            <FormRegistro correo={correo} setCorreo={setCorreo} alError={fallo} verDoc={setDoc}
              existeCuenta={sesion.existeCuenta}
              alCuentaExistente={() => {
                setModo('activar')
                setAviso({ texto: 'Ese correo ya tiene cuenta CycloNet. Usa tu contraseña de siempre para activar Kotiza; tus datos ya están en tu cuenta.', tipo: 'ok' })
              }}
              alRegistrar={async (d) => {
                const r = await sesion.registrar(d)
                if (r.verificar) ir('enviado')
                else { setAviso({ texto: r.mensaje || 'Listo, ya puedes ingresar.', tipo: 'ok' }); setModo('ingresar') }
              }} />
          )}
          {modo === 'activar' && (
            <FormActivar correo={correo} setCorreo={setCorreo} alError={fallo} verDoc={setDoc} volver={() => ir('ingresar')} alOlvidar={() => ir('recuperar')}
              alActivar={async (c, clave) => {
                await sesion.activar(c, clave)
                const r = await sesion.ingresar(c, clave)
                if (r.tipo === 'elegir') { setElegibles({ contratos: r.contratos, token: r.tokenSeleccion }); ir('elegir') }
              }} />
          )}
          {modo === 'recuperar' && (
            <FormRecuperar correo={correo} setCorreo={setCorreo} alError={fallo} volver={() => ir('ingresar')}
              alPedir={async (c) => { await sesion.pedirClave(c); ir('recuperado') }} />
          )}
          {modo === 'recuperado' && <EnlaceClave correo={correo} volver={() => ir('ingresar')} otroCorreo={() => ir('recuperar')} />}
          {modo === 'enviado' && <Enviado correo={correo} volver={() => ir('ingresar')} />}
          {modo === 'elegir' && elegibles && (
            <Elegir contratos={elegibles.contratos} alElegir={async (id) => {
              try { await sesion.completarIngreso(correo, id, elegibles.token) } catch (e) { fallo(e) }
            }} />
          )}
        </motion.section>
      </AnimatePresence>

      <p className="mt-auto pt-10 text-center text-xs leading-relaxed text-suave">
        Tu cuenta CycloNet es la misma de InOut, Shotra, Magenta, Kiri y FactoNet.
      </p>

      <DocumentoLegal clave={doc} alCerrar={() => setDoc(null)} />
    </main>
  )
}

/** Solo rutas internas (evita redirigir a otro sitio con ?siguiente=). */
function seguro(ruta: string | null) {
  return ruta && ruta.startsWith('/') && !ruta.startsWith('//') ? ruta : '/'
}

/* ------------------------------------------------------------------ */

interface Comun { correo: string; setCorreo: (v: string) => void; alError: (e: unknown) => void }

function FormIngreso({ correo, setCorreo, alError, alEntrar, alOlvidar }: Comun & { alEntrar: (c: string, clave: string) => Promise<void>; alOlvidar: () => void }) {
  const [clave, setClave] = useState('')
  const { cargando, enviar } = useEnvio(alError)
  return (
    <form onSubmit={enviar(() => alEntrar(correo, clave))} className="grid gap-4">
      <Campo icono={Mail} etiqueta="Correo">
        <input type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} required autoComplete="email" placeholder="tu@negocio.com" className={claseInput} />
      </Campo>
      <Clave valor={clave} setValor={setClave} />
      <BotonEnviar cargando={cargando}>Ingresar</BotonEnviar>
      <Olvido alTocar={alOlvidar} />
    </form>
  )
}

const Olvido = ({ alTocar }: { alTocar: () => void }) => (
  <button type="button" onClick={alTocar} className="mx-auto min-h-11 px-3 text-sm font-bold text-cian-700 underline-offset-4 hover:underline">¿Olvidaste tu contraseña?</button>
)

function FormRecuperar({ correo, setCorreo, alError, alPedir, volver }: Comun & { alPedir: (c: string) => Promise<void>; volver: () => void }) {
  const { cargando, enviar } = useEnvio(alError)
  return (
    <>
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-cian-50 text-cian-700"><KeyRound size={26} /></span>
      <h1 className="mt-4 text-2xl font-extrabold tracking-[-0.02em]">Recupera tu contraseña</h1>
      <p className="mt-1 text-[15px] text-suave">Escribe el correo de tu cuenta y te enviamos un enlace para crear una nueva.</p>
      <form onSubmit={enviar(() => alPedir(correo))} className="mt-6 grid gap-4">
        <Campo icono={Mail} etiqueta="Correo">
          <input type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} required autoComplete="email" placeholder="tu@negocio.com" className={claseInput} />
        </Campo>
        <BotonEnviar cargando={cargando}>Enviarme el enlace</BotonEnviar>
        <button type="button" onClick={volver} className="min-h-11 text-sm font-bold text-tinta/70">Volver</button>
      </form>
    </>
  )
}

/** Mismo mensaje exista o no la cuenta: no se revela qué correos están registrados. */
function EnlaceClave({ correo, volver, otroCorreo }: { correo: string; volver: () => void; otroCorreo: () => void }) {
  return (
    <div className="rounded-xl3 border border-white bg-white p-7 text-center shadow-tarjeta">
      <span className="mx-auto grid h-16 w-16 place-items-center rounded-[1.4rem] bg-cian-50 text-cian-700"><MailCheck size={30} /></span>
      <h1 className="mt-5 text-2xl font-extrabold tracking-[-0.02em]">Revisa tu correo</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-suave">
        Si <b className="break-words text-tinta">{correo}</b> tiene cuenta, te llega un enlace para crear tu contraseña nueva. Vence en 1 hora.
      </p>
      <p className="mt-2 text-[13px] text-suave">¿No lo ves? Mira en la carpeta de correo no deseado.</p>
      <Boton variante="suave" className="mt-6 w-full" onClick={volver}>Volver a ingresar</Boton>
      <button type="button" onClick={otroCorreo} className="mt-2 min-h-11 text-sm font-bold text-tinta/70">Usar otro correo</button>
    </div>
  )
}

function Aceptar({ valor, setValor, verDoc }: { valor: boolean; setValor: (v: boolean) => void; verDoc: (k: LegalDocKey) => void }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-white/70 p-3.5 text-[13px] leading-relaxed text-suave">
      <input type="checkbox" checked={valor} onChange={(e) => setValor(e.target.checked)} required className="mt-0.5 h-5 w-5 shrink-0 accent-[#132D46]" />
      <span>
        Acepto los <button type="button" onClick={() => verDoc('terminos')} className="font-bold text-cian-700 underline-offset-2 hover:underline">términos de Kotiza</button> y
        autorizo el <button type="button" onClick={() => verDoc('datos')} className="font-bold text-cian-700 underline-offset-2 hover:underline">tratamiento de mis datos</button> por CycloNet S.A.S.
      </span>
    </label>
  )
}

const correoValido = (c: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.trim())

/* Los mismos datos y valores que piden InOut y Magenta: la cuenta es una sola en Authoriza. */
const DOCUMENTOS: [string, string][] = [['CC', 'Cédula de ciudadanía'], ['CE', 'Cédula de extranjería'], ['PP', 'Pasaporte']]
const SEXOS: [string, string][] = [['F', 'Femenino'], ['M', 'Masculino'], ['O', 'Otro']]
const ESTADOS_CIVILES: [string, string][] = [['S', 'Soltero(a)'], ['C', 'Casado(a)'], ['U', 'Unión libre'], ['D', 'Divorciado(a)'], ['V', 'Viudo(a)']]

function FormRegistro({ correo, setCorreo, alError, alRegistrar, verDoc, existeCuenta, alCuentaExistente }: Comun & {
  verDoc: (k: LegalDocKey) => void
  existeCuenta: (correo: string) => Promise<boolean | null>
  alCuentaExistente: () => void
  alRegistrar: (d: DatosRegistro) => Promise<void>
}) {
  const [d, setD] = useState({ firstName: '', secondName: '', firstSurname: '', secondSurname: '', documentType: 'CC', documentNumber: '', phone: '', birthdate: '', gender: '', civilStatus: '' })
  const [clave, setClave] = useState('')
  const [acepta, setAcepta] = useState(false)
  const [consultando, setConsultando] = useState(false)
  const consultado = useRef('')
  const { cargando, enviar } = useEnvio(alError)
  const cambiar = (k: keyof typeof d) => (e: React.ChangeEvent<HTMLInputElement>) => setD((x) => ({ ...x, [k]: e.target.value }))
  const poner = (k: keyof typeof d) => (v: string) => setD((x) => ({ ...x, [k]: v }))
  const hoy = new Date()
  const max = new Date(hoy.getFullYear() - 18, hoy.getMonth(), hoy.getDate()).toISOString().slice(0, 10)

  /** La cuenta es una sola en Authoriza: si el correo ya existe, no se piden los datos otra vez. */
  async function revisarCorreo(): Promise<boolean> {
    const c = correo.trim().toLowerCase()
    if (!correoValido(c) || consultado.current === c) return false
    consultado.current = c
    setConsultando(true)
    const existe = await existeCuenta(c)
    setConsultando(false)
    if (existe) { alCuentaExistente(); return true }
    return false
  }

  return (
    <form onSubmit={enviar(async () => {
      if (await revisarCorreo()) return
      if (d.birthdate > max) throw new Error('Debes ser mayor de 18 años para registrarte en Kotiza.')
      // "1.144.123.456" y "1144123456" son el mismo documento
      const documento = d.documentNumber.replace(/[\s.]/g, '').toUpperCase()
      if (!(d.documentType === 'PP' ? /^[A-Z0-9-]{4,20}$/ : /^\d{4,15}$/).test(documento)) {
        throw new Error(d.documentType === 'PP' ? 'Revisa el número de tu pasaporte: solo letras y números.' : 'Revisa el número de tu cédula: solo números.')
      }
      await alRegistrar({
        ...d, documentNumber: documento, firstName: d.firstName.trim(), firstSurname: d.firstSurname.trim(),
        secondName: d.secondName.trim() || undefined, secondSurname: d.secondSurname.trim() || undefined,
        phone: d.phone.trim(), email: correo, password: clave,
      })
    })} className="grid gap-4">
      <Campo icono={Mail} etiqueta="Correo">
        <input type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} onBlur={() => { void revisarCorreo() }}
          required autoComplete="email" placeholder="tu@negocio.com" className={claseInput} />
        {consultando && <Loader2 size={18} className="shrink-0 animate-spin text-suave" aria-label="Revisando el correo" />}
      </Campo>
      <div className="grid grid-cols-2 gap-3">
        <Campo icono={UserRound} etiqueta="Primer nombre"><input value={d.firstName} onChange={cambiar('firstName')} required autoComplete="given-name" placeholder="Ana" className={claseInput} /></Campo>
        <Campo icono={UserRound} etiqueta="Segundo nombre"><input value={d.secondName} onChange={cambiar('secondName')} autoComplete="additional-name" placeholder="Opcional" className={claseInput} /></Campo>
        <Campo icono={UserRound} etiqueta="Primer apellido"><input value={d.firstSurname} onChange={cambiar('firstSurname')} required autoComplete="family-name" placeholder="Ruiz" className={claseInput} /></Campo>
        <Campo icono={UserRound} etiqueta="Segundo apellido"><input value={d.secondSurname} onChange={cambiar('secondSurname')} placeholder="Opcional" className={claseInput} /></Campo>
      </div>
      <Lista etiqueta="Tipo de documento" valor={d.documentType} setValor={poner('documentType')} opciones={DOCUMENTOS} />
      <Campo icono={IdCard} etiqueta="Número de documento"><input value={d.documentNumber} onChange={cambiar('documentNumber')} required maxLength={24} inputMode={d.documentType === 'PP' ? 'text' : 'numeric'} placeholder="1144123456" className={claseInput} /></Campo>
      <Campo icono={Phone} etiqueta="Celular"><input type="tel" inputMode="tel" value={d.phone} onChange={cambiar('phone')} required pattern="[0-9+ ]{7,15}" autoComplete="tel" placeholder="300 123 4567" className={claseInput} /></Campo>
      <Campo icono={CalendarDays} etiqueta="Fecha de nacimiento"><input type="date" value={d.birthdate} onChange={cambiar('birthdate')} required max={max} autoComplete="bday" className={claseInput} /></Campo>
      <div className="grid grid-cols-2 gap-3">
        <Lista etiqueta="Sexo" valor={d.gender} setValor={poner('gender')} opciones={SEXOS} />
        <Lista etiqueta="Estado civil" valor={d.civilStatus} setValor={poner('civilStatus')} opciones={ESTADOS_CIVILES} />
      </div>
      <Clave valor={clave} setValor={setClave} nueva />
      <Aceptar valor={acepta} setValor={setAcepta} verDoc={verDoc} />
      <BotonEnviar cargando={cargando}>Crear mi cuenta</BotonEnviar>
    </form>
  )
}

function FormActivar({ correo, setCorreo, alError, alActivar, verDoc, volver, alOlvidar }: Comun & {
  alOlvidar: () => void
  verDoc: (k: LegalDocKey) => void; volver: () => void; alActivar: (c: string, clave: string) => Promise<void>
}) {
  const [clave, setClave] = useState('')
  const [acepta, setAcepta] = useState(false)
  const { cargando, enviar } = useEnvio(alError)
  return (
    <>
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-cian-50 text-cian-700"><Building2 size={26} /></span>
      <h1 className="mt-4 text-2xl font-extrabold tracking-[-0.02em]">Activa Kotiza en tu cuenta</h1>
      <p className="mt-1 text-[15px] text-suave">Usa el correo y la contraseña que ya tienes en CycloNet.</p>
      <form onSubmit={enviar(() => alActivar(correo, clave))} className="mt-6 grid gap-4">
        <Campo icono={Mail} etiqueta="Correo"><input type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} required autoComplete="email" className={claseInput} /></Campo>
        <Clave valor={clave} setValor={setClave} />
        <Aceptar valor={acepta} setValor={setAcepta} verDoc={verDoc} />
        <BotonEnviar cargando={cargando}>Activar y entrar</BotonEnviar>
        <Olvido alTocar={alOlvidar} />
        <button type="button" onClick={volver} className="text-sm font-bold text-tinta/70">Volver</button>
      </form>
    </>
  )
}

function Enviado({ correo, volver }: { correo: string; volver: () => void }) {
  return (
    <div className="rounded-xl3 border border-white bg-white p-7 text-center shadow-tarjeta">
      <motion.span initial={{ scale: 0.5, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }}
        className="mx-auto grid h-16 w-16 place-items-center rounded-[1.4rem] bg-cian-50 text-cian-700">
        <MailCheck size={30} />
      </motion.span>
      <h1 className="mt-5 text-2xl font-extrabold tracking-[-0.02em]">Revisa tu correo</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-suave">
        Te enviamos un enlace a <b className="text-tinta">{correo}</b>. Ábrelo para activar tu cuenta y vuelve aquí a ingresar.
      </p>
      <Boton variante="suave" className="mt-6 w-full" onClick={volver}>Ya lo confirmé, ingresar</Boton>
    </div>
  )
}

function Elegir({ contratos, alElegir }: { contratos: ContratoElegible[]; alElegir: (id: string) => Promise<void> }) {
  return (
    <>
      <h1 className="text-2xl font-extrabold tracking-[-0.02em]">¿Con qué cuenta entras?</h1>
      <ul className="mt-5 grid gap-2">
        {contratos.map((c) => (
          <li key={c.contractId}>
            <button type="button" onClick={() => alElegir(c.contractId)}
              className="flex w-full items-center gap-3 rounded-2xl border border-white bg-white p-4 text-left shadow-tarjeta transition-transform hover:-translate-y-0.5">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-cian-50 text-cian-700"><Building2 size={18} /></span>
              <span><span className="block font-bold">{c.clientName}</span><span className="text-xs text-suave">{c.packageName}</span></span>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
