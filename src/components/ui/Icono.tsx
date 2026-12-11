import {
  Activity, AirVent, Apple, ArrowUpDown, Bike, Brain, Car, Cctv, Code2, Droplets, Factory, FlaskConical, HardHat, HeartPulse,
  Laptop, PaintRoller, PartyPopper, Refrigerator, Scale, ScanLine, Scissors, SlidersHorizontal, Smartphone, Smile, Sparkles,
  Stethoscope, Syringe, WashingMachine, Wrench, Zap, Circle, type LucideProps,
} from 'lucide-react'

/** Íconos que el catálogo nombra por texto (campo "icono"). */
const MAPA = {
  Activity, AirVent, Apple, ArrowUpDown, Bike, Brain, Car, Cctv, Code2, Droplets, Factory, FlaskConical, HardHat, HeartPulse,
  Laptop, PaintRoller, PartyPopper, Refrigerator, Scale, ScanLine, Scissors, SlidersHorizontal, Smartphone, Smile, Sparkles,
  Stethoscope, Syringe, WashingMachine, Wrench, Zap,
} as const

export function Icono({ nombre, ...p }: { nombre: string } & LucideProps) {
  const C = (MAPA as Record<string, typeof Circle>)[nombre] ?? Circle
  return <C {...p} />
}
