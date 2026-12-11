'use client'

import { useMemo, useState } from 'react'
import { Button } from '@/shared/ui/button'
import { MiniaturaDeVehiculo } from '@/shared/ui/miniatura-de-vehiculo'
import { yaTieneProyecto, type VehiculoEnLista } from '../../../../entities/proyectos/elegibles'
import type { Elegido } from '../../../../entities/proyectos/cliente-del-formulario'
import type { PestanaDelAlta } from '../../../../entities/proyectos/pestana-del-alta'
import { useFocoAlElegir } from '../../hooks/use-foco-al-elegir'
import type { VehiculosConProyecto } from '../../hooks/use-vehiculos-con-proyecto'
import { DatosDeVehiculo, EnlaceAlProyecto, type NombreDelOrigen } from './fila-de-vehiculo'
import { ListaDeVehiculos, VER_DE_TODOS, type AmbitoDeVehiculos } from './lista-de-vehiculos'
import { TarjetaDelElegido } from './tarjeta-del-elegido'

type Props = {
  valor: Elegido | null
  // Lo que se sabe del elegido además de su nombre; nulo mientras no llega.
  detalle: VehiculoEnLista | null
  reintentar: (() => void) | null
  alElegir: (vehiculo: VehiculoEnLista | null) => void
  vehiculos: VehiculosConProyecto
  pestana: PestanaDelAlta
  error?: string
  disabled: boolean
}

// En qué orígenes se busca: el de la pestaña de `/repuestos` primero, si usa repuestos, y desde ahí todos los que los usan.
function useAmbito(pestana: PestanaDelAlta) {
  const [todos, setTodos] = useState(false)
  const delOrigen = pestana.origenes.find((o) => o.origenId === pestana.origenId) ?? null
  const hayOtros = delOrigen !== null && pestana.origenes.length > 1
  const filtra = hayOtros && !todos ? delOrigen : null
  const unico = filtra?.origenId ?? null
  // Por sus ids: cada render del servidor trae otro arreglo, y la lista relee sólo si cambia dónde busca.
  const ids = pestana.origenes.map((o) => o.origenId).join(',')
  const origenes = useMemo(() => (unico ?? ids).split(',').filter(Boolean), [unico, ids])
  const ambito: AmbitoDeVehiculos = {
    origenes,
    filtra: filtra?.nombre ?? null,
    alVerTodos: () => {
      setTodos(true)
    },
  }
  return {
    ambito,
    delOrigen: hayOtros ? delOrigen : null,
    alternar: () => {
      setTodos((antes) => !antes)
    },
  }
}

function FiltroDeOrigen({
  nombre,
  filtrando,
  alAlternar,
}: {
  nombre: string
  filtrando: boolean
  alAlternar: () => void
}) {
  return (
    <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 text-(length:--text-sm) text-(--color-ink-soft)">
      <span>{filtrando ? `Sólo de ${nombre}` : 'De todos los orígenes'}</span>
      <Button type="button" variant="link" className="min-h-11 px-0" onClick={alAlternar}>
        {filtrando ? VER_DE_TODOS : `Ver sólo de ${nombre}`}
      </Button>
    </div>
  )
}

function Elegida({
  valor,
  detalle,
  nombreDelOrigen,
  ...props
}: Pick<Props, 'detalle' | 'reintentar' | 'error' | 'disabled'> & {
  valor: Elegido
  nombreDelOrigen: NombreDelOrigen
  cambiar: ReturnType<typeof useFocoAlElegir>['cambiar']
  alCambiar: () => void
}) {
  const proyecto = detalle?.proyecto ?? null
  return (
    <TarjetaDelElegido
      etiqueta="Vehículo"
      titulo={valor.titulo}
      foto={<MiniaturaDeVehiculo ruta={detalle?.portadaRuta ?? null} />}
      detalle={
        detalle ? (
          <>
            <DatosDeVehiculo vehiculo={detalle} nombreDelOrigen={nombreDelOrigen} />
            {proyecto ? (
              <span className="flex flex-wrap items-center gap-x-1 font-medium text-(--color-aviso-ink)">
                {yaTieneProyecto(proyecto)}
                <EnlaceAlProyecto proyecto={proyecto} />
              </span>
            ) : null}
          </>
        ) : null
      }
      {...props}
    />
  )
}

// «Vehículo» del alta: la lista a la vista con su buscador y, elegido, su tarjeta con «Cambiar».
export function ElegirVehiculo(props: Props) {
  const { valor, pestana } = props
  const { cambiar, contenedor, aCambiar, alBuscador } = useFocoAlElegir()
  const { ambito, delOrigen, alternar } = useAmbito(pestana)
  const nombreDelOrigen: NombreDelOrigen = (id) =>
    pestana.origenes.find((o) => o.origenId === id)?.nombre ?? null
  if (valor !== null) {
    return (
      <Elegida
        valor={valor}
        detalle={props.detalle}
        reintentar={props.reintentar}
        nombreDelOrigen={nombreDelOrigen}
        error={props.error}
        disabled={props.disabled}
        cambiar={cambiar}
        alCambiar={() => {
          props.alElegir(null)
          alBuscador()
        }}
      />
    )
  }
  if (pestana.origenes.length === 0) {
    return (
      <p className="text-(length:--text-sm) text-(--color-ink-soft)">
        Ningún origen usa repuestos: crea el proyecto como externo.
      </p>
    )
  }
  return (
    <div className="grid min-w-0 gap-1">
      {delOrigen ? (
        <FiltroDeOrigen
          nombre={delOrigen.nombre}
          filtrando={ambito.filtra !== null}
          alAlternar={alternar}
        />
      ) : null}
      <ListaDeVehiculos
        vehiculos={props.vehiculos}
        ambito={ambito}
        nombreDelOrigen={nombreDelOrigen}
        error={props.error}
        disabled={props.disabled}
        contenedor={contenedor}
        alElegir={(vehiculo) => {
          props.alElegir(vehiculo)
          aCambiar()
        }}
      />
    </div>
  )
}
