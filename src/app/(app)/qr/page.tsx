'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import QRCode from 'qrcode'
import { motion } from 'framer-motion'
import { Check, Copy, Download, ExternalLink, Eye, LayoutGrid, MessageCircle, Share2, Sparkles } from 'lucide-react'
import { ErrorApi } from '@/lib/api'
import { catalogoListo, useBorrador } from '@/lib/borrador'
import { useCuenta } from '@/lib/cuenta'
import { contraste, textoSobre } from '@/lib/colores'
import { cn } from '@/lib/formato'
import { numeroWhatsapp } from '@/lib/cotizar'
import { Boton, claseBoton } from '@/components/ui/Boton'
import { Cabecera, Vacio } from '@/components/app/Cabecera'
import { useAviso } from '@/components/app/Aviso'

const sitio = () => (process.env.NEXT_PUBLIC_SITE_URL || window.location.origin).replace(/\/$/, '')

/** El QR y el enlace del cotizador: lo que el negocio pega en su local, redes y WhatsApp. */
export default function MiQr() {
  const { borrador: b, listo, actualizar, guardarAhora, marcar, sincronizando } = useBorrador()
  const { cuenta } = useCuenta()
  const avisar = useAviso()
  const [qr, setQr] = useState<string | null>(null)
  const [error, setError] = useState<{ texto: string; code?: string } | null>(null)
  const [whatsapp, setWhatsapp] = useState('')
  const [copiado, setCopiado] = useState(false)
  const hayCatalogo = catalogoListo(b)

  useEffect(() => { if (listo) setWhatsapp(b.whatsapp) }, [listo, b.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // Asegura que el negocio esté guardado en el servidor (de ahí sale el enlace)
  useEffect(() => {
    if (!listo || !hayCatalogo || b.slug) return
    setError(null)
    guardarAhora().catch((e) => setError({ texto: e instanceof Error ? e.message : 'No pudimos crear tu enlace', code: e instanceof ErrorApi ? e.code : undefined }))
  }, [listo, hayCatalogo, b.slug, b.id, guardarAhora])

  const enlace = b.slug && typeof window !== 'undefined' ? `${sitio()}/c/${b.slug}` : null
  const tinta = contraste(b.marca.principal, '#FFFFFF') >= 4.5 ? b.marca.principal : '#132D46'

  useEffect(() => {
    if (!enlace) { setQr(null); return }
    QRCode.toDataURL(enlace, { margin: 1, width: 640, errorCorrectionLevel: 'M', color: { dark: tinta, light: '#FFFFFF' } }).then(setQr).catch(() => setQr(null))
  }, [enlace, tinta])

  if (!listo) return null

  if (!hayCatalogo) {
    return (
      <>
        <Cabecera titulo="Mi QR" />
        <Vacio icono={<LayoutGrid size={28} />} titulo="Primero arma tu catálogo" texto="Tu QR lleva a tus clientes a tu cotizador; necesita al menos un servicio con precio.">
          <Link href="/empezar" className={claseBoton('primario', 'h-12')}>Armar mi catálogo</Link>
        </Vacio>
      </>
    )
  }

  if (error?.code === 'LIMITE_NEGOCIOS') {
    return (
      <>
        <Cabecera titulo="Mi QR" />
        <Vacio icono={<Sparkles size={28} />} titulo="Llegaste al tope de tu plan"
          texto={`Tu plan ${cuenta?.plan.nombre ?? ''} permite ${cuenta?.plan.negocios ?? 1} ${cuenta?.plan.negocios === 1 ? 'cotizador' : 'cotizadores'}. Sube de plan o elimina otro cotizador para publicar este.`}>
          <Link href="/planes" className={claseBoton('primario', 'h-12')}>Ver planes</Link>
        </Vacio>
      </>
    )
  }

  const guardarWhatsapp = (e: React.FormEvent) => {
    e.preventDefault()
    const d = whatsapp.replace(/\D/g, '')
    if (d && (d.length < 7 || d.length > 15)) { avisar('Revisa el número de WhatsApp'); return }
    actualizar({ whatsapp: d })
    avisar(d ? 'WhatsApp guardado' : 'Quitamos el WhatsApp')
  }

  const copiar = async () => {
    if (!enlace) return
    try { await navigator.clipboard.writeText(enlace); setCopiado(true); marcar(b.id, { compartido: true }); setTimeout(() => setCopiado(false), 1800) } catch { avisar('No pudimos copiar; mantén presionado el enlace') }
  }
  const compartir = async () => {
    if (!enlace) return
    if (navigator.share) {
      try { await navigator.share({ title: b.negocio || 'Cotiza aquí', text: `Cotiza con ${b.negocio || 'nosotros'} en un minuto:`, url: enlace }); marcar(b.id, { compartido: true }) } catch { /* canceló */ }
    } else copiar()
  }
  const descargar = async () => {
    if (!enlace || !qr) return
    try {
      const url = await dibujarAfiche({ qr, enlace, nombre: b.negocio || 'Cotiza aquí', logo: b.marca.logo, principal: b.marca.principal, acento: b.marca.acento })
      const a = document.createElement('a')
      a.href = url
      a.download = `qr-${b.slug}.png`
      a.click()
      marcar(b.id, { compartido: true })
    } catch { avisar('No pudimos crear la imagen') }
  }

  const cambioWa = whatsapp.replace(/\D/g, '') !== b.whatsapp

  return (
    <>
      <Cabecera titulo="Mi QR" texto="Ponlo en tu local, tus redes o mándalo por chat. Quien lo escanee cotiza solo." />

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,360px)_1fr]">
        <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
          className="overflow-hidden rounded-xl3 bg-white shadow-elevada">
          <div className="px-5 pb-4 pt-5 text-center" style={{ background: b.marca.principal, color: textoSobre(b.marca.principal) }}>
            <p className="truncate text-lg font-extrabold">{b.negocio || 'Tu negocio'}</p>
            <p className="text-sm opacity-75">Escanea y cotiza en un minuto</p>
          </div>
          <div className="grid place-items-center p-6">
            {qr ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qr} alt={`Código QR de ${b.negocio || 'tu cotizador'}`} className="aspect-square w-full max-w-[260px]" />
            ) : (
              <div className="grid aspect-square w-full max-w-[260px] place-items-center rounded-2xl bg-fondo text-sm text-suave">
                {error ? error.texto : sincronizando || !b.slug ? 'Creando tu enlace…' : 'Preparando…'}
              </div>
            )}
            {enlace && <p className="mt-3 max-w-full break-all text-center text-xs font-semibold text-suave">{enlace.replace(/^https?:\/\//, '')}</p>}
          </div>
          {error && !error.code && (
            <button type="button" onClick={() => { setError(null); guardarAhora().catch((e) => setError({ texto: e.message })) }}
              className="w-full border-t border-linea py-3 text-sm font-bold text-cian-700">Reintentar</button>
          )}
        </motion.div>

        <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-3">
            <Boton onClick={compartir} disabled={!enlace} className="h-12 text-sm"><Share2 size={17} /> Compartir</Boton>
            <Boton variante="suave" onClick={copiar} disabled={!enlace} className="h-12 text-sm">
              {copiado ? <><Check size={17} /> Copiado</> : <><Copy size={17} /> Copiar enlace</>}
            </Boton>
            <Boton variante="suave" onClick={descargar} disabled={!qr} className="h-12 text-sm"><Download size={17} /> Descargar afiche</Boton>
            {enlace ? (
              <a href={enlace} target="_blank" rel="noopener noreferrer" className={claseBoton('suave', 'h-12 text-sm')}><ExternalLink size={17} /> Abrir página</a>
            ) : <span className={cn(claseBoton('suave', 'h-12 text-sm'), 'opacity-40')}><ExternalLink size={17} /> Abrir página</span>}
          </div>

          <form onSubmit={guardarWhatsapp} className="rounded-xl2 border border-white bg-white p-4 shadow-tarjeta">
            <label htmlFor="wa" className="flex items-center gap-2 text-sm font-extrabold"><MessageCircle size={17} className="text-[#25D366]" /> WhatsApp del negocio</label>
            <p className="mt-1 text-[13px] text-suave">Tus clientes te mandan la cotización a este número. Si no lo pones, igual te llegan aquí a Kotiza.</p>
            <div className="mt-3 flex gap-2">
              <input id="wa" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} inputMode="tel" maxLength={20} placeholder="300 123 4567"
                className="h-12 min-w-0 flex-1 rounded-2xl border border-linea px-4 text-[15px] font-semibold outline-none focus:border-cian focus:ring-4 focus:ring-cian/15" />
              <button type="submit" disabled={!cambioWa} className="h-12 rounded-2xl bg-tinta px-4 text-sm font-bold text-white disabled:opacity-30">Guardar</button>
            </div>
            {b.whatsapp && <p className="mt-2 text-xs text-suave">Les abre el chat con +{numeroWhatsapp(b.whatsapp)}</p>}
          </form>

          <Link href="/vista" className="flex items-center gap-3 rounded-xl2 border border-white bg-white/70 px-4 py-3.5 text-sm font-bold transition-colors hover:bg-white">
            <Eye size={18} className="text-cian-700" /> Probar como cliente antes de compartir
          </Link>
        </div>
      </div>
    </>
  )
}

