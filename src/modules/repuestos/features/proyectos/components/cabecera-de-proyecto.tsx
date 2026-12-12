import type { ReactNode } from 'react'
import type { ClienteDeLaCabecera as Cliente } from '../../../entities/proyectos/cliente-de-la-cabecera'
import type { ProyectoDetallado } from '../../../entities/proyectos/detalle'
import type { EstadoDelProyecto as Estado } from '../../../entities/proyectos/estado'
import { AccionesDelProyecto } from './acciones-del-proyecto'
import { ClienteDeLaCabecera } from './cliente-de-la-cabecera'
import { EstadoDelProyecto } from './estado-del-proyecto'
import { LineaDelAp } from './fechas-del-proyecto'
import { MarcoDeLaCabecera } from './marco-de-la-cabecera'
import { ProyectoExterno } from './vehiculo-de-la-cabecera'

type Props = {
  proyecto: ProyectoDetallado
  // El vehículo de un proyecto con vehículo, ya compuesto por `src/app` (`repuestos` no importa `vehiculos`): el bloque de `vehiculos` con las líneas del proyecto, «Vehículo que no
  // puedes ver» o su error con «Reintentar», en su propio `<Suspense>`. Un proyecto externo no lo usa: la cabecera dice sola «Proyecto externo · sin vehículo».
  vehiculo?: ReactNode
  // El cliente ya resuelto por la página (`clienteDeLaCabecera`): el lead, oculto, el nombre escrito o ninguno.
  cliente: Cliente
  estado: Estado
  puedeEditar: boolean
  // La hoja no tiene ítems vivos: sólo así se ofrece eliminar el proyecto (8.09-4).
  sinItems?: boolean
  // El vencimiento AP, con la versión del proyecto con que se leyó, y el día de hoy en la empresa (`AAAA-MM-DD`).
  apVenceEl: string | null
  apActualizadoEn: string
  hoy: string
  // Lo que va debajo de la cabecera (las pestañas o la hoja).
  children?: ReactNode
}

// La cabecera de `/repuestos/[id]` (`docs/UX.md` › «Cabecera»): una tarjeta a todo el ancho. Arriba a la derecha, el número del proyecto, su estado y, con
// `repuestos.editar`, el «⋯» (vencimiento AP, cerrar o reabrir, eliminar); debajo, el cliente —el protagonista— y el vehículo, cada uno entero un enlace a su ficha cuando quien
// mira la ve. Las notas del proyecto, si las hay, debajo de la tarjeta.
export function CabeceraDeProyecto({
  proyecto,
  vehiculo,
  cliente,
  estado,
  puedeEditar,
  sinItems = false,
  apVenceEl,
  apActualizadoEn,
  hoy,
  children,
}: Props) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <div className="grid min-w-0 gap-2">
        <MarcoDeLaCabecera
          superior={
            <>
              <h1 className="text-(length:--text-base) font-semibold tabular-nums">
                Proyecto #{proyecto.numero}
              </h1>
              <EstadoDelProyecto estado={estado} />
              {puedeEditar ? (
                <AccionesDelProyecto
                  id={proyecto.id}
                  numero={proyecto.numero}
                  actualizadoEn={proyecto.actualizadoEn}
                  cerrado={proyecto.cerradoEn !== null}
                  sinItems={sinItems}
                  apVenceEl={apVenceEl}
                  apActualizadoEn={apActualizadoEn}
                />
              ) : null}
            </>
          }
          cliente={<ClienteDeLaCabecera cliente={cliente} />}
          vehiculo={
            proyecto.vehiculoId === null ? (
              <ProyectoExterno etiqueta={proyecto.vehiculoEtiqueta} vin={proyecto.vin}>
                <LineaDelAp apVenceEl={apVenceEl} hoy={hoy} />
              </ProyectoExterno>
            ) : (
              vehiculo
            )
          }
        />
        {proyecto.notas ? (
          <p className="px-2 text-(length:--text-sm) [overflow-wrap:anywhere] text-(--color-ink-soft)">
            <span className="font-medium text-(--color-ink)">Notas: </span>
            {proyecto.notas}
          </p>
        ) : null}
      </div>
      {children}
    </div>
  )
}
