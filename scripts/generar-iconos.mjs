// Genera los íconos de la PWA a partir de la K de Kotiza (npm run iconos)
import sharp from 'sharp'
import { mkdirSync, writeFileSync } from 'node:fs'

const TINTA = '#132D46', CIAN = '#08B4D6', CHISPA = '#FE5F38'
const TRAZOS = ['M38.9 132V16.1H82.4V96', 'M82.4 145V216.9H38.9V188Z', 'M107.5 160 160 215.5H214.5L147 140.5 195.6 92V47.5H153L103 97.5 112 106.5', 'M184.5 60.5 172 73']
const GRAFICA = 'M25.75 158.75 76.25 106.25 107.5 136.25 160 85'
const NODOS = [[25.75, 158.75], [76.25, 106.25]]

/** La K dentro de un lienzo cuadrado: `escala` = qué tanto del lienzo ocupa. */
function svg({ tam, fondo = null, escala = 0.72, radio = 0 }) {
  const lado = 232 / escala
  const off = (lado - 232) / 2
  const vb = `${5.5 - off} ${0.5 - off} ${lado} ${lado}`
  const r = (radio / tam) * lado
  const k = TRAZOS.map((d) => `<path d="${d}"/>`).join('')
  const knock = `<path d="${GRAFICA}" stroke="#000" stroke-width="23" stroke-linecap="round" stroke-linejoin="round" fill="none"/>` +
    NODOS.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="20.25" fill="#000"/>`).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${tam}" height="${tam}" viewBox="${vb}">` +
    (fondo ? `<rect x="${5.5 - off}" y="${0.5 - off}" width="${lado}" height="${lado}" rx="${r}" fill="${fondo}"/>` : '') +
    `<defs><mask id="m" maskUnits="userSpaceOnUse" x="-400" y="-400" width="1100" height="1100"><rect x="-400" y="-400" width="1100" height="1100" fill="#fff"/>${knock}</mask></defs>` +
    `<g mask="url(#m)" fill="none" stroke="${TINTA}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round">${k}</g>` +
    `<path d="${GRAFICA}" fill="none" stroke="${CIAN}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>` +
    NODOS.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13.75" fill="${CIAN}"/>`).join('') +
    `<circle cx="216.25" cy="24.5" r="14.5" fill="${CHISPA}"/></svg>`
}

mkdirSync('public/iconos', { recursive: true })
writeFileSync('public/iconos/favicon.svg', svg({ tam: 64, escala: 0.96 }))

const png = (nombre, opciones) => sharp(Buffer.from(svg(opciones))).png().toFile(`public/iconos/${nombre}`)

await Promise.all([
  png('icono-192.png', { tam: 192, fondo: '#FFFFFF', escala: 0.7, radio: 40 }),
  png('icono-512.png', { tam: 512, fondo: '#FFFFFF', escala: 0.7, radio: 108 }),
  // Maskable: el sistema recorta; la K queda dentro de la zona segura (80 %)
  png('icono-maskable-512.png', { tam: 512, fondo: '#FFFFFF', escala: 0.58 }),
  png('apple-touch-icon.png', { tam: 180, fondo: '#FFFFFF', escala: 0.7 }),
  png('favicon-32.png', { tam: 32, escala: 0.96 }),
])
console.log('Íconos listos en public/iconos')
