'use client'

import { parseAsString, useQueryState } from 'nuqs'
import { useEffect, useMemo, useState, type ComponentProps } from 'react'
import { useLayoutActivo } from '@/modules/origenes/client'
import { EstadoError } from '@/shared/ui/estados'
import type { Modal } from '@/shared/ui/modal'
import { columnasDeEntrada } from '../../../entities/subasta'
import { leerTextoDelPanel } from '../../../entities/texto-del-panel'
import type { DestinoDelAlta } from '../../alta/components/alta-cargada'
import { CuerpoDelAlta } from '../../alta/components/cuerpo-del-alta'
import { EnElPie, useMarcoDelModal } from '../../alta/components/marco-del-alta'
import { ModalDelAlta } from '../../alta/components/modal-del-alta'
import { PieDelAlta } from '../../alta/components/pie-del-alta'
import { avisarCreado } from '../../alta/hooks/use-al-guardar-del-alta'
import type { AltaDelPanel } from '../alta-del-panel'
import { CLAVE_DE_BUSQUEDA } from '../claves'
import { useElegirVehiculo } from '../hooks/use-elegir-vehiculo'

type Props = {
  abierto: boolean
  alta: AltaDelPanel
  // Consultar a apibara al abrirse; `alConsultado` lo apaga para que no se repita.
  consultar: boolean
  alConsultado: () => void
  // «Cancelar», Esc y la ✕: vuelve al panel con lo buscado.
  alCerrar: () => void
  focoAlCerrar: ComponentProps<typeof Modal>['focoAlCerrar']
  // La clave de la URL donde la hoja lleva su vehículo.
  claveDeLaUrl: string
}

const VACIO: never[] = []
// Nada toma el foco por su cuenta al cerrarse: lo dice `focoAlCerrar`.
const sinOtroPanel = () => undefined

// Lo buscado en el panel al abrirse: un VIN, un lote o un enlace llega a su campo y a lo pegado de la subasta; un nombre no se precarga.
function useLoBuscado() {
  const [buscado] = useQueryState(CLAVE_DE_BUSQUEDA, parseAsString)
  const [texto] = useState(() => buscado?.trim() ?? '')
  return useMemo(() => {
    const entrada = leerTextoDelPanel(texto).traer
    return entrada
      ? {
          textoInicial: texto,
          precarga: { columnas: columnasDeEntrada(entrada), atributos: {}, sinCoincidencia: [] },
        }
      : { textoInicial: '', precarga: null }
  }, [texto])
}

// Se monta en cada apertura. El layout del origen (106 campos en uno de subasta) no viaja en el documento de la hoja: se lee aquí.
function Cuerpo(props: Props) {
  const { alta, abierto, alCerrar, alConsultado, claveDeLaUrl } = props
  const { marco, etiqueta } = useMarcoDelModal()
  const { origen } = alta
  const { leido, reintentar } = useLayoutActivo(origen.id)
  const buscado = useLoBuscado()
  const [consultarAlMontar] = useState(props.consultar)
  useEffect(() => {
    alConsultado()
  }, [alConsultado])
  const elegir = useElegirVehiculo(claveDeLaUrl)

  // Sin «Vehículo creado»: se avisa y la hoja elige el vehículo (sin guardar la cotización). Con varias líneas pegadas, guardar una no elige
  // ninguna: quedan las demás.
  const alGuardar: DestinoDelAlta['alGuardar'] = (guardado, { despues }) => {
    despues(() => {
      avisarCreado(origen, guardado.numero)
      if (!guardado.subasta?.clave) {
        elegir(guardado.id)
      }
    })
  }

  if (leido.estado === 'error') {
    return (
      <>
        <div role="alert">
          <EstadoError titulo="No se pudo abrir el formulario." alReintentar={reintentar} />
        </div>
        <EnElPie marco={marco}>
          <PieDelAlta
            etiqueta={etiqueta}
            idFormulario=""
            enCurso={false}
            salida={null}
            alCancelar={alCerrar}
          />
        </EnElPie>
      </>
    )
  }
  const layout = leido.estado === 'listo' ? leido.layout : null
  return (
    <CuerpoDelAlta
      origen={origen}
      campos={layout?.campos ?? VACIO}
      categorias={layout?.categorias ?? VACIO}
      sinLayout={layout === null}
      apibara={alta.apibara}
      campoActivoPropio={alta.campoActivoPropio}
      abierto={abierto}
      destino={{ cerrar: alCerrar, alGuardar, cotizar: { ...buscado, consultarAlMontar } }}
    />
  )
}

// El alta de vehículo desde la hoja de cotizar: el mismo modal que «Nuevo» en `/vehiculos` (mismas tarjetas, reglas y borrador
// `vehiculo-nuevo-<origen>`), con el permiso de crear al cotizar.
export function AltaAlCotizar(props: Props) {
  return (
    <ModalDelAlta
      abierto={props.abierto}
      origen={props.alta.origen}
      alCerrar={props.alCerrar}
      focoAlCerrar={props.focoAlCerrar}
      pasarAOtroPanel={sinOtroPanel}
    >
      <Cuerpo {...props} />
    </ModalDelAlta>
  )
}
