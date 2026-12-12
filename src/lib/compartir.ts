'use client'
import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { ErrorApi } from '@/lib/api'
import { catalogoListo, useBorrador } from '@/lib/borrador'
import { contraste, textoSobre } from '@/lib/colores'

const sitio = () => (process.env.NEXT_PUBLIC_SITE_URL || window.location.origin).replace(/\/$/, '')

/**
 * El enlace público y el QR del cotizador activo, con las acciones para
 * compartirlo (copiar, compartir, WhatsApp, afiche). Si el negocio aún no
 * está guardado en el servidor, lo guarda para que exista el enlace.
 */
export function useCompartir() {
  const { borrador: b, listo, guardarAhora, marcar, sincronizando } = useBorrador()
  const [qr, setQr] = useState<string | null>(null)
  const [error, setError] = useState<{ texto: string; code?: string } | null>(null)
  const [copiado, setCopiado] = useState(false)
  const hayCatalogo = catalogoListo(b)

  const publicar = () => {
    setError(null)
    return guardarAhora().catch((e) => setError({ texto: e instanceof Error ? e.message : 'No pudimos crear tu enlace', code: e instanceof ErrorApi ? e.code : undefined }))
  }

  useEffect(() => {
    if (!listo || !hayCatalogo || b.slug) return
    publicar()
  }, [listo, hayCatalogo, b.slug, b.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const enlace = b.slug && typeof window !== 'undefined' ? `${sitio()}/c/${b.slug}` : null
  const tinta = contraste(b.marca.principal, '#FFFFFF') >= 4.5 ? b.marca.principal : '#132D46'

  useEffect(() => {
    if (!enlace) { setQr(null); return }
    QRCode.toDataURL(enlace, { margin: 1, width: 640, errorCorrectionLevel: 'M', color: { dark: tinta, light: '#FFFFFF' } }).then(setQr).catch(() => setQr(null))
  }, [enlace, tinta])

  const nombre = b.negocio || 'nosotros'
  const mensaje = `Cotiza con ${nombre} en un minuto:`
  const compartido = () => marcar(b.id, { compartido: true })

  const copiar = async () => {
    if (!enlace) return false
    try { await navigator.clipboard.writeText(enlace); setCopiado(true); compartido(); setTimeout(() => setCopiado(false), 1800); return true } catch { return false }
  }
  const compartir = async () => {
    if (!enlace) return
    if (navigator.share) {
      try { await navigator.share({ title: b.negocio || 'Cotiza aquí', text: mensaje, url: enlace }); compartido() } catch { /* canceló */ }
    } else await copiar()
  }
  /** Abre WhatsApp con el mensaje y el enlace listos para mandar a un cliente o a un estado. */
  const porWhatsapp = () => {
    if (!enlace) return
    window.open(`https://wa.me/?text=${encodeURIComponent(`${mensaje} ${enlace}`)}`, '_blank', 'noopener,noreferrer')
    compartido()
  }
  const descargar = async () => {
    if (!enlace || !qr) return false
    try {
      const url = await dibujarAfiche({ qr, enlace, nombre: b.negocio || 'Cotiza aquí', logo: b.marca.logo, principal: b.marca.principal, acento: b.marca.acento })
      const a = document.createElement('a')
      a.href = url
      a.download = `qr-${b.slug}.png`
      a.click()
      compartido()
      return true
    } catch { return false }
  }

  return { enlace, qr, error, publicar, copiar, compartir, porWhatsapp, descargar, copiado, sincronizando, hayCatalogo }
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
