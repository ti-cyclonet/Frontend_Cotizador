'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowLeft, ArrowRight, CalendarDays, Check, CircleCheck, Clock, Download, Hand, House, Info, MapPin, Maximize2, Minus, Plus, Search, Send, ShieldCheck } from 'lucide-react'
import { ErrorApi, type CotizadorPublico, type EnvioCotizacion, type Horarios, type RespuestaEnvio, type ServicioElegido } from '@/lib/api'
import { cuando, diaLargo, enlaceCita, horaBonita, hoyCo } from '@/lib/agenda'
import { armarModelo, calcular, cantidadPara, enlaceWhatsapp, esPorNoche, esPorPersona, MAXIMO_CANTIDAD, mensajeWhatsapp, MINIMO_DESCUENTO, MINIMO_GRUPO, numeroWhatsapp, paraEnviar, seleccionVacia, type Asistentes, type Opcion, type Seleccion } from '@/lib/cotizar'
import { textoSobre } from '@/lib/colores'
import { cn, correoValido, dinero, dineroCorto } from '@/lib/formato'
import { Icono } from '@/components/ui/Icono'
import { Hoja } from '@/components/ui/Hoja'
import { Contador } from '@/components/ui/Contador'
import { SelectorHora, type Momento } from '@/components/agenda/SelectorHora'

type Paso = 'portada' | 'servicios' | 'preguntas' | 'resultado' | 'cita' | 'contacto' | 'enviado' | 'cerrado'

const hoy = () => new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())
const celularValido = (v: string) => { const d = v.replace(/\D/g, ''); return d.length >= 7 && d.length <= 15 }

/**
 * Lo que ve el cliente del negocio al escanear el QR: la portada del negocio
 * (si la encendió), elige servicios,
 * responde unas preguntas y ve su precio aproximado sin dar ningún dato.
 * Luego decide: pedir cita (si el negocio la recibe), enviar su solicitud (nombre, celular y autorización), guardar
 * o compartir el precio como imagen, o salir. Mientras no envíe, no se guarda
 * nada. En modo "vista" el negocio lo prueba tal cual, sin enviar nada.
 */
