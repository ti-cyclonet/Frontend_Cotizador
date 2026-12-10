import { BarraInferior, BarraSuperior, MenuLateral } from '@/components/app/Navegacion'
import { Protegido } from '@/components/app/Protegido'

/** Armazón de la app: menú lateral en computador; barra superior e inferior en el celular. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Protegido>
    <div className="min-h-dvh lg:flex">
      <MenuLateral />
      <BarraSuperior />
      <div className="min-w-0 flex-1">
        <main className="mx-auto max-w-4xl px-5 pb-32 pt-[calc(5rem+env(safe-area-inset-top,0px))] lg:px-10 lg:pb-12 lg:pt-10">
          {children}
        </main>
      </div>
      <BarraInferior />
    </div>
    </Protegido>
  )
}
