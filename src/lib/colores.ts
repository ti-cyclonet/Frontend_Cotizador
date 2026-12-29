/**
 * Colores de marca a partir del logo, en el navegador (sin subir la imagen).
 * Se reduce el logo a 64×64, se agrupan los píxeles por color y se toman los
 * más frecuentes que no sean fondo (casi blanco o transparente). Con ellos se
 * proponen combinaciones de color principal + acento con buen contraste.
 */

export interface Paleta { principal: string; acento: string }

export const PALETA_KOTIZA: Paleta = { principal: '#132D46', acento: '#08B4D6' }

type RGB = [number, number, number]

const hex = ([r, g, b]: RGB) => '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')
export const aRgb = (h: string): RGB => {
  const m = h.replace('#', '')
  return [parseInt(m.slice(0, 2), 16), parseInt(m.slice(2, 4), 16), parseInt(m.slice(4, 6), 16)]
}

/** Luminancia relativa (WCAG). */
export function luminancia(h: string) {
  const [r, g, b] = aRgb(h).map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export const contraste = (a: string, b: string) => {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}

/** Texto legible sobre un color: blanco o tinta. */
export const textoSobre = (fondo: string) => (contraste(fondo, '#FFFFFF') >= 3 ? '#FFFFFF' : '#132D46')

function aHsl([r, g, b]: RGB): [number, number, number] {
  r /= 255; g /= 255; b /= 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h * 60, s, l]
}
function deHsl(h: number, s: number, l: number): RGB {
  const k = (n: number) => (n + h / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return [f(0) * 255, f(8) * 255, f(4) * 255]
}

/** Oscurece un color hasta que el texto blanco se lea encima (contraste ≥ 4.5). */
export function paraBoton(h: string) {
  let [hh, s, l] = aHsl(aRgb(h))
  let c = h
  for (let i = 0; i < 20 && contraste(c, '#FFFFFF') < 4.5; i++) { l -= 0.04; c = hex(deHsl(hh, s, Math.max(0.05, l))) }
  return c
}

const distancia = (a: RGB, b: RGB) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

/** Colores dominantes del logo (hasta 5), del más al menos frecuente. */
export async function coloresDelLogo(src: string): Promise<string[]> {
  const img = await cargar(src)
  const lado = 64
  const lienzo = document.createElement('canvas')
  lienzo.width = lado; lienzo.height = lado
  const ctx = lienzo.getContext('2d', { willReadFrequently: true })!
  const escala = Math.min(lado / img.width, lado / img.height)
  ctx.drawImage(img, 0, 0, img.width * escala, img.height * escala)
  const { data } = ctx.getImageData(0, 0, lado, lado)

  const cubetas = new Map<string, { suma: RGB; n: number }>()
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 140) continue
    const px: RGB = [data[i], data[i + 1], data[i + 2]]
    const [, s, l] = aHsl(px)
    if (l > 0.93 || (l > 0.85 && s < 0.15)) continue // fondo blanco o casi
    const clave = px.map((v) => v >> 4).join('-')
    const c = cubetas.get(clave) ?? { suma: [0, 0, 0], n: 0 }
    c.suma = [c.suma[0] + px[0], c.suma[1] + px[1], c.suma[2] + px[2]]
    c.n++
    cubetas.set(clave, c)
  }

  const grupos: { rgb: RGB; n: number }[] = []
  for (const { suma, n } of [...cubetas.values()].sort((a, b) => b.n - a.n)) {
    const rgb: RGB = [suma[0] / n, suma[1] / n, suma[2] / n]
    const cerca = grupos.find((g) => distancia(g.rgb, rgb) < 48)
    if (cerca) cerca.n += n
    else grupos.push({ rgb, n })
  }
  return grupos.sort((a, b) => b.n - a.n).slice(0, 5).map((g) => hex(g.rgb))
}

/** Combinaciones sugeridas a partir de los colores del logo. */
export function sugerirPaletas(colores: string[]): Paleta[] {
  if (!colores.length) return [PALETA_KOTIZA]
  const saturacion = (h: string) => aHsl(aRgb(h))[1]
  const porSaturacion = [...colores].sort((a, b) => saturacion(b) - saturacion(a))
  const oscuro = [...colores].sort((a, b) => luminancia(a) - luminancia(b))[0]
  const vivo = porSaturacion[0]
  const otro = porSaturacion.find((c) => c !== vivo) ?? colores.find((c) => c !== vivo) ?? '#132D46'

  const opciones: Paleta[] = [
    { principal: paraBoton(oscuro), acento: vivo === oscuro ? otro : vivo },
    { principal: paraBoton(vivo), acento: otro === vivo ? '#132D46' : otro },
    { principal: '#132D46', acento: vivo },
  ]
  const vistas = new Set<string>()
  return opciones.filter((p) => {
    const k = `${p.principal}|${p.acento}`
    if (vistas.has(k) || p.principal.toLowerCase() === p.acento.toLowerCase()) return false
    vistas.add(k)
    return true
  })
}

