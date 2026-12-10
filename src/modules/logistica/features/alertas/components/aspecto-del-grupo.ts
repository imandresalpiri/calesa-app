import {
  AnchorIcon,
  CalendarClockIcon,
  ClockAlertIcon,
  FileCheckIcon,
  GavelIcon,
  LockIcon,
  ShipIcon,
  type LucideIcon,
} from 'lucide-react'
import type { GrupoDeLaBandeja, UrgenciaDelGrupo } from '../../../entities/alertas/grupos'

// Cómo se reconoce cada grupo de un vistazo: su ícono, el color de su urgencia y la tarjeta que comparten el grupo y su esqueleto.
export const ICONO_DE_LOS_GRUPOS: Readonly<Record<GrupoDeLaBandeja, LucideIcon>> = {
  demorados: ClockAlertIcon,
  trabados: LockIcon,
  por_aprobar: FileCheckIcon,
  por_vencer: CalendarClockIcon,
  llegadas: AnchorIcon,
  salidas: ShipIcon,
  sin_resolver: GavelIcon,
}

export const TINTE_DE_LA_URGENCIA: Readonly<Record<UrgenciaDelGrupo, string>> = {
  alta: 'bg-(--color-peligro-soft) text-(--color-peligro-ink)',
  media: 'bg-(--color-aviso-soft) text-(--color-aviso-ink)',
  baja: 'bg-(--color-info-soft) text-(--color-info-ink)',
}

export const TARJETA_DEL_GRUPO =
  '@container min-w-0 overflow-hidden rounded-(--radius-card) border border-(--color-line) bg-(--color-surface)'
