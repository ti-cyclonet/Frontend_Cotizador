import type { Metadata, Viewport } from 'next'
import { Plus_Jakarta_Sans } from 'next/font/google'
import { Proveedores } from '@/components/Proveedores'
import { Fondo } from '@/components/ui/Fondo'
import './globals.css'

const fuente = Plus_Jakarta_Sans({ subsets: ['latin'], weight: ['400', '500', '600', '700', '800'], variable: '--fuente', display: 'swap' })

export const metadata: Metadata = {
  title: { default: 'Kotiza · Cotizador inteligente', template: '%s · Kotiza' },
  description: 'Crea tu cotizador en minutos: tus clientes responden unas preguntas, ven su precio aproximado y tú cierras el trato por chat.',
  applicationName: 'Kotiza',
  manifest: '/manifest.json',
  appleWebApp: { capable: true, title: 'Kotiza', statusBarStyle: 'default' },
  icons: {
    icon: [{ url: '/iconos/favicon.svg', type: 'image/svg+xml' }, { url: '/iconos/icono-192.png', sizes: '192x192', type: 'image/png' }],
    apple: [{ url: '/iconos/apple-touch-icon.png', sizes: '180x180' }],
  },
  formatDetection: { telephone: false },
}

export const viewport: Viewport = {
  themeColor: '#F4F7FB',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CO" className={fuente.variable}>
      <body className="min-h-dvh font-sans">
        <Fondo />
        <Proveedores>{children}</Proveedores>
        {/* Saludo de Navidad de CycloNet (1 dic a 6 ene; se apaga solo) */}
        <script src="/navidad/saludo-navidad.js" defer />
      </body>
    </html>
  )
}
