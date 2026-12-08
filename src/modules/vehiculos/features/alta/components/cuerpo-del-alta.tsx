'use client'

import { useMemo } from 'react'
import { useAtajo } from '@/shared/ui/atajos'
import { modeloDelAlta } from '../../../entities/modelo-del-alta'
import { useLecturaDelAlta } from '../hooks/use-lectura-del-alta'
import { AltaCargada, type PropsDelAlta } from './alta-cargada'
import { EsqueletoDelAlta } from './esqueleto-del-alta'
import { EnElPie, useMarcoDelModal } from './marco-del-alta'
import { PieDelAlta } from './pie-del-alta'

type Props = Omit<PropsDelAlta, 'alta' | 'modelo' | 'marco' | 'etiqueta'> & {
  // El layout del origen todavía no llegó (la hoja de cotizar lo lee al abrir; el inventario ya lo trae).
  sinLayout?: boolean
}

// Mientras no hay formulario: el esqueleto (del mismo tamaño que el formulario de fábrica) y el pie con el botón apagado. `Ctrl/Cmd+S` no
// hace nada: sin esto lo tomaría la pantalla de atrás (la hoja de cotizar guardaría la cotización).
function Esperando(props: Omit<PropsDelAlta, 'alta'>) {
  const { modelo, apibara, origen, campos, categorias, marco, etiqueta, destino } = props
  useAtajo('guardar', () => undefined, props.abierto)
  return (
    <>
      <EsqueletoDelAlta
        modelo={modelo}
        apibara={apibara.activa}
        origen={origen}
        campos={campos}
        categorias={categorias}
      />
      <EnElPie marco={marco}>
        <PieDelAlta
          etiqueta={etiqueta}
          idFormulario=""
          enCurso={false}
          salida={null}
          alCancelar={destino.cerrar}
        />
      </EnElPie>
    </>
  )
}

// Lo de adentro del modal del alta: mientras lee el acomodo del origen, la espera; leído, el alta. El cuerpo del modal se va al cerrarse:
// cada apertura vuelve a leer (de la memoria, si es de hace menos de un minuto).
export function CuerpoDelAlta(props: Props) {
  const { origen, campos, apibara, sinLayout = false } = props
  const delModal = useMarcoDelModal()
  const lectura = useLecturaDelAlta(origen.id)
  const modelo = useMemo(
    () => modeloDelAlta({ tipo: origen.tipo, apibara: apibara.activa, campos }),
    [origen.tipo, apibara.activa, campos],
  )
  if (sinLayout || lectura.leyendo) {
    return <Esperando {...props} {...delModal} modelo={modelo} />
  }
  return <AltaCargada {...props} {...delModal} alta={lectura.alta} modelo={modelo} />
}
