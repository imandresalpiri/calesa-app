'use client'

import { useMemo } from 'react'
import type { LecturaDelAcomodo } from '@/shared/lib/acomodo/forma'
import { AcomodoEditable } from '@/shared/ui/acomodo/acomodo-editable'
import type { ComoSeGuarda } from '@/shared/ui/acomodo/use-guardar-acomodo'
import { olvidarAltaDelOrigen } from '../../../composicion.client'
import type { CategoriaDeVehiculo } from '../../../entities/campo'
import {
  modeloDelAlta,
  type CampoDelAlta,
  type TipoDeOrigenDelAlta,
} from '../../../entities/modelo-del-alta'
import { guardarAcomodoDelAltaDeVehiculo } from '../actions/guardar-acomodo-del-alta'
import { ControlDeMuestra } from './control-de-muestra'

export type DatosDelAcomodo = {
  origen: { id: string; tipo: TipoDeOrigenDelAlta }
  // Todo el layout del origen (también los campos apagados: el modelo los salta) y sus categorías, para la muestra.
  campos: readonly CampoDelAlta[]
  categorias: readonly CategoriaDeVehiculo[]
  // Si la consulta de subastas está encendida (en uno de subasta): sin ella, el bloque de la subasta es el aviso.
  apibara: boolean
  // Los enlaces por alta guardados: la muestra de «Traer de la subasta» dibuja su forma.
  enlacesPorAlta: number
  lectura: LecturaDelAcomodo
  actualizadoEn: string
}

// La pestaña «Alta» de un origen: el editor compartido del acomodo (`@/shared/ui/acomodo`) con el modelo del alta de vehículo de ese origen y sus
// controles de muestra. Lo guardado lo lee el próximo alta de esta pestaña del navegador (`olvidarAltaDelOrigen()`); el borrador es por origen.
export function AcomodoDelAltaDeVehiculo({
  origen,
  campos,
  categorias,
  apibara,
  enlacesPorAlta,
  lectura,
  actualizadoEn,
}: DatosDelAcomodo) {
  const modelo = useMemo(
    () => modeloDelAlta({ tipo: origen.tipo, apibara, campos }),
    [origen.tipo, apibara, campos],
  )
  const comoSeGuarda = useMemo<ComoSeGuarda>(
    () => ({
      guardar: (entrada) => guardarAcomodoDelAltaDeVehiculo({ ...entrada, origenId: origen.id }),
      claveDelBorrador: `acomodo-del-alta-de-vehiculo:${origen.id}`,
      alGuardar: () => {
        olvidarAltaDelOrigen(origen.id)
      },
    }),
    [origen.id],
  )
  const muestra = useMemo(
    () => ({ tipo: origen.tipo, categorias, apibara, enlacesPorAlta }),
    [origen.tipo, categorias, apibara, enlacesPorAlta],
  )
  return (
    <AcomodoEditable
      lectura={lectura}
      actualizadoEn={actualizadoEn}
      modelo={modelo}
      dibujarMuestra={(control) => <ControlDeMuestra control={control} muestra={muestra} />}
      comoSeGuarda={comoSeGuarda}
    />
  )
}
