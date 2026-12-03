import { origenVisibleEnElLive, type Sesion } from '@/modules/equipo'
import {
  CLAVE_DE_ORIGEN_DE_LA_CADENA,
  CLAVE_DE_PROYECTO_DE_LA_CADENA,
  elegirElOrigen,
  leerFlujoDeUnProyecto,
  leerFlujosDeRepuestosVisibles,
  origenesOfrecidos,
  type FlujoDeRepuestos,
  type FlujoVisible,
  type VistaDeRepuestos,
} from '@/modules/repuestos'
import { datosO, ok } from '@/shared/lib/errores'
import { unParametro } from '@/shared/lib/rutas'

export type OrigenDeLaPagina = {
  vista: VistaDeRepuestos
  // Todos los flujos que se ven, también los que esta vista no ofrece.
  visibles: FlujoVisible[]
  // Las pestañas.
  ofrecidos: FlujoVisible[]
  // El que se mira; nulo sólo si no hay ninguno.
  elegido: FlujoDeRepuestos | null
  // Si se guarda como «Último origen».
  recordar: boolean
}

// El origen de una vista de `/repuestos`: los flujos que se ven (con el Modo Live, sólo los de los orígenes que muestra, y «Sin vehículo») y cuál se mira (`elegirElOrigen`:
// el de `?proyecto=` en la Cadena, `?origen=`, el último usado o el primero). La persona ya pasó `repuestos.ver`, que no es por origen.
export async function origenDeLaPagina(
  parametros: Record<string, string | string[] | undefined>,
  sesion: Sesion,
  vista: VistaDeRepuestos,
): Promise<OrigenDeLaPagina> {
  const { live } = sesion
  const seMuestra = (flujo: FlujoDeRepuestos) =>
    flujo.origenId === null || origenVisibleEnElLive(live, flujo.origenId)
  const proyecto =
    vista === 'cadena' ? unParametro(parametros[CLAVE_DE_PROYECTO_DE_LA_CADENA]) : undefined
  const [todos, delProyecto] = await Promise.all([
    leerFlujosDeRepuestosVisibles().then(datosO),
    (proyecto === undefined ? Promise.resolve(ok(null)) : leerFlujoDeUnProyecto(proyecto)).then(
      datosO,
    ),
  ])
  const visibles = todos.filter(seMuestra)
  const ofrecidos = origenesOfrecidos(visibles, vista)
  const { flujo, recordar } = elegirElOrigen({
    ofrecidos,
    delProyecto: delProyecto !== null && seMuestra(delProyecto) ? delProyecto : null,
    pedido: unParametro(parametros[CLAVE_DE_ORIGEN_DE_LA_CADENA]),
    ultimo: sesion.preferencias.ultimoOrigenDeRepuestos,
  })
  return { vista, visibles, ofrecidos, elegido: flujo, recordar: recordar && !live.encendido }
}
