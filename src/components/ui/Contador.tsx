'use client'
import { useEffect, useRef, useState } from 'react'
import { animate, useReducedMotion } from 'framer-motion'

/** Número que sube o baja suave hasta su valor. */
export function Contador({ valor, formato, duracion = 0.8, className }: {
  valor: number
  formato: (n: number) => string
  duracion?: number
  className?: string
}) {
  const [mostrado, setMostrado] = useState(valor)
  const previo = useRef(valor)
  const reducir = useReducedMotion()

  useEffect(() => {
    if (reducir) { setMostrado(valor); previo.current = valor; return }
    const c = animate(previo.current, valor, {
      duration: duracion,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setMostrado(v),
    })
    previo.current = valor
    return () => c.stop()
  }, [valor, duracion, reducir])

  return <span className={className}>{formato(mostrado)}</span>
}
