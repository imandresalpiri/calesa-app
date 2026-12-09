'use client'

import { useMemo } from 'react'
import type { CampoDeLayout, Categoria, OrigenResumen } from '@/modules/origenes/client'
import { aplicarElAcomodo } from '@/shared/lib/acomodo/modelo'
import { useAtajo } from '@/shared/ui/atajos'
import { TRAER_DE_LA_SUBASTA, modeloDelAlta } from '../../../entities/modelo-del-alta'
import type { Vehiculo } from '../../../entities/vehiculo'
import { useLecturaDelAlta } from '../hooks/use-lectura-del-alta'
import { EdicionCargada } from './edicion-cargada'
import { EsqueletoDelAlta } from './esqueleto-del-alta'
import { EnElPie, useMarcoDelModal } from './marco-del-alta'
import { PieDelAlta } from './pie-del-alta'

type Props = {
  origen: OrigenResumen
  campos: readonly CampoDeLayout[]
  categorias: readonly Categoria[]
  vehiculo: Vehiculo
  abierto: boolean
  alCerrar: () => void
}

// La edición no trae de la subasta ni recibe enlaces: «Actualizar los datos» vive en el «⋯» del vehículo.
const OCULTOS = [TRAER_DE_LA_SUBASTA]

// Mientras se lee el acomodo del origen: el esqueleto y el pie con el botón apagado. `Ctrl/Cmd+S` no abre «Guardar página».
function Esperando({
  modelo,
  etiqueta,
  ...props
}: Props & { modelo: ReturnType<typeof modeloDelAlta>; etiqueta: string }) {
  const { marco } = useMarcoDelModal()
  useAtajo('guardar', () => undefined, props.abierto)
  return (
    <>
      <EsqueletoDelAlta
        modelo={modelo}
        apibara={false}
        origen={props.origen}
        campos={props.campos}
        categorias={props.categorias}
        ocultos={OCULTOS}
      />
      <EnElPie marco={marco}>
        <PieDelAlta
          etiqueta={etiqueta}
          idFormulario=""
          enCurso={false}
          salida={null}
          alCancelar={props.alCerrar}
        />
      </EnElPie>
    </>
  )
}

// Lo de adentro del modal al editar: mientras lee el acomodo del origen, la espera; leído, el formulario con las tarjetas del alta.
export function CuerpoDeLaEdicion(props: Props) {
  const { origen, campos } = props
  const { marco, etiqueta } = useMarcoDelModal()
  const lectura = useLecturaDelAlta(origen.id)
  const modelo = useMemo(
    () => modeloDelAlta({ tipo: origen.tipo, apibara: false, campos }),
    [origen.tipo, campos],
  )
  const tarjetas = useMemo(
    () => aplicarElAcomodo(lectura.alta.acomodo, modelo, { ocultos: OCULTOS }),
    [lectura.alta.acomodo, modelo],
  )
  if (lectura.leyendo) {
    return <Esperando {...props} modelo={modelo} etiqueta={etiqueta} />
  }
  return <EdicionCargada {...props} tarjetas={tarjetas} marco={marco} etiqueta={etiqueta} />
}
