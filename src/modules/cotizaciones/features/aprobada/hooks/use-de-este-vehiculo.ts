'use client'

import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { fallo, type ErrorApp, type Resultado } from '@/shared/lib/errores'
import { leerCursor, TOPE_DE_ESTE_VEHICULO } from '@/shared/lib/paginacion'
import { leerDeEsteVehiculo } from '../../../areas/aprobada/composicion.client'
import {
  filasALaVista,
  type FilaDeEsteVehiculo,
  type PaginaLeidaDeEsteVehiculo,
} from '../../../entities/aprobada/de-este-vehiculo'

// Lo leído: sin leer, la primera en camino, leído (con lo que sumó «Ver más») o fallido. `error` es el del último pedido: sin leer es la primera página;
// leído, la de «Ver más» o la relectura (lo leído se queda).
type Estado = {
  fijada: FilaDeEsteVehiculo | null
  esta?: FilaDeEsteVehiculo | null
  filas: FilaDeEsteVehiculo[]
  siguiente: string | null
  leido: boolean
  cargando: boolean
  error: ErrorApp | null
}

const SIN_LEER: Estado = {
  fijada: null,
  filas: [],
  siguiente: null,
  leido: false,
  cargando: false,
  error: null,
}

const NO_PUDIMOS = 'No pudimos cargar las cotizaciones de este vehículo.'

// Llama a `alCambiar` cuando `version` deja de ser la última vista (no en el primer montaje).
function useAlCambiarLaVersion(version: string | undefined, alCambiar: () => void): void {
  const vista = useRef(version)
  const avisar = useEffectEvent(alCambiar)
  useEffect(() => {
    if (vista.current !== version) {
      vista.current = version
      avisar()
    }
  }, [version])
}

// Las páginas de «De este vehículo», de a `TAMANO_DE_ESTE_VEHICULO` por cursor y hasta `TOPE_DE_ESTE_VEHICULO`, con la aprobada primero. La forma es la de
// `usePaginasDelHistorial`: una respuesta que ya no es la del último pedido (otro «Ver más», una relectura, el componente ya no está, el primer montaje de
// `StrictMode`) se descarta, y ese `ultimo` (que sólo crece) es el único guardián. Con `actual` (la cotización que se mira), ésa va primero; con otra `version`
// suya (se guardó, se marcó o se quitó la final) lo leído es viejo y se relee.
export function useDeEsteVehiculo(vehiculoId: string, actual?: string, version?: string) {
  const [estado, setEstado] = useState<Estado>(SIN_LEER)
  const ultimo = useRef(0)
  // Lo que pidió el último pedido (nulo = la primera página): «Reintentar» vuelve a pedir eso, también tras una relectura que falló.
  const ultimoDesde = useRef<string | null>(null)

  // Al desmontarse, lo que va en camino queda viejo. El número sólo crece: uno reutilizado dejaría pasar una respuesta vieja.
  useEffect(
    () => () => {
      ultimo.current += 1
    },
    [],
  )

  // `desde` nulo es la primera página: reemplaza lo leído (la relectura tras aprobar deja ver lo de antes hasta que llega).
  const leer = (desde: string | null) => {
    ultimo.current += 1
    const pedido = ultimo.current
    ultimoDesde.current = desde
    setEstado((antes) => ({ ...antes, cargando: true, error: null }))
    leerDeEsteVehiculo({ vehiculoId, cursor: leerCursor(desde), esta: actual })
      .catch((): Resultado<PaginaLeidaDeEsteVehiculo> => fallo('inesperado', NO_PUDIMOS))
      .then((resultado) => {
        if (pedido !== ultimo.current) {
          return
        }
        setEstado((antes) => {
          if (!resultado.ok) {
            return { ...antes, cargando: false, error: resultado.error }
          }
          const { fijada, esta, filas, siguiente } = resultado.data
          return desde === null
            ? { fijada, esta, filas, siguiente, leido: true, cargando: false, error: null }
            : {
                fijada: antes.fijada,
                esta: antes.esta,
                filas: [...antes.filas, ...filas],
                siguiente,
                leido: true,
                cargando: false,
                error: null,
              }
        })
      })
      .catch(() => undefined)
  }

  useAlCambiarLaVersion(version, () => {
    if (estado.leido || estado.cargando) {
      leer(null)
    }
  })

  const aLaVista = filasALaVista(estado, actual)
  const enElTope = estado.siguiente !== null && aLaVista.length >= TOPE_DE_ESTE_VEHICULO
  const hayMasParaPedir = estado.siguiente !== null && !enElTope
  return {
    ...estado,
    aLaVista,
    // En el tope de lo que se dibuja: hay más, pero no se pide (el aviso manda al listado).
    enElTope,
    hayMasParaPedir,
    // Al montarse (o volver a mostrarse la pantalla, que repite el montaje): lo que iba en camino quedó viejo al desmontarse (`ultimo`) y nunca llegará, así
    // que no cuenta como «en camino»; sin esto, un bloque que se dejó antes de que llegara su lectura volvía a su esqueleto y se quedaba ahí.
    leerAlMontar: () => {
      if (!estado.leido && estado.error === null) {
        leer(null)
      }
    },
    verMas: () => {
      if (hayMasParaPedir && !estado.cargando) {
        leer(estado.siguiente)
      }
    },
    reintentar: () => {
      if (!estado.cargando) {
        leer(estado.leido ? ultimoDesde.current : null)
      }
    },
    // Tras aprobar o deshacer (aquí o en otra isla): la primera página otra vez, para que la nueva aprobada suba.
    releer: () => {
      leer(null)
    },
  }
}

export type DeEsteVehiculoLeido = ReturnType<typeof useDeEsteVehiculo>
