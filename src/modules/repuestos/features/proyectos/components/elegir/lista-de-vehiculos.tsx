'use client'

import { useCallback, type Ref } from 'react'
import { Button } from '@/shared/ui/button'
import {
  MINIMO_PARA_BUSCAR_VEHICULOS,
  type VehiculoEnLista,
} from '../../../../entities/proyectos/elegibles'
import { useListaParaElegir } from '../../hooks/use-lista-para-elegir'
import type { VehiculosConProyecto } from '../../hooks/use-vehiculos-con-proyecto'
import { EnlaceAlProyecto, FilaDeVehiculo, type NombreDelOrigen } from './fila-de-vehiculo'
import { ListaParaElegir } from './lista-para-elegir'

export const VER_DE_TODOS = 'Ver de todos los orígenes'
export const BUSCAR_EN_TODOS = 'Buscar en todos los orígenes'

export type AmbitoDeVehiculos = {
  // Dónde se busca. Estable mientras no cambia.
  origenes: readonly string[]
  // El nombre del origen que filtra; nulo si se ven todos.
  filtra: string | null
  alVerTodos: () => void
}

type Props = {
  vehiculos: VehiculosConProyecto
  ambito: AmbitoDeVehiculos
  nombreDelOrigen: NombreDelOrigen
  error?: string
  disabled: boolean
  contenedor: Ref<HTMLDivElement>
  alElegir: (vehiculo: VehiculoEnLista) => void
}

function SinVehiculos({ buscado, ambito }: { buscado: string; ambito: AmbitoDeVehiculos }) {
  const donde = ambito.filtra === null ? '' : ` en ${ambito.filtra}`
  return (
    <>
      <p>
        {buscado === ''
          ? `Todavía no hay vehículos${donde}.`
          : `No hay vehículos con «${buscado}».`}
      </p>
      {ambito.filtra === null ? null : (
        <Button
          type="button"
          variant="outline"
          className="min-h-11 text-(--color-ink)"
          onClick={ambito.alVerTodos}
        >
          {buscado === '' ? VER_DE_TODOS : BUSCAR_EN_TODOS}
        </Button>
      )}
    </>
  )
}

// La lista de vehículos del alta: miniatura, nombre, VIN o lote, origen y cliente; el que ya tiene proyecto lo dice, con su enlace, y no se elige.
export function ListaDeVehiculos({ contenedor, ...props }: Props) {
  const { vehiculos, ambito, nombreDelOrigen } = props
  const { origenes } = ambito
  const { leer: leerVehiculos } = vehiculos
  const leer = useCallback(
    (texto: string | null, signal: AbortSignal) => leerVehiculos({ texto, origenes, signal }),
    [leerVehiculos, origenes],
  )
  const lista = useListaParaElegir({
    leer,
    interpretar: vehiculos.interpretar,
    deshabilitada: (v: VehiculoEnLista) => v.proyecto !== null,
    alElegir: props.alElegir,
  })
  const buscado = vehiculos.interpretar(lista.texto) ?? ''
  return (
    <div ref={contenedor} className="min-w-0">
      <ListaParaElegir
        etiqueta="Vehículo"
        nombreDeLaLista="Vehículos"
        nombre="vehiculoId"
        marcador="Título, VIN o lote"
        error={props.error}
        disabled={props.disabled}
        lista={lista}
        deshabilitada={(v) => v.proyecto !== null}
        dibujar={(v) => (
          <FilaDeVehiculo vehiculo={v} proyecto={v.proyecto} nombreDelOrigen={nombreDelOrigen} />
        )}
        // El enlace, bajo el texto de su fila (después de la miniatura).
        debajo={(v) =>
          v.proyecto ? (
            <div className="-mt-1.5 ml-17">
              <EnlaceAlProyecto proyecto={v.proyecto} />
            </div>
          ) : null
        }
        vacio={<SinVehiculos buscado={buscado} ambito={ambito} />}
        minimo={MINIMO_PARA_BUSCAR_VEHICULOS}
        alto="h-[max(15rem,calc(100dvh-28rem))] md:h-80"
      />
    </div>
  )
}
