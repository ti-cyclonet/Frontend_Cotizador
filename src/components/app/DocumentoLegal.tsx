'use client'
import { legalDocument, type LegalDocKey } from '@/lib/legal'
import { Hoja } from '@/components/ui/Hoja'

/** Términos de Kotiza o autorización de datos, para leerlos antes de aceptar. */
export function DocumentoLegal({ clave, alCerrar }: { clave: LegalDocKey | null; alCerrar: () => void }) {
  const doc = legalDocument(clave)
  return (
    <Hoja abierta={!!doc} alCerrar={alCerrar} titulo={doc?.title ?? 'Documento'}>
      {doc && (
        <article className="pb-4 pt-1 text-sm leading-relaxed text-suave">
          <h2 className="pr-10 text-xl font-extrabold text-tinta">{doc.title}</h2>
          <p className="mt-1 text-xs">Versión {doc.version}</p>
          <p className="mt-4">{doc.intro}</p>
          {doc.sections.map((s) => (
            <section key={s.heading} className="mt-5">
              <h3 className="font-extrabold text-tinta">{s.heading}</h3>
              {s.paragraphs?.map((p) => <p key={p} className="mt-2">{p}</p>)}
              {s.items && <ul className="mt-2 list-disc space-y-1.5 pl-5">{s.items.map((i) => <li key={i}>{i}</li>)}</ul>}
            </section>
          ))}
        </article>
      )}
    </Hoja>
  )
}
