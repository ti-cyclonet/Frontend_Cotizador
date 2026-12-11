import { Protegido } from '@/components/app/Protegido'

/** Pide la cuenta CycloNet antes de configurar el cotizador. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <Protegido>{children}</Protegido>
}
