import {
  Activity, Apple, Brain, Code2, FlaskConical, HardHat, HeartPulse, PartyPopper, Scale, ScanLine,
  Scissors, SlidersHorizontal, Smile, Sparkles, Stethoscope, Syringe, Circle, type LucideProps,
} from 'lucide-react'

/** Íconos que el catálogo nombra por texto (campo "icono"). */
const MAPA = {
  Activity, Apple, Brain, Code2, FlaskConical, HardHat, HeartPulse, PartyPopper, Scale, ScanLine,
  Scissors, SlidersHorizontal, Smile, Sparkles, Stethoscope, Syringe,
} as const

export function Icono({ nombre, ...p }: { nombre: string } & LucideProps) {
  const C = (MAPA as Record<string, typeof Circle>)[nombre] ?? Circle
  return <C {...p} />
}
