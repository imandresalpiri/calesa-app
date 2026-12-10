import { cn } from 'cn'
import { buttonVariants } from '@/shared/ui/button'

// Un enlace corto de la cabecera de la ficha: un botón secundario, con 44 px de toque en el celular. Va por `cn()`: sin él, el `border-transparent` de la
// base le gana al borde de la variante.
export const ESTILO_DEL_ENLACE_CORTO = cn(
  buttonVariants({ variant: 'outline' }),
  'min-h-11 md:min-h-8',
)
