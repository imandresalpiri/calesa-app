import {
  BellPlusIcon,
  CalculatorIcon,
  CalendarPlusIcon,
  CarIcon,
  ListChecksIcon,
  MessageSquarePlusIcon,
  UserPlusIcon,
  WrenchIcon,
  type LucideIcon,
} from 'lucide-react'
import type { ClaveDeNuevo } from './catalogo'

// El ícono de cada cosa que «Nuevo» crea: la lista del modal «Nuevo» y el botón de la acción rápida dibujan el mismo.
export const ICONO_DE_NUEVO: Record<ClaveDeNuevo, LucideIcon> = {
  lead: UserPlusIcon,
  vehiculo: CarIcon,
  'vehiculo-al-cotizar': CarIcon,
  cotizacion: CalculatorIcon,
  proyecto: WrenchIcon,
  seguimiento: MessageSquarePlusIcon,
  recordatorio: BellPlusIcon,
  evento: CalendarPlusIcon,
  tarea: ListChecksIcon,
}