/** Afiche para imprimir o subir a redes (1080 × 1350). */
async function dibujarAfiche({ qr, enlace, nombre, logo, principal, acento }: {
  qr: string; enlace: string; nombre: string; logo: string | null; principal: string; acento: string
}) {
  const W = 1080, H = 1350
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const x = c.getContext('2d')!
  const cargar = (src: string) => new Promise<HTMLImageElement>((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = src })
  const fuente = getComputedStyle(document.body).fontFamily || 'sans-serif'
  const sobre = textoSobre(principal)

  x.fillStyle = '#F4F7FB'; x.fillRect(0, 0, W, H)
  x.fillStyle = principal; x.fillRect(0, 0, W, 430)
  x.globalAlpha = 0.3; x.fillStyle = acento; x.beginPath(); x.arc(W - 80, 40, 260, 0, Math.PI * 2); x.fill(); x.globalAlpha = 1

  let y = 110
  if (logo) {
    const l = await cargar(logo)
    x.fillStyle = '#FFFFFF'; redondo(x, W / 2 - 70, 60, 140, 140, 32); x.fill()
    const k = Math.min(110 / l.width, 110 / l.height)
    x.drawImage(l, W / 2 - (l.width * k) / 2, 130 - (l.height * k) / 2, l.width * k, l.height * k)
    y = 270
  }
  x.fillStyle = sobre; x.textAlign = 'center'
  x.font = `800 ${nombre.length > 24 ? 52 : 64}px ${fuente}`
  x.fillText(nombre, W / 2, y + 20, W - 120)
  x.globalAlpha = 0.8; x.font = `600 36px ${fuente}`; x.fillText('Escanea y cotiza en un minuto', W / 2, y + 85, W - 120); x.globalAlpha = 1

  x.fillStyle = '#FFFFFF'; x.shadowColor = 'rgba(19,45,70,.18)'; x.shadowBlur = 50; x.shadowOffsetY = 20
  redondo(x, 170, 470, 740, 740, 56); x.fill()
  x.shadowColor = 'transparent'
  const q = await cargar(qr)
  x.drawImage(q, 220, 520, 640, 640)

  x.fillStyle = '#132D46'; x.font = `700 30px ${fuente}`
  x.fillText(enlace.replace(/^https?:\/\//, ''), W / 2, 1275, W - 120)
  return c.toDataURL('image/png')
}

function redondo(x: CanvasRenderingContext2D, px: number, py: number, w: number, h: number, r: number) {
  x.beginPath()
  x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r)
  x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath()
}
