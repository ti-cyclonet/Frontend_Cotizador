/** Fondo vivo: manchas de color que flotan muy despacio detrás del contenido. */
export function Fondo() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-fondo">
      <div className="absolute -left-32 -top-40 h-[28rem] w-[28rem] animate-flotar rounded-full bg-cian/20 blur-3xl" />
      <div className="absolute -right-40 top-1/3 h-[26rem] w-[26rem] animate-flotar rounded-full bg-tinta/10 blur-3xl [animation-delay:-5s]" />
      <div className="absolute -bottom-48 left-1/4 h-[22rem] w-[22rem] animate-flotar rounded-full bg-chispa/10 blur-3xl [animation-delay:-9s]" />
      <div className="absolute inset-0 bg-[radial-gradient(rgba(19,45,70,.06)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent_70%)]" />
    </div>
  )
}
