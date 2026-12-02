'use client'

import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { concordar } from '@/modules/origenes/client'
import { focoDeQuienAbrio } from '@/shared/ui/foco-de-quien-abre'
import { Modal } from '@/shared/ui/modal'
import { modeloDelAlta } from '../../../entities/modelo-del-alta'
import { useLecturaDelAlta } from '../hooks/use-lectura-del-alta'
import { usePanelDeVehiculo } from '../hooks/use-panel-de-vehiculo'
import { AltaCargada, type DatosDelAlta } from './alta-cargada'
import { EsqueletoDelAlta } from './esqueleto-del-alta'
import { EnElPie, type AjustesDelAlta, type MarcoDelAlta } from './marco-del-alta'
import { PieDelAlta } from './pie-del-alta'

type Props = DatosDelAlta & {
  // `?panel=nuevo` con permiso de alta en este origen (si no, la URL no abre nada).
  abierto: boolean
}

type PropsDelCuerpo = DatosDelAlta & { abierto: boolean; marco: MarcoDelAlta; etiqueta: string }

// Lo de adentro del modal: mientras lee el acomodo del origen, el esqueleto (del mismo tamaño que el formulario de fábrica) y el pie con el
// botón apagado; leído, el alta. El cuerpo del modal se va al cerrarse: cada apertura vuelve a leer (de la memoria, si es de hace menos de un
// minuto).
function CuerpoDelAlta(props: PropsDelCuerpo) {
  const { origen, campos, categorias, apibara, marco, etiqueta } = props
  const lectura = useLecturaDelAlta(origen.id)
  const panel = usePanelDeVehiculo()
  const modelo = useMemo(
    () => modeloDelAlta({ tipo: origen.tipo, apibara: apibara.activa, campos }),
    [origen.tipo, apibara.activa, campos],
  )
  if (lectura.leyendo) {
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
            alCancelar={panel.cerrar}
          />
        </EnElPie>
      </>
    )
  }
  return <AltaCargada {...props} alta={lectura.alta} modelo={modelo} />
}

// El foco al cerrar: al pasar a «Vehículo creado» no vuelve (lo toma el que se abre); si no, a quien abrió el alta («Nuevo», la fila vacía).
function useFocoAlCerrar(abierto: boolean) {
  const pasando = useRef(false)
  useLayoutEffect(() => {
    if (abierto) {
      pasando.current = false
    }
  }, [abierto])
  const foco = useCallback(() => (pasando.current ? false : focoDeQuienAbrio()), [])
  const pasarAOtroPanel = useCallback(() => {
    pasando.current = true
  }, [])
  return { foco, pasarAOtroPanel }
}

// El alta de vehículo del inventario (`?panel=nuevo`): un modal ancho con las tarjetas del acomodo de su origen (docs/GLOSARIO.md › «Acomodo del
// alta»), como «Nuevo lead». El modal se queda montado y cerrado; su cuerpo (el esqueleto o el formulario) cambia adentro sin volver a montarlo, y
// el pie del formulario se dibuja en el pie del modal (`EnElPie`), que queda a la vista mientras el cuerpo se desplaza. Lo que sigue a crear es
// «Vehículo creado» (`modal-de-vehiculo-creado.tsx`).
export function AltaDeVehiculo({ abierto, ...datos }: Props) {
  const panel = usePanelDeVehiculo()
  const { origen } = datos
  const [pie, setPie] = useState<HTMLElement | null>(null)
  const [bloqueado, setBloqueado] = useState(false)
  const ajustes = useRef<AjustesDelAlta | null>(null)
  const { foco, pasarAOtroPanel } = useFocoAlCerrar(abierto)
  const registrar = useCallback((nuevos: AjustesDelAlta | null) => {
    ajustes.current = nuevos
  }, [])
  const marco = useMemo<MarcoDelAlta>(
    () => ({ pie, bloquear: setBloqueado, registrar, pasarAOtroPanel }),
    [pie, registrar, pasarAOtroPanel],
  )
  // Al abrir, el campo que abre activo si ya está dibujado; si todavía no (se lee el acomodo), lo lleva `useFocoAlLlegarAbierto`.
  const focoInicial = useCallback(() => ajustes.current?.campoActivo() ?? true, [])
  const nuevo = `${concordar(origen.genero, { m: 'Nuevo', f: 'Nueva' })} ${origen.sustantivo}`
  return (
    <Modal
      abierto={abierto}
      alCerrar={() => {
        // Quien tiene el formulario sabe qué cierra Esc: con algo escrito, pregunta en el pie.
        if (ajustes.current) {
          ajustes.current.alCerrar()
        } else {
          panel.cerrar()
        }
      }}
      titulo={nuevo}
      descripcion={origen.nombre}
      ancho="extenso"
      bloqueado={bloqueado}
      focoInicial={focoInicial}
      focoAlCerrar={foco}
      pie={<div ref={setPie} className="contents" />}
    >
      <CuerpoDelAlta
        {...datos}
        abierto={abierto}
        marco={marco}
        etiqueta={`Crear ${origen.sustantivo}`}
      />
    </Modal>
  )
}
