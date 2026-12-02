'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useLayoutActivo, type CampoDeLayout } from '@/modules/origenes/client'
import { nombreDelControl } from '@/shared/lib/acomodo/modelo'
import { Button } from '@/shared/ui/button'
import { CampoSeleccion } from '@/shared/ui/campo-seleccion'
import type { AltaParaCrear } from '../../../entities/alta-por-origen'
import {
  campoActivoDeFabrica,
  campoQueAbreActivo,
  opcionesDelCampoActivo,
} from '../../../entities/campo-activo-del-alta'
import {
  LO_DEL_ORIGEN,
  textoDeLoQuePoneElOrigen,
  type OrigenEnElPerfil,
} from '../../../entities/campo-activo-del-perfil'
import { modeloDelAlta } from '../../../entities/modelo-del-alta'
import { useLecturaDelAlta } from '../../alta/hooks/use-lectura-del-alta'

export const idDelSelect = (origenId: string) => `nuevo-vehiculo-abre-en-${origenId}`

type Props = {
  origen: OrigenEnElPerfil
  apibara: boolean
  valor: string
  alElegir: (valor: string) => void
  error: string | undefined
  deshabilitado: boolean
  // El primero del modal: se enfoca al quedar listo.
  primero: boolean
}

type Opcion = { valor: string; etiqueta: string }

// Las opciones de un origen con su layout y su alta ya leídos: lo que pone el origen (nombrado) y cada control que puede abrir activo.
function opcionesLeidas(
  origen: OrigenEnElPerfil,
  apibara: boolean,
  campos: readonly CampoDeLayout[],
  alta: AltaParaCrear,
): Opcion[] {
  const conApibara = origen.tipo === 'subasta' && apibara
  const modelo = modeloDelAlta({ tipo: origen.tipo, apibara: conApibara, campos })
  const opciones = opcionesDelCampoActivo(alta.acomodo, modelo, conApibara)
  const delOrigen = campoQueAbreActivo({
    propio: null,
    delOrigen: alta.campoActivo,
    fabrica: campoActivoDeFabrica(origen.tipo, conApibara),
    claves: opciones.map((opcion) => opcion.clave),
  })
  return [
    {
      valor: LO_DEL_ORIGEN,
      etiqueta: textoDeLoQuePoneElOrigen(nombreDelControl(delOrigen, modelo)),
    },
    ...opciones.map((opcion) => ({ valor: opcion.clave, etiqueta: opcion.nombre })),
  ]
}

// El select de un origen en «Nuevo vehículo abre en»: su layout y su alta se leen al montarse (el alta, un minuto en memoria, la misma que lee el
// alta). Mientras, apagado con lo que ya sabe la página; si el layout no se lee, el motivo y «Reintentar».
export function SelectDelOrigen({
  origen,
  apibara,
  valor,
  alElegir,
  error,
  deshabilitado,
  primero,
}: Props) {
  const { leido, reintentar } = useLayoutActivo(origen.id)
  const lectura = useLecturaDelAlta(origen.id)
  const listo = leido.estado === 'listo' && !lectura.leyendo
  // Al abrir, el select estaba apagado (leía) y el foco inicial del modal cayó en el pie: el primero lo toma al quedar listo, una vez y sólo si
  // la persona no pasó a otro select.
  const enfocado = useRef(false)
  useEffect(() => {
    if (!primero || !listo || enfocado.current) return
    enfocado.current = true
    if (document.activeElement instanceof HTMLSelectElement) return
    document.getElementById(idDelSelect(origen.id))?.focus()
  }, [primero, listo, origen.id])
  const campos = leido.estado === 'listo' ? leido.layout.campos : null
  const opciones = useMemo(
    () =>
      campos !== null && !lectura.leyendo
        ? opcionesLeidas(origen, apibara, campos, lectura.alta)
        : [
            { valor: LO_DEL_ORIGEN, etiqueta: textoDeLoQuePoneElOrigen(null) },
            ...(origen.elegido
              ? [{ valor: origen.elegido.clave, etiqueta: origen.elegido.nombre }]
              : []),
          ],
    [origen, apibara, campos, lectura.leyendo, lectura.alta],
  )
  const fallo = leido.estado === 'error'
  return (
    <div className="grid gap-1.5">
      <CampoSeleccion
        nombre={idDelSelect(origen.id)}
        etiqueta={origen.nombre}
        opciones={opciones}
        value={valor}
        disabled={deshabilitado || !listo}
        onChange={(evento) => {
          alElegir(evento.target.value)
        }}
        error={fallo ? 'No pudimos leer los campos del alta.' : error}
      />
      {fallo ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-[44px] justify-self-start md:min-h-8"
          onClick={reintentar}
        >
          Reintentar
        </Button>
      ) : null}
    </div>
  )
}
