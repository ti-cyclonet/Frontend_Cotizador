'use client'
import { useRef, useState } from 'react'
import { Camera, LoaderCircle, Trash2 } from 'lucide-react'
import { urlFoto, type FotosNegocio } from '@/lib/fotos'
import { Boton } from '@/components/ui/Boton'
import { Hoja } from '@/components/ui/Hoja'
import { useAviso } from './Aviso'

/** Agregar, ver, cambiar o quitar la foto de un servicio del catálogo. */
export function FotoServicio({ codigo, nombre, f }: { codigo: string; nombre: string; f: FotosNegocio }) {
  const version = f.fotos[codigo]
  const entrada = useRef<HTMLInputElement>(null)
  const avisar = useAviso()
  const [ocupado, setOcupado] = useState(false)
  const [abierta, setAbierta] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function hacer(accion: () => Promise<void>, listo: string) {
    setOcupado(true); setError(null)
    try { await accion(); setAbierta(false); avisar(listo) } catch (e) { setError((e as Error).message) } finally { setOcupado(false) }
  }
  const elegir = () => entrada.current?.click()

  return (
    <div className="pb-3 pl-[3.25rem] pr-3 sm:pl-14">
      <input ref={entrada} type="file" accept="image/*" className="hidden" aria-label={`Foto de ${nombre}`}
        onChange={(e) => { const a = e.target.files?.[0]; e.target.value = ''; if (a) hacer(() => f.subir(codigo, a), 'Foto guardada') }} />
      <button type="button" disabled={ocupado} onClick={() => (version ? setAbierta(true) : elegir())} aria-label={version ? `Ver la foto de ${nombre}` : `Agregar foto a ${nombre}`}
        className="inline-flex items-center gap-2 rounded-xl text-xs font-bold text-cian-700 disabled:opacity-60">
        {version
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={urlFoto(f.slug, codigo, version, true)} alt="" loading="lazy" className="h-12 w-16 rounded-lg bg-fondo object-cover" />
          : ocupado ? <LoaderCircle size={15} className="animate-spin" /> : <Camera size={15} />}
        {ocupado ? 'Guardando…' : version ? 'Cambiar o quitar foto' : 'Agregar foto'}
      </button>
      {error && !abierta && <p role="alert" className="mt-1 text-xs font-semibold text-chispa-600">{error}</p>}

      <Hoja abierta={abierta} alCerrar={() => setAbierta(false)} titulo={`Foto de ${nombre}`}>
        <h2 className="pr-10 text-lg font-extrabold leading-snug">{nombre}</h2>
        {version && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={urlFoto(f.slug, codigo, version)} alt={nombre} className="mt-4 aspect-[4/3] w-full rounded-2xl bg-fondo object-cover" />
        )}
        {error && <p role="alert" className="mt-3 text-sm font-semibold text-chispa-600">{error}</p>}
        <div className="mb-3 mt-4 grid grid-cols-2 gap-2.5">
          <Boton onClick={elegir} disabled={ocupado} className="h-12 text-sm">{ocupado ? <LoaderCircle size={17} className="animate-spin" /> : <Camera size={17} />} Cambiar</Boton>
          <Boton variante="suave" onClick={() => hacer(() => f.quitar(codigo), 'Foto quitada')} disabled={ocupado} className="h-12 text-sm"><Trash2 size={17} /> Quitar</Boton>
        </div>
      </Hoja>
    </div>
  )
}
