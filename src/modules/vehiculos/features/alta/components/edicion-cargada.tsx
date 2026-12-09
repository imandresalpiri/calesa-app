'use client'

import { useRouter } from 'next/navigation'
import { useId } from 'react'
import type { CampoDeLayout, Categoria, OrigenResumen } from '@/modules/origenes/client'
import type { TarjetaColocada } from '@/shared/lib/acomodo/modelo'
import { RUTAS } from '@/shared/lib/rutas'
import {
  elementoDelControlDelAlta,
  useFocoAlLlegarAbierto,
} from '@/shared/ui/acomodo/foco-del-alta'
import { avisarExito } from '@/shared/ui/toasts'
import { useCierreConCambios } from '@/shared/ui/use-cierre-con-cambios'
import type { CampoDelAlta } from '../../../entities/modelo-del-alta'
import type { Vehiculo } from '../../../entities/vehiculo'
import { useFormularioDeVehiculo } from '../hooks/use-formulario-de-vehiculo'
import { useFuentesDelPanel } from '../hooks/use-fuentes-del-panel'
import { useSoltarTrasElEnvio, useTrasElEnvio } from '../hooks/use-tras-el-envio'
import { FormularioDelAltaDeVehiculo } from './formulario-del-alta-de-vehiculo'
import { EnElPie, useAjustesDelMarco, type MarcoDelAlta } from './marco-del-alta'
import { PieDelAlta } from './pie-del-alta'

type Props = {
  origen: OrigenResumen
  campos: readonly CampoDeLayout[]
  categorias: readonly Categoria[]
  vehiculo: Vehiculo
  // Las tarjetas del acomodo del origen, colocadas y sin «Traer de la subasta».
  tarjetas: readonly TarjetaColocada<CampoDelAlta>[]
  abierto: boolean
  marco: MarcoDelAlta
  etiqueta: string
  alCerrar: () => void
}

// La edición con todo lo suyo, una vez leído el acomodo: el estado del formulario y su borrador, el foco en el primer campo del acomodo, el
// cierre con cambios y «Cambios guardados». Se monta en cada apertura: arranca de lo guardado.
export function EdicionCargada(props: Props) {
  const { origen, campos, categorias, vehiculo, tarjetas, abierto, marco, alCerrar } = props
  const idFormulario = useId()
  const router = useRouter()
  const { fuentes } = useFuentesDelPanel({ origen, campos, categorias, vehiculo })
  // El aviso de guardado sale cuando el envío terminó (9-7): si cerrara antes, el modal se desmontaría con el aviso en la cola.
  const tras = useTrasElEnvio()
  const estado = useFormularioDeVehiculo({
    origenId: origen.id,
    vehiculo,
    fuentes,
    activo: abierto,
    // Sin conexión «Guardar cambios» está apagado: nada se guarda solo al volver la red.
    exigeRed: true,
    alGuardar: () => {
      tras.despues(() => {
        avisarExito('Cambios guardados')
        alCerrar()
      })
    },
  })
  useSoltarTrasElEnvio(tras, estado.enCurso)
  const salida = useCierreConCambios({
    hayCambios: estado.hayCambios,
    alCerrar,
    alDescartar: estado.descartarBorrador,
    abierto,
  })
  const primero = tarjetas[0]?.controles[0]?.clave ?? ''
  useFocoAlLlegarAbierto(abierto, primero, elementoDelControlDelAlta)
  useAjustesDelMarco(marco, {
    alCerrar: salida.intentarCerrar,
    bloqueado: estado.enCurso,
    campoActivo: () => elementoDelControlDelAlta(primero),
  })
  const sinRed = !estado.enLinea

  return (
    <>
      <FormularioDelAltaDeVehiculo
        id={idFormulario}
        // Sin conexión y sin nada esperando, el motivo va junto al botón: arriba no se promete que se guarda solo.
        estado={sinRed && !estado.esperandoConexion ? { ...estado, enLinea: true } : estado}
        fuentes={fuentes}
        tarjetas={tarjetas}
        hrefVer={`${RUTAS.vehiculos}/${vehiculo.id}`}
        alRecargar={() => {
          // Trae la versión de la otra persona: lo escrito acá se descarta a propósito.
          estado.descartarBorrador()
          router.refresh()
        }}
      />
      <EnElPie marco={marco}>
        <PieDelAlta
          etiqueta={props.etiqueta}
          mientras="Guardando…"
          idFormulario={idFormulario}
          enCurso={estado.enCurso}
          salida={salida}
          alCancelar={alCerrar}
          motivo={sinRed ? 'Sin conexión: se puede guardar cuando vuelva la red.' : null}
        />
      </EnElPie>
    </>
  )
}