export function CotizadorCliente({ datos, modo = 'publico', alEnviar, horarios }: {
  datos: CotizadorPublico
  modo?: 'publico' | 'vista'
  alEnviar?: (c: EnvioCotizacion) => Promise<RespuestaEnvio>
  /** Horas libres para lo que eligió; sin esto no se ofrece cita */
  horarios?: (s: ServicioElegido[]) => Promise<Horarios>
}) {
  const modelo = useMemo(() => armarModelo(datos), [datos])
  const presentacion = datos.presentacion?.activa ? datos.presentacion : null
  const [paso, setPaso] = useState<Paso>(presentacion ? 'portada' : 'servicios')
  const [sel, setSel] = useState<Seleccion>(seleccionVacia)
  /** Servicio cuya foto se está viendo en grande */
  const [ampliada, setAmpliada] = useState<Opcion | null>(null)
  const [filtro, setFiltro] = useState<string | null>(null)
  const [busqueda, setBusqueda] = useState('')
  const [cliente, setCliente] = useState({ nombre: '', celular: '', correo: '', direccion: '', nota: '' })
  const [acepta, setAcepta] = useState(false)
  /** Solo en eventos y turismo: para cuándo, cuántas personas y cuántas noches */
  const [evento, setEvento] = useState({ fecha: '', personas: 0, noches: 0, ninos: 0 })
  const [falta, setFalta] = useState<'personas' | 'noches' | null>(null)
  const campos = useRef<HTMLDivElement>(null)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  /** Hora que eligió; null = solo envía la cotización */
  const [momento, setMomento] = useState<Momento | null>(null)
  const correoMal = !!momento && !!cliente.correo.trim() && !correoValido(cliente.correo)
  /** El técnico va hasta donde el cliente: con la cita se pide la dirección */
  const conDireccion = !!momento && datos.sector === 'mantenimiento'
  const faltaDireccion = conDireccion && !!datos.pideDireccion && cliente.direccion.trim().length < 5
  const [cita, setCita] = useState<RespuestaEnvio['cita'] | null>(null)
  /** Lo que respondió el servidor al enviar; null = aún no se envía */
  const [guardada, setGuardada] = useState<boolean | null>(null)
  const raiz = useRef<HTMLDivElement>(null)
  const primera = useRef(true)
  /** Quien pidió menos movimiento en su celular ve todo quieto */
  const quieto = useReducedMotion() ?? false

  // Cada paso empieza arriba (dentro del marco del celular en la vista, o en la página)
  useEffect(() => {
    if (primera.current) { primera.current = false; return }
    const p = raiz.current?.parentElement
    if (p && p.scrollHeight > p.clientHeight + 1) p.scrollTo({ top: 0, behavior: 'smooth' })
    else window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [paso])

  const r = calcular(modelo, sel, evento)
  const { principal, acento } = datos.marca
  const sobrePrincipal = textoSobre(principal)
  const nombre = datos.nombre || 'El negocio'
  const wa = numeroWhatsapp(datos.whatsapp)
  /**
   * El negocio agotó las cotizaciones de su plan este mes: no se guarda nada, así que
   * solo le llega si el cliente se la manda por WhatsApp. Al cliente no se le dice por qué.
   */
  const sinCupo = modo === 'publico' && (guardada === null ? !datos.recibe : !guardada)
  /** Ni Kotiza ni WhatsApp: no se piden datos, solo se ofrece guardar el precio */
  const sinCanal = sinCupo && !wa
  const conCita = !!datos.agenda && !!horarios && !sinCupo
  const elegidos: ServicioElegido[] = Object.entries(sel.items).filter(([id, n]) => modelo.opciones[id] && n > 0).map(([id, cantidad]) => ({ id, cantidad }))
  const totalOpciones = Object.keys(modelo.opciones).length

  const esEvento = datos.sector === 'eventos', esViaje = datos.sector === 'turismo'
  const conAsistentes = esEvento || esViaje
  const conNoches = esViaje && Object.values(modelo.opciones).some(esPorNoche)
  const poner = (id: string, cantidad: number) => setSel((s) => {
    const n = Math.max(0, Math.min(MAXIMO_CANTIDAD, cantidad))
    const items = { ...s.items }
    if (n) items[id] = n; else delete items[id]
    return { ...s, items }
  })
  /** Lo que se cobra por persona o por noche arranca con lo que ya dijo */
  const alternarOpcion = (o: Opcion) => poner(o.id, sel.items[o.id] ? 0 : conAsistentes ? cantidadPara(o, evento) : 1)
  const ponerAsistentes = (x: Partial<Asistentes>) => {
    const e = { ...evento, ...x }
    setEvento({ ...e, ninos: Math.min(e.ninos, e.personas || e.ninos) })
    if (falta && e[falta]) setFalta(null)
    if (!x.personas && !x.noches) return
    // Solo cambia lo que depende de ese dato: lo demás puede tener una cantidad puesta a mano
    const depende = (o: Opcion) => (!!x.personas && esPorPersona(o)) || (!!x.noches && esPorNoche(o))
    setSel((s) => ({ ...s, items: Object.fromEntries(Object.entries(s.items).map(([id, n]) => [id, modelo.opciones[id] && depende(modelo.opciones[id]) ? cantidadPara(modelo.opciones[id], e) : n])) }))
  }
  const alternar = (id: string) => setSel((s) => ({ ...s, si: s.si.includes(id) ? s.si.filter((x) => x !== id) : [...s.si, id] }))

  const q = busqueda.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  const grupos = modelo.grupos
    .filter((g) => !filtro || g.categoria.slug === filtro)
    .map((g) => ({ ...g, opciones: g.opciones.filter((o) => !q || `${o.nombre} ${o.resumen}`.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(q)) }))
    .filter((g) => g.opciones.length)

  const siguiente = () => {
    // Sin las personas o las noches, el precio saldría para uno solo
    if (paso === 'servicios' && conAsistentes) {
      const elige = (f: (o: Opcion) => boolean) => Object.keys(sel.items).some((id) => modelo.opciones[id] && f(modelo.opciones[id]))
      const f = !evento.personas && elige(esPorPersona) ? 'personas' : conNoches && !evento.noches && elige(esPorNoche) ? 'noches' : null
      if (f) {
        setFalta(f)
        const campo = campos.current?.querySelector<HTMLInputElement>(`[name=${f}]`)
        campo?.focus()
        campo?.scrollIntoView({ block: 'center' })
        return
      }
    }
    if (paso === 'servicios') setPaso(modelo.preguntas.length ? 'preguntas' : 'resultado')
    else if (paso === 'preguntas') setPaso('resultado')
    else if (paso === 'resultado' && sinCanal) void guardarPrecio()
    else if (paso === 'resultado') setPaso(conCita ? 'cita' : 'contacto')
    else if (paso === 'cita') setPaso('contacto')
  }
  const atras = () => {
    if (paso === 'preguntas') setPaso('servicios')
    else if (paso === 'resultado') setPaso(modelo.preguntas.length ? 'preguntas' : 'servicios')
    else if (paso === 'cita') { setMomento(null); setPaso('resultado') }
    else if (paso === 'contacto') setPaso(momento ? 'cita' : 'resultado')
  }

  const textoCita = momento ? `${diaLargo(momento.fecha)} a las ${horaBonita(momento.hora)}` : null
  // La fecha y los invitados viajan en la nota: le llegan al negocio en la cotización y por WhatsApp
  const datosEvento = conAsistentes ? [
    evento.fecha && `${esViaje ? 'Viaje' : 'Evento'}: ${fechaEvento(evento.fecha)}`,
    evento.personas && `Personas: ${evento.personas}${evento.ninos ? ` (${evento.ninos} ${evento.ninos === 1 ? 'niño' : 'niños'})` : ''}`,
    conNoches && evento.noches && `Noches: ${evento.noches}`,
  ].filter(Boolean).join(' · ') : ''
  const conEvento = { ...cliente, nota: [datosEvento, cliente.nota.trim()].filter(Boolean).join('\n') }
  const mensaje = mensajeWhatsapp(datos.nombre, r, conEvento, textoCita ? { cuando: textoCita, enlace: cita ? enlaceCita(cita.clave) : null, apartada: !sinCupo } : null)

  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    if (cliente.nombre.trim().length < 2 || !celularValido(cliente.celular) || correoMal || faltaDireccion || !acepta) return
    setError(null)
    if (modo === 'vista' || !alEnviar) { setPaso('enviado'); return }
    setEnviando(true)
    try {
      const res = await alEnviar({ ...paraEnviar(r, conEvento), ...(momento ? { cita: { ...momento, servicios: elegidos, correo: cliente.correo.trim() || null, direccion: (conDireccion && cliente.direccion.trim()) || null } } : {}) })
      setCita(res.cita ?? null)
      setGuardada(res.guardada)
      setPaso('enviado')
    } catch (err) {
      // Otro cliente tomó la hora mientras escribía: vuelve a elegir sin perder sus datos
      if (err instanceof ErrorApi && (err.code === 'HORA_OCUPADA' || err.code === 'SIN_AGENDA')) {
        setMomento(null)
        setPaso(err.code === 'HORA_OCUPADA' ? 'cita' : 'contacto')
      }
      setError(err instanceof Error ? err.message : 'No pudimos enviar tu cotización. Intenta de nuevo.')
    } finally {
      setEnviando(false)
    }
  }

  /** Imagen con el precio para guardarla o compartirla. No se envía nada al negocio. */
  async function guardarPrecio() {
    setGuardando(true)
    try {
      const url = dibujarPrecio({ nombre, principal, acento, rango: r.rango, lineas: r.lineas.map((l) => `${l.cantidad > 1 ? `${l.cantidad} × ` : ''}${l.nombre}`), fecha: hoy(), rnt: datos.rnt })
      const archivo = new File([await (await fetch(url)).blob()], `precio-${nombre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.png`, { type: 'image/png' })
      if (navigator.canShare?.({ files: [archivo] })) {
        try { await navigator.share({ files: [archivo], title: `Mi cotización con ${nombre}` }); return } catch { /* canceló: se descarga */ }
      }
      const a = document.createElement('a'); a.href = url; a.download = archivo.name; a.click()
    } finally { setGuardando(false) }
  }

  const botonPrincipal = 'flex h-13 min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl px-5 text-[15px] font-bold shadow-elevada transition-[transform,opacity] active:scale-[0.98] disabled:opacity-40'

  if (paso === 'portada' && presentacion) {
    return (
      <div ref={raiz} className="flex min-h-full flex-1 flex-col bg-fondo text-tinta">
        <Portada datos={datos} p={presentacion} alEmpezar={() => setPaso('servicios')} />
        {datos.rnt && <Rnt n={datos.rnt} />}
      {datos.marcaKotiza && <HechoConKotiza />}
      </div>
    )
  }

  return (
    <div ref={raiz} className="flex min-h-full flex-1 flex-col bg-fondo text-tinta">
      {/* Encabezado con la marca del negocio */}
      <header className="relative overflow-hidden px-5 pb-6 pt-6" style={{ background: `linear-gradient(140deg, ${principal}, ${principal}e6)`, color: sobrePrincipal }}>
        <motion.div aria-hidden className="absolute -right-12 -top-14 h-44 w-44 rounded-full opacity-30 blur-2xl" style={{ background: acento }}
          animate={quieto ? undefined : { x: [0, -22, 8, 0], y: [0, 16, -6, 0], scale: [1, 1.15, 0.95, 1] }} transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }} />
        <motion.div aria-hidden className="absolute -bottom-20 left-2 h-36 w-36 rounded-full opacity-20 blur-2xl" style={{ background: acento }}
          animate={quieto ? undefined : { x: [0, 26, -10, 0], y: [0, -12, 8, 0] }} transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }} />
        <div className="relative flex items-center gap-3">
          <motion.div initial={quieto ? false : { scale: 0.5, rotate: -10, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 320, damping: 15 }}>
          {datos.marca.logo ? (
            <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-2xl bg-white shadow-tarjeta">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={datos.marca.logo} alt={`Logo de ${nombre}`} className="h-[82%] w-[82%] object-contain" />
            </span>
          ) : (
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-lg font-extrabold" style={{ background: acento, color: textoSobre(acento) }}>
              {nombre.trim().split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase()}
            </span>
          )}
          </motion.div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-extrabold leading-tight">{nombre}</p>
            <p className="text-sm opacity-75">Cotiza en un minuto, sin compromiso</p>
          </div>
          {presentacion && paso === 'servicios' && (
            <button type="button" onClick={() => setPaso('portada')} aria-label={`Volver a la presentación de ${nombre}`} title="Volver al inicio"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full transition-colors" style={{ background: `${sobrePrincipal}1f` }}>
              <House size={18} />
            </button>
          )}
        </div>
        {paso !== 'enviado' && paso !== 'cerrado' && (
          <div className="relative mt-5 flex gap-1.5" aria-hidden>
            {(['servicios', ...(modelo.preguntas.length ? ['preguntas'] : []), 'resultado', ...(paso === 'cita' || momento ? ['cita'] : []), 'contacto'] as Paso[]).map((p, i, todos) => (
              <span key={p} className="h-1.5 flex-1 overflow-hidden rounded-full" style={{ background: `${sobrePrincipal}33` }}>
                <motion.span className="block h-full rounded-full" style={{ background: sobrePrincipal }}
                  initial={false} animate={{ width: todos.indexOf(paso) >= i ? '100%' : '0%' }} transition={{ duration: 0.35 }} />
              </span>
            ))}
          </div>
        )}
      </header>

      <div className="flex-1 px-5 pb-6 pt-5">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={paso} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ type: 'spring', stiffness: 320, damping: 30 }}>
            {paso === 'servicios' && (
              <>
                <h2 className="text-xl font-extrabold">¿Qué necesitas?</h2>
                <p className="mt-1 text-sm text-suave">Elige uno o varios. Puedes cambiar la cantidad.</p>

                {conAsistentes && (
                  <div ref={campos} className={cn('mt-4 rounded-2xl border bg-white p-4', falta ? 'border-chispa' : 'border-linea')}>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="block min-w-0">
                        <span className="text-xs font-bold text-suave">{esViaje ? 'Fecha del viaje' : 'Fecha del evento'}</span>
                        <input type="date" value={evento.fecha} min={hoyCo()} onChange={(e) => setEvento((x) => ({ ...x, fecha: e.target.value }))}
                          className="mt-1.5 h-11 w-full min-w-0 rounded-xl border border-linea bg-white px-3 text-[15px] font-semibold outline-none focus:border-tinta/30" />
                      </label>
                      <Numero nombre="personas" etiqueta="¿Cuántas personas?" ejemplo={esViaje ? 'Ej. 4' : 'Ej. 80'} valor={evento.personas} mal={falta === 'personas'} alCambiar={(personas) => ponerAsistentes({ personas })} />
                      {conNoches && <Numero nombre="noches" etiqueta="¿Cuántas noches?" ejemplo="Ej. 2" max={90} valor={evento.noches} mal={falta === 'noches'} alCambiar={(noches) => ponerAsistentes({ noches })} />}
                      {modelo.ninos && <Numero nombre="ninos" etiqueta="¿Cuántos son niños?" ejemplo="De 3 a 11 años" max={evento.personas || MAXIMO_CANTIDAD} valor={evento.ninos} alCambiar={(ninos) => ponerAsistentes({ ninos })} />}
                    </div>
                    {falta
                      ? <p role="alert" className="mt-2.5 text-[13px] font-semibold text-chispa-600">Dinos cuántas {falta === 'personas' ? 'personas van' : 'noches te quedas'} para calcular el precio.</p>
                      : <p className="mt-2.5 text-[13px] text-suave">Si aún no tienes la fecha, déjala en blanco.</p>}
                  </div>
                )}

                {totalOpciones > 8 && (
                  <label className="mt-4 flex h-11 items-center gap-2 rounded-2xl border border-linea bg-white px-3.5 focus-within:border-tinta/30">
                    <Search size={17} className="text-suave" />
                    <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar" aria-label="Buscar servicio"
                      className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-suave/70" />
                  </label>
                )}
                {modelo.grupos.length > 1 && (
                  <div className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
                    {[{ slug: null as string | null, nombre: 'Todo' }, ...modelo.grupos.map((g) => ({ slug: g.categoria.slug as string | null, nombre: g.categoria.nombre }))].map((c) => {
                      const on = filtro === c.slug
                      return (
                        <button key={c.slug ?? 'todo'} type="button" onClick={() => setFiltro(c.slug)}
                          className={cn('h-9 shrink-0 rounded-full border px-3.5 text-sm font-bold transition-colors', on ? 'border-transparent' : 'border-linea bg-white text-tinta/70')}
                          style={on ? { background: principal, color: sobrePrincipal } : undefined}>
                          {c.nombre}
                        </button>
                      )
                    })}
                  </div>
                )}

                <div className="mt-4 grid gap-6">
                  {grupos.map((g) => (
                    <section key={g.categoria.slug}>
                      {modelo.grupos.length > 1 && (
                        <h3 className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-suave">
                          <Icono nombre={g.categoria.icono} size={14} /> {g.categoria.nombre}
                        </h3>
                      )}
                      <div className="grid gap-2">
                        {g.opciones.map((o, i) => {
                          const n = sel.items[o.id] ?? 0
                          return (
                            <motion.div key={o.id} className={cn('rounded-2xl border bg-white p-3.5 transition-[background-color,border-color,box-shadow] duration-300', n ? 'border-transparent' : 'border-linea')}
                              style={n ? { boxShadow: `0 0 0 2px ${acento}, 0 10px 24px -14px ${acento}`, background: `${acento}0f` } : undefined}
                              initial={quieto ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: Math.min(i, 8) * 0.045, type: 'spring', stiffness: 340, damping: 28 }}
                              whileTap={quieto ? undefined : { scale: 0.985 }}>
                              <div className="flex items-start gap-3">
                              {o.foto && (
                                <button type="button" onClick={() => setAmpliada(o)} aria-label={`Ver la foto de ${o.nombre}`} className="relative shrink-0 overflow-hidden rounded-xl bg-fondo">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img src={o.foto.mini} alt="" loading="lazy" width={96} height={72} className="h-[72px] w-24 object-cover" onError={(e) => { e.currentTarget.parentElement!.style.display = 'none' }} />
                                  <span className="absolute bottom-1 right-1 grid h-5 w-5 place-items-center rounded-full bg-black/45 text-white"><Maximize2 size={11} /></span>
                                </button>
                              )}
                              <button type="button" onClick={() => alternarOpcion(o)} className="flex min-w-0 flex-1 items-start gap-3 text-left" aria-pressed={n > 0}>
                                <motion.span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 transition-colors"
                                  style={n ? { background: acento, borderColor: acento, color: textoSobre(acento) } : { borderColor: '#D6DFEA' }}
                                  animate={quieto ? undefined : { scale: n ? [1, 1.3, 1] : 1 }} transition={{ duration: 0.35 }}>
                                  <AnimatePresence>
                                    {n > 0 && (
                                      <motion.span key="ok" className="grid" initial={{ scale: 0, rotate: -60 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }}
                                        transition={{ type: 'spring', stiffness: 520, damping: 17 }}>
                                        <Check size={14} strokeWidth={3} />
                                      </motion.span>
                                    )}
                                  </AnimatePresence>
                                </motion.span>
                                <span className="min-w-0 flex-1">
                                  <span className="block text-[15px] font-bold leading-snug">{o.nombre}</span>
                                  <span className="mt-0.5 block text-[13px] leading-snug text-suave">{o.resumen}</span>
                                  {/* Con foto queda menos ancho: el precio va debajo */}
                                  {o.foto && <span className="mt-1 block text-[11px] text-suave"><b className="numeros text-sm font-extrabold text-tinta">{dineroCorto(o.precio)}</b> {o.unidad}</span>}
                                </span>
                                {!o.foto && (
                                  <span className="shrink-0 text-right">
                                    <span className="numeros block text-sm font-extrabold">{dineroCorto(o.precio)}</span>
                                    <span className="block text-[11px] text-suave">{o.unidad}</span>
                                  </span>
                                )}
                              </button>
                              </div>
                              <AnimatePresence initial={false}>
                                {n > 0 && (
                                  <motion.div className="overflow-hidden" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}>
                                    <div className="mt-3 flex items-center justify-end gap-2 border-t border-linea/70 pt-3">
                                      <span className="mr-auto text-xs font-semibold text-suave">{!esViaje ? 'Cantidad' : o.unidad === 'por noche' ? 'Noches × habitaciones' : o.unidad === 'por persona y noche' ? 'Personas × noches' : 'Cantidad'}</span>
                                      <motion.button type="button" whileTap={{ scale: 0.85 }} onClick={() => poner(o.id, n - 1)} aria-label="Menos" className="grid h-8 w-8 place-items-center rounded-full border border-linea bg-white"><Minus size={15} /></motion.button>
                                      <Cantidad n={n} de={o.nombre} alCambiar={(v) => poner(o.id, v)} />
                                      <motion.button type="button" whileTap={{ scale: 0.85 }} onClick={() => poner(o.id, n + 1)} aria-label="Más" className="grid h-8 w-8 place-items-center rounded-full border border-linea bg-white"><Plus size={15} /></motion.button>
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </motion.div>
                          )
                        })}
                      </div>
                    </section>
                  ))}
                  {!grupos.length && <p className="py-8 text-center text-sm text-suave">No encontramos ese servicio.</p>}
                </div>
                {modelo.descuentos.length > 0 && (
                  <p className="mt-5 rounded-2xl bg-white px-4 py-3 text-[13px] font-semibold text-tinta/80">
                    Desde {MINIMO_DESCUENTO} servicios tienes {Math.abs(modelo.descuentos[0].valor)}% de descuento.
                  </p>
                )}
                {modelo.grupo && (
                  <p className="mt-5 rounded-2xl bg-white px-4 py-3 text-[13px] font-semibold text-tinta/80">
                    Si van {MINIMO_GRUPO} personas o más tienen {Math.abs(modelo.grupo.valor)}% de descuento.
                  </p>
                )}
              </>
            )}

            {paso === 'preguntas' && (
              <>
                <h2 className="text-xl font-extrabold">Unas preguntas más</h2>
                <p className="mt-1 text-sm text-suave">Así el precio queda más cerca del real.</p>
                <div className="mt-5 grid gap-2.5">
                  {modelo.preguntas.map((p, i) => {
                    const si = sel.si.includes(p.id)
                    return (
                      <motion.div key={p.id} className="rounded-2xl border border-linea bg-white p-4"
                        initial={quieto ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07, type: 'spring', stiffness: 320, damping: 26 }}>
                        <p className="text-[15px] font-bold leading-snug">{p.nombre}</p>
                        <p className="mt-0.5 text-[13px] text-suave">{p.resumen} · {p.modo === 'PORCENTAJE' ? `+${p.valor}%` : `+${dinero(p.valor)}`}</p>
                        <div className="mt-3 grid grid-cols-2 gap-2">
                          {[true, false].map((v) => {
                            const on = si === v
                            return (
                              <motion.button key={String(v)} type="button" onClick={() => { if (si !== v) alternar(p.id) }} aria-pressed={on} whileTap={{ scale: 0.95 }}
                                className={cn('relative h-10 overflow-hidden rounded-xl border text-sm font-bold transition-colors', on ? 'border-transparent' : 'border-linea bg-white text-tinta/70')}
                                style={on ? { color: textoSobre(v ? acento : '#132D46') } : undefined}>
                                {on && (
                                  <motion.span layoutId={quieto ? undefined : `respuesta-${p.id}`} className="absolute inset-0 rounded-xl" style={{ background: v ? acento : '#132D46' }}
                                    transition={{ type: 'spring', stiffness: 420, damping: 32 }} />
                                )}
                                <span className="relative">{v ? 'Sí' : 'No'}</span>
                              </motion.button>
                            )
                          })}
                        </div>
                      </motion.div>
                    )
                  })}
                </div>
              </>
            )}

            {paso === 'resultado' && (
              <>
                <h2 className="text-xl font-extrabold">Tu precio aproximado</h2>
                <motion.div className="relative mt-4 overflow-hidden rounded-3xl p-5 shadow-elevada" style={{ background: `linear-gradient(135deg, ${principal}, ${principal}ee 60%, ${acento}55)`, color: sobrePrincipal }}
                  initial={quieto ? false : { opacity: 0, y: 18, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 19 }}>
                  {!quieto && <Brillo />}
                  {!quieto && <Chispas color={acento} />}
                  <p className="relative text-[11px] font-bold uppercase tracking-[0.16em] opacity-70">Entre</p>
                  <p className="numeros relative mt-1 text-[1.9rem] font-extrabold leading-tight">
                    <Contador valor={r.rango[0]} formato={dinero} /> <span className="opacity-50">y</span> <Contador valor={r.rango[1]} formato={dinero} />
                  </p>
                  <p className="relative mt-2 text-sm opacity-75">Precio aproximado del {hoy()}. {nombre} confirma el precio final.</p>
                </motion.div>
                <ul className="mt-4 divide-y divide-linea/70 overflow-hidden rounded-2xl border border-linea bg-white">
                  {r.lineas.map((l, i) => (
                    <motion.li key={l.nombre} className="flex items-start gap-3 px-4 py-3 text-sm"
                      initial={quieto ? false : { opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + Math.min(i, 8) * 0.06 }}>
                      <span className="min-w-0 flex-1 font-semibold">{l.cantidad > 1 && <span className="text-suave">{l.cantidad} × </span>}{l.nombre}</span>
                      <span className="numeros shrink-0 font-bold">{dinero(l.total)}</span>
                    </motion.li>
                  ))}
                  {r.ajustes.map((a) => (
                    <li key={a.nombre} className="flex items-start gap-3 px-4 py-3 text-sm text-tinta/80">
                      <span className="min-w-0 flex-1">{a.nombre}</span>
                      <span className="numeros shrink-0 font-bold">{a.valor}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 flex items-start gap-2 text-[12px] leading-snug text-suave">
                  <Info size={14} className="mt-px shrink-0" /> Ver este precio no te compromete a nada{sinCanal ? `. ${nombre} no recibe solicitudes por aquí en este momento: guarda el precio y contáctalo directamente.` : ` y no le llega nada a ${nombre} hasta que envíes tu solicitud.`}
                </p>

                <p className="mt-6 text-sm font-extrabold">¿Qué quieres hacer?</p>
                <motion.div className="mt-2 grid gap-2" initial={quieto ? false : 'oculto'} animate="visible"
                  variants={{ visible: { transition: { staggerChildren: 0.08, delayChildren: 0.4 } } }}>
                  {conCita && (
                    <motion.button type="button" onClick={() => setPaso('cita')} variants={APARECER} whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}
                      className="flex items-center gap-3 rounded-2xl p-3.5 text-left shadow-tarjeta" style={{ background: `${acento}14`, boxShadow: `0 0 0 2px ${acento}` }}>
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: acento, color: textoSobre(acento) }}><CalendarDays size={18} /></span>
                      <span className="min-w-0 flex-1"><span className="block text-[15px] font-bold">Pedir una cita</span><span className="block text-[13px] text-suave">{conAsistentes ? `Para hablar de tu ${esViaje ? 'viaje' : 'evento'} con ${nombre}.` : `Eliges día y hora, y ${nombre} te la confirma.`}</span></span>
                      <ArrowRight size={17} className="shrink-0 opacity-50" />
                    </motion.button>
                  )}
                  {!sinCanal && <motion.button type="button" onClick={() => { setMomento(null); setPaso('contacto') }} variants={APARECER} whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}
                    className="relative flex items-center gap-3 overflow-hidden rounded-2xl border border-transparent p-3.5 text-left shadow-tarjeta" style={conCita ? { background: '#fff', borderColor: '#E3EAF2', boxShadow: 'none' } : { background: `${acento}14`, boxShadow: `0 0 0 2px ${acento}` }}>
                    <motion.span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={conCita ? { background: '#F4F7FB', color: '#3A5A7A' } : { background: acento, color: textoSobre(acento) }}
                      animate={quieto || conCita ? undefined : { rotate: [0, -12, 8, 0], x: [0, 2, 0] }} transition={{ duration: 0.9, delay: 1.2, repeat: Infinity, repeatDelay: 3 }}>
                      <Send size={18} />
                    </motion.span>
                    <span className="min-w-0 flex-1"><span className="block text-[15px] font-bold">{conCita ? 'Enviar mi solicitud sin cita' : 'Enviar mi solicitud'}</span><span className="block text-[13px] text-suave">{sinCupo ? `Se la mandas a ${nombre} por WhatsApp.` : `Dejas tu nombre y celular y ${nombre} te contacta.`}</span></span>
                    <ArrowRight size={17} className="shrink-0 opacity-50" />
                  </motion.button>}
                  <motion.button type="button" onClick={guardarPrecio} disabled={guardando} variants={APARECER} whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}
                    className="flex items-center gap-3 rounded-2xl border border-linea bg-white p-3.5 text-left disabled:opacity-60">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-fondo text-tinta/70"><Download size={18} className={guardando ? 'animate-bounce' : undefined} /></span>
                    <span className="min-w-0 flex-1"><span className="block text-[15px] font-bold">{guardando ? 'Preparando…' : 'Guardar o compartir el precio'}</span><span className="block text-[13px] text-suave">Una imagen para ti. No le enviamos nada al negocio.</span></span>
                  </motion.button>
                  <motion.button type="button" onClick={() => setPaso('cerrado')} variants={APARECER} whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}
                    className="flex items-center gap-3 rounded-2xl border border-linea bg-white p-3.5 text-left">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-fondo text-tinta/70"><Hand size={18} /></span>
                    <span className="min-w-0 flex-1"><span className="block text-[15px] font-bold">Solo quería saber el precio</span><span className="block text-[13px] text-suave">Terminas aquí, sin dejar tus datos.</span></span>
                  </motion.button>
                </motion.div>
              </>
            )}

            {paso === 'cita' && horarios && (
              <>
                <h2 className="text-xl font-extrabold">¿Cuándo te queda bien?</h2>
                <p className="mb-4 mt-1 text-sm text-suave">Elige una hora libre. {nombre} te la confirma.</p>
                {error && <p role="alert" className="mb-4 rounded-2xl bg-chispa-50 px-4 py-3 text-sm font-semibold text-chispa-600">{error}</p>}
                <SelectorHora cargar={() => horarios(elegidos)} valor={momento} alElegir={(m) => { setMomento(m); setError(null) }} acento={acento}
                  vacio={`Envía tu solicitud y ${nombre} te contacta para acordar la hora.`} />
                <button type="button" onClick={() => { setMomento(null); setError(null); setPaso('contacto') }} className="mx-auto mt-5 block text-sm font-bold text-suave underline-offset-4 hover:underline">
                  Enviar mi solicitud sin cita
                </button>
              </>
            )}

            {paso === 'cerrado' && (
              <div className="pt-4 text-center">
                <motion.span initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }}
                  className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-white shadow-tarjeta" style={{ color: acento }}>
                  <motion.span className="grid" style={{ originX: 0.7, originY: 0.9 }}
                    animate={quieto ? undefined : { rotate: [0, 20, -10, 20, -6, 0] }} transition={{ delay: 0.35, duration: 1.3, ease: 'easeInOut' }}>
                    <Hand size={36} />
                  </motion.span>
                </motion.span>
                <h2 className="mt-5 text-2xl font-extrabold">¡Gracias por cotizar!</h2>
                <p className="mx-auto mt-2 max-w-xs text-sm text-suave">
                  No guardamos tus respuestas ni le enviamos nada a {nombre}. Si más adelante lo necesitas, vuelve a este enlace cuando quieras.
                </p>
                <button type="button" onClick={() => setPaso('resultado')}
                  className={cn(botonPrincipal, 'mx-auto mt-6 max-w-sm')} style={{ background: principal, color: sobrePrincipal }}>
                  Volver a ver mi precio
                </button>
                <button type="button" onClick={() => { setSel(seleccionVacia()); setEvento({ fecha: '', personas: 0, noches: 0, ninos: 0 }); setPaso('servicios') }}
                  className="mx-auto mt-4 block text-sm font-bold text-suave underline-offset-4 hover:underline">
                  Hacer otra cotización
                </button>
              </div>
            )}

            {paso === 'contacto' && (
              <form id="contacto" onSubmit={enviar}>
                <h2 className="text-xl font-extrabold">¿A quién le escribimos?</h2>
                <p className="mt-1 text-sm text-suave">{sinCupo ? `Preparamos el mensaje y tú se lo mandas a ${nombre} por WhatsApp.` : `${nombre} recibe tu solicitud y te contacta para confirmar el precio final.`}</p>
                {textoCita && (
                  <p className="mt-4 flex items-start gap-2.5 rounded-2xl bg-white px-4 py-3 text-sm font-bold"><CalendarDays size={18} className="shrink-0" style={{ color: acento }} /> <span className="first-letter:uppercase">{textoCita}</span></p>
                )}
                <div className="mt-5 grid gap-3">
                  <Campo etiqueta="Tu nombre" valor={cliente.nombre} alCambiar={(nombre) => setCliente((c) => ({ ...c, nombre }))} max={80} auto="name" requerido />
                  <Campo etiqueta="Tu celular o WhatsApp" valor={cliente.celular} alCambiar={(celular) => setCliente((c) => ({ ...c, celular }))} max={20} auto="tel" tipo="tel" requerido />
                  {conDireccion && <Campo etiqueta={datos.pideDireccion ? 'Dirección del servicio' : 'Dirección, si vamos hasta allá (opcional)'} valor={cliente.direccion} alCambiar={(direccion) => setCliente((c) => ({ ...c, direccion }))} max={200} auto="street-address" requerido={datos.pideDireccion} />}
                  {momento && (
                    <div>
                      <Campo etiqueta="Tu correo (opcional)" valor={cliente.correo} alCambiar={(correo) => setCliente((c) => ({ ...c, correo }))} max={120} auto="email" tipo="email" />
                      <p className={cn('mt-1.5 text-[13px]', correoMal ? 'font-semibold text-chispa-600' : 'text-suave')}>{correoMal ? 'Revisa el correo: parece incompleto.' : 'Te avisamos cuando la confirmen y te la recordamos un día antes.'}</p>
                    </div>
                  )}
                  <label className="block">
                    <span className="text-xs font-bold uppercase tracking-[0.12em] text-suave">Algo más que deba saber (opcional)</span>
                    <textarea value={cliente.nota} onChange={(e) => setCliente((c) => ({ ...c, nota: e.target.value }))} maxLength={conAsistentes ? 400 : 500} rows={3}
                      className="mt-1.5 w-full resize-none rounded-2xl border border-linea bg-white px-4 py-3 text-[15px] outline-none focus:border-tinta/30" />
                  </label>
                  <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-white p-3.5 text-[13px] leading-snug text-tinta/80">
                    <input type="checkbox" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0" style={{ accentColor: acento }} />
                    <span>Acepto que {nombre} use mis datos solo para responder esta cotización{momento ? ' y atender mi cita' : ''} (Ley 1581 de 2012).</span>
                  </label>
                  {error && <p role="alert" className="rounded-2xl bg-chispa-50 px-4 py-3 text-sm font-semibold text-chispa-600">{error}</p>}
                </div>
                <button type="button" onClick={() => { setCliente({ nombre: '', celular: '', correo: '', direccion: '', nota: '' }); setAcepta(false); setMomento(null); setPaso('cerrado') }}
                  className="mx-auto mt-5 block text-sm font-bold text-suave underline-offset-4 hover:underline">
                  Cancelar, no enviar nada
                </button>
              </form>
            )}

            {paso === 'enviado' && (
              <div className="relative pt-4 text-center">
                {!quieto && !sinCupo && <Confeti colores={[acento, principal, '#FFC857', '#FF6B6B']} />}
                <span className="relative mx-auto grid h-20 w-20 place-items-center">
                  {!quieto && !sinCupo && (
                    <motion.span aria-hidden className="absolute inset-0 rounded-full" style={{ background: acento }}
                      initial={{ scale: 0.8, opacity: 0.5 }} animate={{ scale: 1.9, opacity: 0 }} transition={{ duration: 1.1, delay: 0.15, repeat: 2, repeatDelay: 0.4 }} />
                  )}
                  <motion.span initial={{ scale: 0.4, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }}
                    className="relative grid h-20 w-20 place-items-center rounded-full" style={{ background: acento, color: textoSobre(acento) }}>
                    {sinCupo ? (wa ? <Send size={34} /> : <Info size={38} />) : <CircleCheck size={40} />}
                  </motion.span>
                </span>
                <h2 className="mt-5 text-2xl font-extrabold">{modo === 'vista' ? 'Así termina tu cliente' : !sinCupo ? '¡Listo!' : wa ? 'Falta un paso' : 'No pudimos enviarla'}</h2>
                <p className="mx-auto mt-2 max-w-xs text-sm text-suave">
                  {modo === 'vista'
                    ? 'En la página real la cotización te llega a Kotiza y tu cliente la manda a tu WhatsApp con este mensaje:'
                    : sinCupo
                      ? wa ? `Manda este mensaje por WhatsApp para que tu cotización le llegue a ${nombre}. Si no lo envías, no la recibe.` : `${nombre} no recibe solicitudes por aquí en este momento. Guarda el precio y contáctalo directamente.`
                    : wa ? `Tu cotización llegó a ${nombre}. Mándala también por WhatsApp para que te respondan más rápido.` : `Tu cotización llegó a ${nombre}. Te van a contactar pronto.`}
                </p>
                {textoCita && (
                  <div className="mx-auto mt-4 max-w-sm rounded-2xl border border-linea bg-white p-4 text-left">
                    <p className="flex items-start gap-2.5 text-[15px] font-extrabold"><CalendarDays size={19} className="mt-0.5 shrink-0" style={{ color: acento }} /> <span className="first-letter:uppercase">{cita ? cuando(cita.inicio) : textoCita}</span></p>
                    <p className="mt-1 text-[13px] text-suave">{sinCupo ? `Esta hora no quedó apartada. Acuérdala con ${nombre}${wa ? ' por WhatsApp' : ''}.` : `Te apartamos la hora. Falta que ${nombre} la confirme${cita && cliente.correo.trim() ? '; te avisamos al correo' : ''}.`}</p>
                    {cita && <a href={`/cita/${cita.clave}`} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-bold underline underline-offset-4">Ver, cambiar o cancelar mi cita</a>}
                  </div>
                )}
                {(modo === 'vista' || (sinCupo && wa)) && (
                  <pre className="mx-auto mt-4 max-w-sm whitespace-pre-wrap rounded-2xl rounded-tl-sm bg-[#DCF8C6] p-4 text-left font-sans text-[13px] leading-relaxed text-tinta shadow-tarjeta">{mensaje}</pre>
                )}
                {modo === 'publico' && wa && (
                  <a href={enlaceWhatsapp(wa, mensaje)} target="_blank" rel="noopener noreferrer"
                    className={cn(botonPrincipal, 'mx-auto mt-6 max-w-sm bg-[#25D366] text-white')}>
                    <Send size={18} /> Enviar por WhatsApp
                  </a>
                )}
                {sinCanal && (
                  <button type="button" onClick={guardarPrecio} disabled={guardando}
                    className={cn(botonPrincipal, 'mx-auto mt-6 max-w-sm')} style={{ background: principal, color: sobrePrincipal }}>
                    <Download size={18} /> {guardando ? 'Preparando…' : 'Guardar el precio'}
                  </button>
                )}
                <button type="button" onClick={() => { setSel(seleccionVacia()); setAcepta(false); setMomento(null); setCita(null); setEvento({ fecha: '', personas: 0, noches: 0, ninos: 0 }); setPaso('servicios') }}
                  className="mx-auto mt-4 block text-sm font-bold text-suave underline-offset-4 hover:underline">
                  Hacer otra cotización
                </button>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Barra de acción */}
      {paso !== 'enviado' && paso !== 'cerrado' && (
        <div className="sticky bottom-0 z-10 border-t border-white/70 bg-white/90 px-5 pb-[calc(0.85rem+env(safe-area-inset-bottom,0px))] pt-3 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            {paso !== 'servicios' && (
              <button type="button" onClick={atras} aria-label="Atrás" className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-2xl border border-linea bg-white"><ArrowLeft size={18} /></button>
            )}
            {paso === 'servicios' && (
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-suave">{r.cantidad ? `${r.cantidad} ${r.cantidad === 1 ? 'servicio' : 'servicios'}` : 'Nada elegido aún'}</p>
                <motion.p key={r.cantidad} className="numeros origin-left text-lg font-extrabold"
                  initial={quieto || !r.cantidad ? false : { scale: 1.18, color: acento }} animate={{ scale: 1, color: '#132D46' }} transition={{ type: 'spring', stiffness: 400, damping: 18 }}>
                  {r.total ? <>≈ <Contador valor={r.total} formato={dinero} /></> : '—'}
                </motion.p>
              </div>
            )}
            {paso === 'contacto' ? (
              <button type="submit" form="contacto" disabled={cliente.nombre.trim().length < 2 || !celularValido(cliente.celular) || correoMal || faltaDireccion || !acepta || enviando}
                className={cn(botonPrincipal, 'flex-1')} style={{ background: principal, color: sobrePrincipal }}>
                {enviando ? 'Enviando…' : sinCupo ? 'Continuar' : modo === 'vista' ? 'Enviar (prueba)' : momento ? 'Pedir mi cita' : 'Enviar mi solicitud'} <Send size={17} />
              </button>
            ) : (
              <motion.button type="button" onClick={siguiente} disabled={!r.cantidad || (paso === 'cita' && !momento) || (paso === 'resultado' && sinCanal && guardando)} whileTap={{ scale: 0.97 }}
                animate={quieto || !r.cantidad ? undefined : { scale: [1, 1.04, 1] }} transition={{ duration: 0.4 }}
                className={cn(botonPrincipal, paso === 'servicios' ? 'w-auto min-w-[150px]' : 'flex-1')} style={{ background: principal, color: sobrePrincipal }}>
                {paso === 'resultado' ? (sinCanal ? <>Guardar el precio <Download size={17} /></> : conCita ? <>Pedir una cita <CalendarDays size={17} /></> : <>Enviar mi solicitud <Send size={17} /></>) : (
                  <>Continuar <motion.span className="grid" animate={quieto || !r.cantidad ? undefined : { x: [0, 4, 0] }} transition={{ duration: 1.1, repeat: Infinity, repeatDelay: 0.8 }}><ArrowRight size={18} /></motion.span></>
                )}
              </motion.button>
            )}
          </div>
        </div>
      )}

      <Hoja abierta={!!ampliada} alCerrar={() => setAmpliada(null)} titulo={ampliada ? `Foto de ${ampliada.nombre}` : 'Foto'}>
        {ampliada?.foto && (
          <div className="pb-3">
            <h2 className="pr-10 text-lg font-extrabold leading-snug">{ampliada.nombre}</h2>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ampliada.foto.grande} alt={ampliada.nombre} className="mt-4 aspect-[4/3] w-full rounded-2xl bg-fondo bg-cover object-cover" style={{ backgroundImage: `url("${ampliada.foto.mini}")` }} />
            <p className="mt-3 text-sm leading-snug text-suave">{ampliada.resumen}</p>
            <p className="mt-1 text-sm text-suave"><b className="numeros text-lg font-extrabold text-tinta">{dinero(ampliada.precio)}</b> {ampliada.unidad}</p>
            <button type="button" onClick={() => { alternarOpcion(ampliada); setAmpliada(null) }} className={cn(botonPrincipal, 'mt-4')} style={{ background: principal, color: sobrePrincipal }}>
              {sel.items[ampliada.id] ? 'Quitar' : <><Check size={18} /> Elegir</>}
            </button>
          </div>
        )}
      </Hoja>

      {datos.rnt && <Rnt n={datos.rnt} />}
      {datos.marcaKotiza && <HechoConKotiza />}
    </div>
  )
}

