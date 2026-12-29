import {
  Activity, AirVent, Apple, ArrowUpDown, Bike, Brain, Car, Cctv, Code2, Droplets, Factory, FlaskConical, HardHat, HeartPulse,
  Laptop, PaintRoller, PartyPopper, Refrigerator, Scale, ScanLine, Scissors, SlidersHorizontal, Smartphone, Smile, Sparkles,
  Stethoscope, Syringe, WashingMachine, Wrench, Zap, Tv, Wifi, Truck, SprayCan, Sun, Waves, Bug, Trees, Sofa, Circle,
  Armchair, Cake, Camera, ClipboardList, Disc3, Flower2, Gift, Landmark, Music, Presentation, Users, UtensilsCrossed, Wine,
  Brush, Droplet, Eye, Feather, Gem, Hand, Palette, PenTool, UserRound, BedDouble, Bus, Coffee, Compass, Luggage,
  MapPinned, Mountain, Palmtree, Tent, Ticket, Wind, type LucideProps,
} from 'lucide-react'

/** Íconos que el catálogo nombra por texto (campo "icono"). */
const MAPA = {
  Activity, AirVent, Apple, ArrowUpDown, Bike, Brain, Car, Cctv, Code2, Droplets, Factory, FlaskConical, HardHat, HeartPulse,
  Laptop, PaintRoller, PartyPopper, Refrigerator, Scale, ScanLine, Scissors, SlidersHorizontal, Smartphone, Smile, Sparkles,
  Stethoscope, Syringe, WashingMachine, Wrench, Zap, Tv, Wifi, Truck, SprayCan, Sun, Waves, Bug, Trees, Sofa,
  Armchair, Cake, Camera, ClipboardList, Disc3, Flower2, Gift, Landmark, Music, Presentation, Users, UtensilsCrossed, Wine,
  Brush, Droplet, Eye, Feather, Gem, Hand, Palette, PenTool, UserRound, BedDouble, Bus, Coffee, Compass, Luggage,
  MapPinned, Mountain, Palmtree, Tent, Ticket, Wind,
} as const

export function Icono({ nombre, ...p }: { nombre: string } & LucideProps) {
  const C = (MAPA as Record<string, typeof Circle>)[nombre] ?? Circle
  return <C {...p} />
}
