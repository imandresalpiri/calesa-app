'use client'

import { FalloDeLaBusqueda } from '@/shared/ui/ficha-en-bloques/fallo-de-la-busqueda'
import { LupaDelBloque } from '@/shared/ui/ficha-en-bloques/lupa-del-bloque'
import { SinCoincidencias } from '@/shared/ui/ficha-en-bloques/sin-coincidencias'
import {
  useBusquedaDelBloque,
  type BusquedaDelBloque,
} from '@/shared/ui/ficha-en-bloques/use-busqueda-del-bloque'
import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { useUltimo } from '@/shared/ui/use-ultimo'
import {
  accionesDeLaFila,
  type AnclaDeLead,
  type ContextoDeAcciones,
  type LugarDeRelacionados,
  type ParaRelacionados,
} from '../../../entities/acciones-de-relacionados'
import {
  CLAVE_DE_BUSQUEDA_DE_VEHICULOS,
  conteoDelBloque,
  TEXTO_SIN_VEHICULOS,
  TITULO_DE_VEHICULOS_DEL_LEAD,
  type FilaRelacionada,
  type GrupoDeRelacionados,
  type PresentacionDeRelacionados,
  type RelacionadosDelLead,
  type VehiculoRelacionado,
} from '../../../entities/relacionados'
import { useAccionesDeRelacionados } from '../hooks/use-acciones-de-relacionados'
import {
  useBusquedaDeRelacionados,
  type VistaDeLaBusqueda,
} from '../hooks/use-busqueda-de-relacionados'
import { usePanelDeRelacionados } from '../hooks/use-panel-de-relacionados'
import { DrawerDeRelacionadosDiferido } from './diferidos'
import { EsqueletoDeLosGrupos } from './esqueleto-de-relacionados'
import { FilaDeVehiculo } from './fila-de-vehiculo'
import { Relacionados } from './relacionados'
import type { BusquedaEnLosRelacionados, EncabezadoDeRelacionados } from './relacionados-compactos'
import { VincularOMarcar } from './vincular-o-marcar'

type Props = {
  datos: RelacionadosDelLead
  lugar: LugarDeRelacionados
  para: ParaRelacionados
  // La ficha, compacta.
  presentacion: PresentacionDeRelacionados
}

// Lo que va en lugar de los grupos mientras se busca, si algo.
function enLugarDeLosGrupos(termino: string, vista: VistaDeLaBusqueda, busqueda: Buscadas) {
  if (vista === 'esqueleto') {
    return <EsqueletoDeLosGrupos />
  }
  if (vista === 'fallo') {
    return <FalloDeLaBusqueda alReintentar={busqueda.reintentar} />
  }
  return vista === 'vacio' ? (
    <SinCoincidencias termino={termino} alLimpiar={busqueda.limpiar} />
  ) : null
}

type Buscadas = ReturnType<typeof useBusquedaDeRelacionados> & Pick<BusquedaDelBloque, 'limpiar'>

// Con un término, cómo se dibujan los grupos: lo que va en su lugar, el atenuado mientras lee y lo de siempre para el «⋯» del bloque.
function busquedaEnLosGrupos(
  termino: string | null,
  buscadas: Buscadas,
  deSiempre: RelacionadosDelLead,
): BusquedaEnLosRelacionados<VehiculoRelacionado> | undefined {
  if (termino === null) {
    return undefined
  }
  return {
    enLugar: enLugarDeLosGrupos(termino, buscadas.vista, buscadas),
    leyendo: buscadas.leyendo,
    gruposDeSiempre: deSiempre.grupos,
  }
}

// La cabecera del bloque: la pastilla (al buscar sigue contando todo), la lupa y, con `puedoActuar`, «Vincular o marcar».
function encabezadoDelBloque(
  deSiempre: RelacionadosDelLead,
  busqueda: BusquedaDelBloque,
): EncabezadoDeRelacionados {
  const { puedoActuar } = deSiempre
  return {
    titulo: TITULO_DE_VEHICULOS_DEL_LEAD,
    conteo: conteoDelBloque(deSiempre.grupos),
    accion: puedoActuar ? <VincularOMarcar /> : null,
    salidaDelVacio: puedoActuar ? <VincularOMarcar nombre="Vincular o marcar un vehículo" /> : null,
    lupa: <LupaDelBloque bloque="Vehículos" marcador="Título, VIN o lote" busqueda={busqueda} />,
  }
}