/**
 * Reduce el logo para guardarlo (máx. 384 px, WebP o PNG) y devuelve el data URL.
 * Rechaza archivos que no son imagen o de más de 5 MB.
 */
export async function prepararLogo(archivo: File): Promise<string> {
  if (!archivo.type.startsWith('image/')) throw new Error('Elige una imagen (PNG, JPG, WebP o SVG).')
  if (archivo.size > 5 * 1024 * 1024) throw new Error('La imagen pesa más de 5 MB. Prueba con una más liviana.')
  const url = URL.createObjectURL(archivo)
  try {
    const img = await cargar(url)
    const max = 384
    const escala = Math.min(1, max / Math.max(img.width || max, img.height || max))
    const w = Math.max(1, Math.round((img.width || max) * escala))
    const h = Math.max(1, Math.round((img.height || max) * escala))
    const lienzo = document.createElement('canvas')
    lienzo.width = w; lienzo.height = h
    lienzo.getContext('2d')!.drawImage(img, 0, 0, w, h)
    const webp = lienzo.toDataURL('image/webp', 0.9)
    return webp.startsWith('data:image/webp') ? webp : lienzo.toDataURL('image/png')
  } finally {
    URL.revokeObjectURL(url)
  }
}

function cargar(src: string) {
  return new Promise<HTMLImageElement>((ok, mal) => {
    const img = new Image()
    img.onload = () => ok(img)
    img.onerror = () => mal(new Error('No pudimos leer esa imagen.'))
    img.src = src
  })
}

/** Abre la foto y la recorta al centro con esa proporción, para que se vea igual en todos los celulares. */
async function recortar<T>(archivo: File, proporcion: number, usar: (foto: (ancho: number, calidades: number[], tope: number) => string) => T): Promise<T> {
  if (!archivo.type.startsWith('image/')) throw new Error('Elige una foto (JPG, PNG o WebP).')
  if (archivo.size > 12 * 1024 * 1024) throw new Error('La foto pesa más de 12 MB. Prueba con una más liviana.')
  const url = URL.createObjectURL(archivo)
  try {
    const img = await cargar(url)
    const ancho = img.width || 1080
    const alto = img.height || 720
    const recorteW = ancho / alto > proporcion ? alto * proporcion : ancho
    const recorteH = ancho / alto > proporcion ? alto : ancho / proporcion
    return usar((max, calidades, tope) => {
      const w = Math.max(1, Math.round(Math.min(max, recorteW)))
      const h = Math.max(1, Math.round(w / proporcion))
      const lienzo = document.createElement('canvas')
      lienzo.width = w; lienzo.height = h
      const c = lienzo.getContext('2d')!
      // Sin esto, lo transparente sale negro en JPEG
      c.fillStyle = '#FFFFFF'
      c.fillRect(0, 0, w, h)
      c.drawImage(img, (ancho - recorteW) / 2, (alto - recorteH) / 2, recorteW, recorteH, 0, 0, w, h)
      for (const calidad of calidades) {
        const webp = lienzo.toDataURL('image/webp', calidad)
        const foto = webp.startsWith('data:image/webp') ? webp : lienzo.toDataURL('image/jpeg', calidad)
        if (foto.length <= tope) return foto
      }
      throw new Error('No pudimos reducir esa foto. Prueba con otra.')
    })
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Foto de portada reducida en el navegador: máx. 1080 px de ancho, WebP (o JPEG). */
export const prepararPortada = (archivo: File) => recortar(archivo, 3 / 2, (foto) => foto(1080, [0.78, 0.65, 0.5], 650_000))

/** Foto de un servicio: la grande y la miniatura de la lista. Al redibujarla se va la ubicación que guarda el celular. */
export const prepararFoto = (archivo: File) => recortar(archivo, 4 / 3, (foto) => ({
  foto: foto(1080, [0.75, 0.6, 0.45, 0.3], 280_000), mini: foto(240, [0.75, 0.5], 55_000),
}))
