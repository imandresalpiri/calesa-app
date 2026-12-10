import { CircleCheckIcon } from 'lucide-react'
import { EstadoVacio } from '@/shared/ui/estados'
import { TARJETA_DEL_GRUPO } from './aspecto-del-grupo'

// Nada pendiente hoy en el origen: todos los grupos que ve quien mira están vacíos. Centrado y con el alto de un grupo lleno. Sin acción: la cadena está justo arriba.
export function BandejaVacia() {
  return (
    <div className={`${TARJETA_DEL_GRUPO} grid min-h-92 content-center`}>
      <EstadoVacio
        compacto
        Icono={CircleCheckIcon}
        titulo="Nada pendiente hoy"
        descripcion="No hay vehículos demorados ni documentos esperando."
      />
    </div>
  )
}