// El bloque «Vehículos» de la ficha del lead (su «Relacionados», con ese nombre en el título y en el índice). Quitar interés y desvincular (con la cartera)
// se hacen en el lugar con «Deshacer»; desvincular sin la cartera confirma en `?panel=desvincular`. Con la cartera y `leads.editar` (`puedoActuar`), la cabecera
// (y el vacío) llevan su botón principal, «Vincular o marcar», que abre el panel de `GestionDelLead` (`?panel=agregar-vehiculo`). La lupa del título (`?buscar_vehiculos=`)
// busca por título, VIN o lote: con un término, los grupos son los de lo encontrado (conteo hasta «10+») y su «Ver todos» también filtra.
export function RelacionadosDeUnLead({ datos: deSiempre, lugar, para, presentacion }: Props) {
  const busqueda = useBusquedaDelBloque(CLAVE_DE_BUSQUEDA_DE_VEHICULOS)
  const buscada = useBusquedaDeRelacionados({ datos: deSiempre, termino: busqueda.termino })
  const { datos } = buscada
  const ancla: AnclaDeLead = { lado: 'lead', leadId: datos.leadId, puedoActuar: datos.puedoActuar }
  const contexto: ContextoDeAcciones = { lugar, ancla, para }
  const acciones = useAccionesDeRelacionados({ lado: 'lead', leadId: datos.leadId })
  const verTodos = usePanelDeRelacionados()
  const ultimoTipo = useUltimo(verTodos.tipo)
  const montarVerTodos = useAbiertoAlgunaVez(verTodos.tipo !== null)
  const filaDe = (fila: FilaRelacionada<VehiculoRelacionado>, clave: string) => (
    <FilaDeVehiculo
      key={clave}
      fila={fila}
      claveDelVisor={clave}
      acciones={accionesDeLaFila(fila, contexto)}
      enCurso={acciones.enCurso}
      alElegir={(accion) => {
        acciones.ejecutar(accion, fila)
      }}
    />
  )
  const claveDe = (fila: FilaRelacionada<VehiculoRelacionado>, tipo: string) =>
    `${tipo}-${fila.contraparte.vehiculoId}${fila.detalle.tipo === 'cotizado' ? `-${fila.detalle.cotizacion.id}` : ''}`
  return (
    <>
      <Relacionados
        presentacion={presentacion}
        encabezado={encabezadoDelBloque(deSiempre, busqueda)}
        busqueda={busquedaEnLosGrupos(
          busqueda.termino,
          { ...buscada, limpiar: busqueda.limpiar },
          deSiempre,
        )}
        vacio={TEXTO_SIN_VEHICULOS}
        grupos={datos.grupos}
        contexto={contexto}
        enCurso={acciones.enCurso}
        alElegir={(accion) => {
          acciones.ejecutar(accion, null)
        }}
        filasDe={(grupo: GrupoDeRelacionados<VehiculoRelacionado>) =>
          grupo.filas.map((fila) => filaDe(fila, claveDe(fila, grupo.tipo)))
        }
        verTodosDe={(grupo) => {
          if (!grupo.hayMas) {
            return null
          }
          return {
            abrir: () => {
              verTodos.abrir(grupo.tipo)
            },
          }
        }}
      />
      {montarVerTodos && ultimoTipo !== null ? (
        <DrawerDeRelacionadosDiferido
          abierto={verTodos.tipo === ultimoTipo}
          alCerrar={verTodos.cerrar}
          lista={{ lado: 'lead', id: datos.leadId, tipo: ultimoTipo, texto: busqueda.termino }}
          sustantivo="vehículos"
          filaDe={(fila) =>
            filaDe(
              fila as FilaRelacionada<VehiculoRelacionado>,
              claveDe(fila as FilaRelacionada<VehiculoRelacionado>, `todos-${ultimoTipo}`),
            )
          }
        />
      ) : null}
    </>
  )
}
