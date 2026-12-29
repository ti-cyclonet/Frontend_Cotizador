'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { Check, Plus, Sparkles } from 'lucide-react'
import { bienvenidaHecha, catalogoListo, useBorrador } from '@/lib/borrador'
import { useCuenta } from '@/lib/cuenta'
import { cn } from '@/lib/formato'
import { Hoja } from '@/components/ui/Hoja'
import { LogoNegocio } from './LogoNegocio'

const SECTOR: Record<string, string> = { salud: 'Salud', mantenimiento: 'Mantenimiento', eventos: 'Eventos', belleza: 'Belleza', turismo: 'Turismo' }

/** Cambiar de cotizador (negocio o sede) o crear uno nuevo, según el plan. */
export function SelectorNegocio({ abierto, alCerrar }: { abierto: boolean; alCerrar: () => void }) {
  const { negocios, borrador: activo, cambiar, crear } = useBorrador()
  const { cuenta } = useCuenta()
  const router = useRouter()
  const publicados = negocios.filter((n) => n.slug).length
  const tope = cuenta?.plan.negocios ?? 1
  const puedeCrear = publicados < tope

  const nuevo = () => { crear(); alCerrar(); router.push('/bienvenida') }

  return (
    <Hoja abierta={abierto} alCerrar={alCerrar} titulo="Tus cotizadores">
      <div className="pb-2 pt-2">
        <h2 className="pr-10 text-xl font-extrabold">Tus cotizadores</h2>
        <p className="mt-1 text-sm text-suave">Cada negocio o sede tiene su catálogo, su marca y su QR. {cuenta && `Tu plan permite ${tope}.`}</p>
        <ul className="mt-4 grid gap-2">
          {negocios.map((n, i) => {
            const on = n.id === activo.id
            return (
              <motion.li key={n.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <button type="button" onClick={() => { cambiar(n.id); alCerrar(); router.push(bienvenidaHecha(n) ? '/inicio' : '/bienvenida') }}
                  className={cn('flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-colors', on ? 'border-tinta bg-fondo' : 'border-linea hover:border-tinta/30')}>
                  <LogoNegocio negocio={n} className="h-11 w-11 shrink-0 rounded-xl" texto="text-sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-bold">{n.negocio || 'Sin nombre'}</span>
                    <span className="block truncate text-xs text-suave">
                      {n.sector ? SECTOR[n.sector] ?? n.sector : 'Sin sector'} · {n.error === 'LIMITE_NEGOCIOS' ? 'Fuera de tu plan' : n.slug ? 'Publicado' : catalogoListo(n) ? 'Guardando…' : 'Sin terminar'}
                    </span>
                  </span>
                  {on && <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-tinta text-white"><Check size={13} strokeWidth={3} /></span>}
                </button>
              </motion.li>
            )
          })}
        </ul>
        {puedeCrear ? (
          <button type="button" onClick={nuevo}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-linea py-3.5 text-sm font-bold text-tinta/70 transition-colors hover:border-cian hover:text-cian-700">
            <Plus size={17} /> Nuevo cotizador
          </button>
        ) : (
          <Link href="/planes" onClick={alCerrar} className="mt-3 flex items-center gap-3 rounded-2xl bg-cian-50 p-3.5 text-sm font-semibold text-cian-700">
            <Sparkles size={18} className="shrink-0" />
            <span>Para tener más cotizadores, sube de plan.</span>
          </Link>
        )}
      </div>
    </Hoja>
  )
}
