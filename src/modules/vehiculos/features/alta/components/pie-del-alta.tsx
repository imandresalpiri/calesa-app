'use client'

import { Button } from '@/shared/ui/button'
import { ConfirmarDescarte } from '@/shared/ui/confirmar-descarte'
import type { CierreConCambios } from '@/shared/ui/use-cierre-con-cambios'

type Props = {
  // «Crear vehículo» (o «Crear unidad»: el sustantivo del origen).
  etiqueta: string
  idFormulario: string
  enCurso: boolean
  // Cerrar con algo escrito pregunta acá mismo, en el pie (un diálogo de confirmación sería un modal sobre otro). Nulo mientras se lee el
  // acomodo: todavía no hay nada escrito y «Cancelar» cierra.
  salida: CierreConCambios | null
  alCancelar: () => void
}

// El pie del alta de vehículo: «Cancelar» y el único botón, «Crear vehículo» (el envío del formulario: también Enter en un campo), que abre
// «Vehículo creado». `Ctrl/Cmd+S` crea y cierra con un aviso; `Ctrl/Cmd+Enter` crea y deja el alta vacía para el siguiente. Mientras se lee el
// acomodo, el botón espera apagado: el pie no salta al llegar el formulario.
export function PieDelAlta({ etiqueta, idFormulario, enCurso, salida, alCancelar }: Props) {
  if (salida?.confirmando) {
    return <ConfirmarDescarte alSeguir={salida.seguir} alDescartar={salida.descartar} />
  }
  return (
    <div className="flex flex-wrap justify-end gap-2 max-sm:w-full max-sm:[&>button]:min-w-fit max-sm:[&>button]:flex-1">
      <Button variant="ghost" onClick={salida?.intentarCerrar ?? alCancelar} disabled={enCurso}>
        Cancelar
      </Button>
      <Button type="submit" form={idFormulario} disabled={enCurso || salida === null}>
        {enCurso ? 'Creando…' : etiqueta}
      </Button>
    </div>
  )
}
