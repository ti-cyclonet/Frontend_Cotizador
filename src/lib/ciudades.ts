/** Ciudades para sugerir al escribir (se puede escribir cualquier otra). */
export const CIUDADES = [
  'Bogotá', 'Medellín', 'Cali', 'Barranquilla', 'Cartagena', 'Bucaramanga', 'Cúcuta', 'Pereira', 'Manizales', 'Ibagué',
  'Santa Marta', 'Villavicencio', 'Pasto', 'Montería', 'Neiva', 'Armenia', 'Valledupar', 'Popayán', 'Sincelejo', 'Tunja',
  'Riohacha', 'Yopal', 'Florencia', 'Quibdó', 'Soacha', 'Bello', 'Itagüí', 'Envigado', 'Soledad', 'Palmira',
  'Floridablanca', 'Girardot', 'Rionegro', 'Sogamoso', 'Duitama', 'Zipaquirá', 'Chía', 'Tuluá', 'Buenaventura', 'Barrancabermeja',
]

/** Las que salen como atajo en la bienvenida */
export const CIUDADES_RAPIDAS = ['Bogotá', 'Medellín', 'Cali', 'Barranquilla', 'Bucaramanga', 'Cartagena']

export const sinTildes = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

/** Ciudades que coinciden con lo escrito (sin importar tildes): primero las que empiezan igual. */
export function buscarCiudades(texto: string, maximo = 6): string[] {
  const q = sinTildes(texto)
  if (!q) return CIUDADES_RAPIDAS.slice(0, maximo)
  const empiezan = CIUDADES.filter((c) => sinTildes(c).startsWith(q))
  const contienen = CIUDADES.filter((c) => !sinTildes(c).startsWith(q) && sinTildes(c).includes(q))
  return [...empiezan, ...contienen].slice(0, maximo)
}

/** Si lo escrito ya es una ciudad de la lista (sin importar tildes), su nombre bien escrito. */
export function ciudadExacta(texto: string): string | null {
  const q = sinTildes(texto)
  return CIUDADES.find((c) => sinTildes(c) === q) ?? null
}
