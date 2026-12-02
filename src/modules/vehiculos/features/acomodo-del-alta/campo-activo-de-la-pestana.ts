// Lo que la pestaña «Alta» dice del campo que abre activo, armado en el servidor (al navegador sólo viajan claves y nombres): lo guardado si sigue en
// el alta (si no, «De fábrica»), lo que se puede elegir y el nombre del de fábrica. Nada de React.
import type { AltaDelOrigen } from '../../entities/alta-por-origen'
import {
  campoActivoDeFabrica,
  campoQueAbreActivo,
  opcionesDelCampoActivo,
  type OpcionDelCampoActivo,
} from '../../entities/campo-activo-del-alta'
import { modeloDelAlta, type DatosDelModelo } from '../../entities/modelo-del-alta'
import { nombreDelControl } from '@/shared/lib/acomodo/modelo'
import { DE_FABRICA } from './hooks/de-fabrica'

export type CampoActivoDeLaPestana = {
  guardado: string
  actualizadoEn: string
  opciones: readonly OpcionDelCampoActivo[]
  fabrica: string
}

export function campoActivoDeLaPestana(
  alta: AltaDelOrigen,
  datos: DatosDelModelo,
): CampoActivoDeLaPestana {
  const modelo = modeloDelAlta(datos)
  const opciones = opcionesDelCampoActivo(alta.acomodo, modelo, datos.apibara)
  const claves = opciones.map((opcion) => opcion.clave)
  const fabrica = campoQueAbreActivo({
    propio: null,
    delOrigen: null,
    fabrica: campoActivoDeFabrica(datos.tipo, datos.apibara),
    claves,
  })
  return {
    guardado:
      alta.campoActivo !== null && claves.includes(alta.campoActivo)
        ? alta.campoActivo
        : DE_FABRICA,
    actualizadoEn: alta.campoActivoActualizadoEn,
    opciones,
    fabrica: nombreDelControl(fabrica, modelo),
  }
}
