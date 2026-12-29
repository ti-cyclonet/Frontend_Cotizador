'use client'
import { useEffect, useState } from 'react'
import { Wrench } from 'lucide-react'
import { cuentaApi, type EstadoMagenta } from '@/lib/api'
import { useSesion } from '@/lib/sesion'
import { Interruptor } from '@/components/ui/Interruptor'
import { useAviso } from '@/components/app/Aviso'

/**
 * Las citas confirmadas se vuelven órdenes de trabajo en Magenta, y los cambios
 * van y vuelven. Solo aparece
 * si la misma cuenta ya usa Magenta (o si está conectada y hay que poder apagarla).
 */
export function ConexionMagenta({ negocioId }: { negocioId: string }) {
  const { token } = useSesion()
  const avisar = useAviso()
  const [m, setM] = useState<EstadoMagenta | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [falla, setFalla] = useState<string | null>(null)

  useEffect(() => {
    let vivo = true
    // Si no se puede consultar, los horarios siguen funcionando igual
    cuentaApi.magenta(token, negocioId).then((r) => { if (vivo) setM(r) }, () => {})
    return () => { vivo = false }
  }, [token, negocioId])

  if (!m || (m.estado !== 'lista' && !m.activa)) return null

  async function cambiar() {
    setOcupado(true); setFalla(null)
    try {
      const r = await cuentaApi.conectarMagenta(token, negocioId, !m!.activa)
      setM(r)
      avisar(r.activa ? 'Conectada con Magenta' : 'Desconectada de Magenta')
    } catch (e) { setFalla((e as Error).message) } finally { setOcupado(false) }
  }

  return (
    <section className="rounded-xl3 border border-white bg-white p-5 shadow-tarjeta">
      <div className="flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <h2 className="flex items-center gap-2 text-base font-extrabold"><Wrench size={18} className="shrink-0 text-cian-700" /> Conectar con Magenta</h2>
          <p className="mt-0.5 text-[13px] leading-snug text-suave">
            {m.activa
              ? <>Cada cita que confirmas crea una orden de trabajo en Magenta{m.nombre ? <>, en la cuenta <b className="break-words">{m.nombre}</b></> : null}. Lo que cambies en una app se actualiza en la otra, y las horas con órdenes no se ofrecen. Tus clientes deben escribir su dirección.</>
              : 'Cada cita que confirmes creará la orden de trabajo, con el cliente, la dirección, los servicios y el precio. Lo que cambies en una app se actualiza en la otra.'}
          </p>
          {m.activa && m.estado === 'sin-respuesta' && <p className="mt-1.5 text-[13px] font-semibold text-chispa-600">Magenta no responde ahora. Tus citas se envían solas cuando vuelva.</p>}
          {m.activa && m.estado === 'sin-cuenta' && <p className="mt-1.5 text-[13px] font-semibold text-chispa-600">No encontramos tu cuenta en Magenta, así que no se están creando órdenes.</p>}
        </div>
        <Interruptor etiqueta="Conectar con Magenta" activo={m.activa} bloqueado={ocupado} alCambiar={cambiar} />
      </div>
      {falla && <p role="alert" className="mt-3 rounded-2xl bg-chispa-50 px-4 py-3 text-sm font-semibold text-chispa-600">{falla}</p>}
    </section>
  )
}