const fechaEvento = (iso: string) => new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`))

function Numero({ nombre, etiqueta, ejemplo, valor, max = MAXIMO_CANTIDAD, mal, alCambiar }: {
  nombre: string; etiqueta: string; ejemplo: string; valor: number; max?: number; mal?: boolean; alCambiar: (n: number) => void
}) {
  return (
    <label className="block min-w-0">
      <span className="text-xs font-bold text-suave">{etiqueta}</span>
      <input name={nombre} type="text" inputMode="numeric" placeholder={ejemplo} value={valor || ''} aria-invalid={mal}
        onChange={(e) => alCambiar(Math.min(max, Number(e.target.value.replace(/\D/g, '').slice(0, 4))))}
        className="numeros mt-1.5 h-11 w-full min-w-0 rounded-xl border border-linea bg-white px-3 text-[15px] font-semibold outline-none placeholder:font-medium placeholder:text-suave/70 focus:border-tinta/30" />
    </label>
  )
}

/** La cantidad también se puede escribir: nadie llega a 120 tocando "Más". */
function Cantidad({ n, de, alCambiar }: { n: number; de: string; alCambiar: (n: number) => void }) {
  const [texto, setTexto] = useState(String(n))
  useEffect(() => setTexto(String(n)), [n])
  return (
    <input type="text" inputMode="numeric" value={texto} aria-label={`Cantidad de ${de}`} onFocus={(e) => e.target.select()} onBlur={() => setTexto(String(n))}
      onChange={(e) => { const t = e.target.value.replace(/\D/g, '').slice(0, 4); setTexto(t); if (Number(t)) alCambiar(Number(t)) }}
      className="numeros h-8 w-14 rounded-xl border border-linea bg-white text-center text-[15px] font-extrabold outline-none focus:border-tinta/40" />
  )
}

/** Aparición de las opciones del resultado, una tras otra. */
const APARECER = { oculto: { opacity: 0, y: 14 }, visible: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 320, damping: 26 } } }

/** Destello que cruza la tarjeta del precio cada tanto. */
const Brillo = () => (
  <motion.span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -skew-x-12"
    style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.22), transparent)' }}
    initial={{ x: '-120%' }} animate={{ x: '420%' }} transition={{ duration: 1.5, delay: 0.7, repeat: Infinity, repeatDelay: 3.8, ease: 'easeInOut' }} />
)

/** Chispas que salen del precio cuando aparece. */
function Chispas({ color }: { color: string }) {
  const [piezas] = useState(() => Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2
    const d = 60 + (i % 3) * 28
    return { x: Math.cos(a) * d * 1.7, y: Math.sin(a) * d, s: 4 + (i % 3) * 2 }
  }))
  return (
    <span aria-hidden className="pointer-events-none absolute left-1/2 top-1/2">
      {piezas.map((p, i) => (
        <motion.span key={i} className="absolute rounded-full" style={{ width: p.s, height: p.s, marginLeft: -p.s / 2, marginTop: -p.s / 2, background: i % 2 ? color : '#ffffff' }}
          initial={{ x: 0, y: 0, opacity: 0.9, scale: 0.3 }} animate={{ x: p.x, y: p.y, opacity: 0, scale: 1 }} transition={{ duration: 1, delay: 0.3, ease: [0.22, 1, 0.36, 1] }} />
      ))}
    </span>
  )
}

/** Confeti con los colores del negocio cuando la solicitud llega. */
function Confeti({ colores }: { colores: string[] }) {
  const [piezas] = useState(() => Array.from({ length: 40 }, (_, i) => ({
    x: (Math.random() - 0.5) * 340,
    alto: 90 + Math.random() * 110,
    caida: 260 + Math.random() * 240,
    giro: (Math.random() - 0.5) * 900,
    espera: Math.random() * 0.2,
    w: 6 + Math.random() * 5,
    h: 9 + Math.random() * 8,
    redondo: i % 4 === 0,
    color: colores[i % colores.length],
  })))
  return (
    <span aria-hidden className="pointer-events-none absolute left-1/2 top-14 z-10">
      {piezas.map((p, i) => (
        <motion.span key={i} className="absolute" style={{ width: p.w, height: p.redondo ? p.w : p.h, borderRadius: p.redondo ? 999 : 2, background: p.color }}
          initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
          animate={{ x: [0, p.x * 0.7, p.x], y: [0, -p.alto, p.caida], rotate: p.giro, opacity: [1, 1, 0] }}
          transition={{ duration: 1.9, delay: 0.15 + p.espera, ease: [0.2, 0.7, 0.4, 1], times: [0, 0.35, 1] }} />
      ))}
    </span>
  )
}

/** El prestador turístico debe mostrar su número de registro donde se anuncia. */
const Rnt = ({ n }: { n: string }) => <p className="pt-3 text-center text-[11px] font-semibold text-suave">Registro Nacional de Turismo (RNT) {n}</p>

const HechoConKotiza = () => (
  <a href="https://cyclonet.com.co/kotiza/" target="_blank" rel="noopener noreferrer"
    className="flex items-center justify-center gap-1.5 py-3 text-[11px] font-bold text-suave">
    <ShieldCheck size={12} /> Hecho con Kotiza
  </a>
)

function LogoMarca({ datos, className }: { datos: CotizadorPublico; className?: string }) {
  const nombre = datos.nombre || 'El negocio'
  const { acento, logo } = datos.marca
  return logo ? (
    <span className={cn('grid shrink-0 place-items-center overflow-hidden bg-white shadow-tarjeta', className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={logo} alt={`Logo de ${nombre}`} className="h-[82%] w-[82%] object-contain" />
    </span>
  ) : (
    <span className={cn('grid shrink-0 place-items-center text-xl font-extrabold shadow-tarjeta', className)} style={{ background: acento, color: textoSobre(acento) }}>
      {nombre.trim().split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase()}
    </span>
  )
}

/** Portada del negocio antes de cotizar: foto, quiénes son, qué los distingue y dónde están. */
function Portada({ datos, p, alEmpezar }: { datos: CotizadorPublico; p: NonNullable<CotizadorPublico['presentacion']>; alEmpezar: () => void }) {
  const { principal, acento } = datos.marca
  const sobrePrincipal = textoSobre(principal)
  const nombre = datos.nombre || 'El negocio'
  const titulo = p.titulo.trim() || nombre
  const destacados = p.destacados.map((d) => d.trim()).filter(Boolean)
  const entrar = (i: number) => ({ initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.08 + i * 0.07, duration: 0.45, ease: [0.22, 1, 0.36, 1] as const } })

  return (
    <>
      {/* Foto (o los colores del negocio si no hay foto) */}
      <div className="relative">
        {p.portada ? (
          <div className="relative aspect-[3/2] w-full overflow-hidden" style={{ background: principal }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.portada} alt={`Foto de ${nombre}`} className="h-full w-full object-cover" />
            <div aria-hidden className="absolute inset-0" style={{ background: `linear-gradient(180deg, transparent 45%, ${principal}cc)` }} />
          </div>
        ) : (
          <div className="relative h-40 overflow-hidden" style={{ background: `linear-gradient(140deg, ${principal}, ${principal}e6)` }}>
            <div aria-hidden className="absolute -right-10 -top-12 h-48 w-48 rounded-full opacity-40 blur-2xl" style={{ background: acento }} />
            <div aria-hidden className="absolute -bottom-16 left-6 h-40 w-40 rounded-full opacity-20 blur-2xl" style={{ background: acento }} />
          </div>
        )}
        <motion.div {...entrar(0)} className="absolute -bottom-9 left-5">
          <LogoMarca datos={datos} className="h-[72px] w-[72px] rounded-[1.35rem] ring-4 ring-fondo" />
        </motion.div>
      </div>

      <div className="flex-1 px-5 pb-6 pt-12">
        <motion.p {...entrar(1)} className="text-xs font-bold uppercase tracking-[0.14em] text-suave">{nombre}</motion.p>
        <motion.h1 {...entrar(1)} className="mt-1 text-[1.65rem] font-extrabold leading-tight">{titulo}</motion.h1>
        {p.texto.trim() && <motion.p {...entrar(2)} className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-tinta/80">{p.texto}</motion.p>}

        {destacados.length > 0 && (
          <motion.ul {...entrar(3)} className="mt-5 grid gap-2">
            {destacados.map((d) => (
              <li key={d} className="flex items-start gap-3 rounded-2xl bg-white px-3.5 py-3 text-[14px] font-semibold shadow-tarjeta">
                <span className="mt-px grid h-5 w-5 shrink-0 place-items-center rounded-full" style={{ background: acento, color: textoSobre(acento) }}><Check size={12} strokeWidth={3} /></span>
                <span className="min-w-0">{d}</span>
              </li>
            ))}
          </motion.ul>
        )}

        {(p.direccion.trim() || p.horario.trim()) && (
          <motion.div {...entrar(4)} className="mt-4 grid gap-2.5 rounded-2xl border border-linea bg-white p-4 text-[14px]">
            {p.direccion.trim() && <p className="flex items-start gap-2.5"><MapPin size={17} className="mt-0.5 shrink-0 text-suave" /> <span className="min-w-0">{p.direccion}</span></p>}
            {p.horario.trim() && <p className="flex items-start gap-2.5"><Clock size={17} className="mt-0.5 shrink-0 text-suave" /> <span className="min-w-0">{p.horario}</span></p>}
          </motion.div>
        )}
      </div>

      <div className="sticky bottom-0 z-10 border-t border-white/70 bg-white/90 px-5 pb-[calc(0.85rem+env(safe-area-inset-bottom,0px))] pt-3 backdrop-blur-xl">
        <button type="button" onClick={alEmpezar}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl px-5 text-[15px] font-bold shadow-elevada transition-transform active:scale-[0.98]"
          style={{ background: principal, color: sobrePrincipal }}>
          {p.boton.trim() || 'Cotizar ahora'} <ArrowRight size={18} />
        </button>
        <p className="mt-2 text-center text-[12px] text-suave">Precio aproximado en un minuto, sin compromiso</p>
      </div>
    </>
  )
}

/** Imagen del precio (1080 de ancho, alto según los servicios) en los colores del negocio. */
function dibujarPrecio({ nombre, principal, acento, rango, lineas, fecha, rnt }: {
  nombre: string; principal: string; acento: string; rango: [number, number]; lineas: string[]; fecha: string; rnt?: string | null
}) {
  const W = 1080, H = 650 + Math.min(lineas.length, 10) * 64 + 160
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const x = c.getContext('2d')!
  const fuente = getComputedStyle(document.body).fontFamily || 'sans-serif'
  const sobre = textoSobre(principal)
  x.fillStyle = '#F4F7FB'; x.fillRect(0, 0, W, H)
  x.fillStyle = principal; x.fillRect(0, 0, W, 560)
  x.globalAlpha = 0.3; x.fillStyle = acento; x.beginPath(); x.arc(W - 90, 60, 280, 0, Math.PI * 2); x.fill(); x.globalAlpha = 1
  x.fillStyle = sobre; x.textAlign = 'left'
  x.font = `700 40px ${fuente}`; x.globalAlpha = 0.8; x.fillText('Mi cotización con', 80, 130); x.globalAlpha = 1
  x.font = `800 ${nombre.length > 22 ? 56 : 68}px ${fuente}`; x.fillText(nombre, 80, 210, W - 160)
  x.font = `700 34px ${fuente}`; x.globalAlpha = 0.7; x.fillText('PRECIO APROXIMADO', 80, 330); x.globalAlpha = 1
  x.font = `800 76px ${fuente}`; x.fillText(`${dinero(rango[0])} – ${dinero(rango[1])}`, 80, 420, W - 160)
  x.font = `600 32px ${fuente}`; x.globalAlpha = 0.75; x.fillText(`Del ${fecha}. El negocio confirma el precio final.`, 80, 490, W - 160); x.globalAlpha = 1
  x.fillStyle = '#132D46'; x.font = `700 38px ${fuente}`
  let y = 650
  for (const l of lineas.slice(0, 9)) { x.fillText(`• ${l}`, 80, y, W - 160); y += 64 }
  if (lineas.length > 9) { x.fillStyle = '#5B6B80'; x.fillText(`y ${lineas.length - 9} más`, 80, y) }
  x.fillStyle = '#5B6B80'; x.font = `600 28px ${fuente}`; x.textAlign = 'center'
  x.fillText(`${rnt ? `RNT ${rnt} · ` : ''}Hecho con Kotiza · cyclonet.com.co/kotiza`, W / 2, H - 60, W - 80)
  return c.toDataURL('image/png')
}

function Campo({ etiqueta, valor, alCambiar, max, auto, tipo = 'text', requerido }: {
  etiqueta: string; valor: string; alCambiar: (v: string) => void; max: number; auto?: string; tipo?: string; requerido?: boolean
}) {
  return (
    <label className="block">
      <span className="text-xs font-bold uppercase tracking-[0.12em] text-suave">{etiqueta}</span>
      <input value={valor} onChange={(e) => alCambiar(e.target.value)} maxLength={max} autoComplete={auto} type={tipo} required={requerido}
        inputMode={tipo === 'tel' ? 'tel' : undefined}
        className="mt-1.5 h-12 w-full rounded-2xl border border-linea bg-white px-4 text-[15px] font-semibold outline-none focus:border-tinta/30" />
    </label>
  )
}
