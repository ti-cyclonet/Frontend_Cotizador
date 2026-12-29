# Frontend_Cotizador · Kotiza

PWA de **Kotiza, cotizador inteligente** (ecosistema CycloNet). Next.js 15 + Tailwind + Framer Motion, instalable (next-pwa).

El negocio (tenant) configura aquí su cotizador, revisa las cotizaciones de sus clientes, las aprueba y las lleva a una agenda interna o externa.

Hoy tiene:

- **Inicio** (`/`): presentación breve con una cotización de ejemplo animada.
- **Empezar** (`/empezar`): el negocio elige su sector (salud, mantenimiento, eventos, belleza o turismo), sus especialidades y arma su catálogo de **unidades constructivas** con precios sugeridos del mercado que puede ajustar. El borrador se guarda en el navegador mientras no hay cuenta.

- **Backend:** [Backend_Cotizador](https://github.com/ti-cyclonet/Backend_Cotizador) (puerto 4400).
- **Authoriza:** inicio de sesión y roles del ecosistema (pendiente).

## Arrancar en local

```bash
npm install
cp .env.example .env.local   # NEXT_PUBLIC_API_URL=http://localhost:4400/api
npm run dev                  # http://localhost:9300
```

El service worker solo se activa en producción (`npm run build && npm start`).
Los íconos de la PWA salen de la K del logo: `npm run iconos` los regenera en `public/iconos`.

## Marca

Azul tinta `#132D46`, cian `#08B4D6`, naranja chispa `#FE5F38`, fuente Plus Jakarta Sans. La K del logo vive en `src/components/marca/Logo.tsx`.
