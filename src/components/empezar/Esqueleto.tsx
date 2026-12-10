import { cn } from '@/lib/formato'

/** Bloques grises mientras carga, con un brillo que pasa. */
export function Esqueleto({ filas = 4, alto = 'h-20', className }: { filas?: number; alto?: string; className?: string }) {
  return (
    <div className={cn('grid gap-3', className)} aria-busy="true" aria-label="Cargando">
      {Array.from({ length: filas }).map((_, i) => (
        <div key={i} className={cn('relative overflow-hidden rounded-xl2 bg-white/70', alto)}>
          <div className="absolute inset-y-0 left-0 w-1/2 animate-brillo bg-gradient-to-r from-transparent via-white to-transparent" />
        </div>
      ))}
    </div>
  )
}

export function ErrorCarga({ mensaje, reintentar }: { mensaje: string; reintentar: () => void }) {
  return (
    <div className="rounded-xl2 border border-chispa/30 bg-chispa-50 p-5 text-sm">
      <p className="font-bold text-chispa-600">No pudimos cargar esta parte</p>
      <p className="mt-1 text-suave">{mensaje}</p>
      <button onClick={reintentar} className="mt-3 font-bold text-tinta underline underline-offset-4">Intentar de nuevo</button>
    </div>
  )
}
