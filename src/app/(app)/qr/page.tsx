'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Check, Copy, Download, ExternalLink, Eye, LayoutGrid, MessageCircle, Share2, Sparkles } from 'lucide-react'
import { useBorrador } from '@/lib/borrador'
import { useCuenta } from '@/lib/cuenta'
import { useCompartir } from '@/lib/compartir'
import { cn } from '@/lib/formato'
import { numeroWhatsapp } from '@/lib/cotizar'
import { Boton, claseBoton } from '@/components/ui/Boton'
import { Cabecera, Vacio } from '@/components/app/Cabecera'
import { useAviso } from '@/components/app/Aviso'
import { TarjetaQr } from '@/components/app/TarjetaQr'

/** El QR y el enlace del cotizador: lo que el negocio pega en su local, redes y WhatsApp. */
export default function MiQr() {
  const { borrador: b, listo, actualizar } = useBorrador()
  const { cuenta } = useCuenta()
  const avisar = useAviso()
  const c = useCompartir()
  const { enlace, qr, error, copiado } = c
  const [whatsapp, setWhatsapp] = useState('')

  useEffect(() => { if (listo) setWhatsapp(b.whatsapp) }, [listo, b.id]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!listo) return null

  if (!c.hayCatalogo) {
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

  const copiar = async () => { if (enlace && !(await c.copiar())) avisar('No pudimos copiar; mantén presionado el enlace') }
  const compartir = () => c.compartir()
  const descargar = async () => { if (!(await c.descargar())) avisar('No pudimos crear la imagen') }

  const cambioWa = whatsapp.replace(/\D/g, '') !== b.whatsapp

  return (
    <>
      <Cabecera titulo="Mi QR" texto="Ponlo en tu local, tus redes o mándalo por chat. Quien lo escanee cotiza solo." />

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,360px)_1fr]">
        <TarjetaQr c={c} />

        <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-3">
            <Boton onClick={compartir} disabled={!enlace} className="h-12 text-sm"><Share2 size={17} /> Compartir</Boton>
            <Boton variante="suave" onClick={c.porWhatsapp} disabled={!enlace} className="h-12 text-sm"><MessageCircle size={17} className="text-[#25D366]" /> Por WhatsApp</Boton>
            <Boton variante="suave" onClick={copiar} disabled={!enlace} className="h-12 text-sm">
              {copiado ? <><Check size={17} /> Copiado</> : <><Copy size={17} /> Copiar enlace</>}
            </Boton>
            <Boton variante="suave" onClick={descargar} disabled={!qr} className="h-12 text-sm"><Download size={17} /> Descargar afiche</Boton>
            {enlace ? (
              <a href={enlace} target="_blank" rel="noopener noreferrer" className={claseBoton('suave', 'col-span-2 h-12 text-sm')}><ExternalLink size={17} /> Abrir mi página</a>
            ) : <span className={cn(claseBoton('suave', 'col-span-2 h-12 text-sm'), 'opacity-40')}><ExternalLink size={17} /> Abrir mi página</span>}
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
