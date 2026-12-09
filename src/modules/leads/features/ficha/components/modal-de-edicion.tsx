'use client'

import { useCallback, useRef, type ReactNode } from 'react'
import { SIN_NUMEROS } from '@/shared/lib/numeros-de-lead'
import { diferido } from '@/shared/ui/diferido'
import { focoDeQuienAbrio } from '@/shared/ui/foco-de-quien-abre'
import { useNumeroEscrito } from '@/shared/ui/numero-de-lead'
import { useUltimo } from '@/shared/ui/use-ultimo'
import type { CatalogosDeEdicion } from '../../../composicion.client'
import type { LeadDeFicha } from '../../../entities/ficha'
import { EsperaDelAlta } from '../../alta/components/espera-del-alta'
import { EnElMarco, ModalDeTarjetas } from '../../alta/components/modal-de-tarjetas'
import { useAgregarExtraEnPanel } from '../hooks/use-agregar-extra-en-panel'
import { usePanelDeLead } from '../hooks/use-panel-de-lead'
import type { PropsDeLaEdicion, SalidasFueraDeLaFicha } from './edicion-cargada'

// El formulario (las tarjetas, los controles y el estado) se pide al abrir el modal: `/leads/[id]` está al borde de su presupuesto de JS.
// Mientras llega, el modal ya está abierto con su esqueleto.
const EdicionCargada = diferido<PropsDeLaEdicion>(
  () => import('./edicion-cargada').then((m) => m.EdicionCargada),
  {
    esqueleto: <EsperaDelAlta />,
    aviso: 'aqui',
    conElAviso: (_, aviso) => <EnElMarco donde="cuerpo">{aviso}</EnElMarco>,
  },
)

type Props = {
  // Con los dos se dibuja el formulario; si falta alguno, `children` (cargando, no se pudo o el lead ya no se ve).
  ficha: LeadDeFicha | null
  catalogos: CatalogosDeEdicion | null
  abierto: boolean
  alCerrar: () => void
  puedeEditarExtras: boolean
  puedeConfigurar: boolean
  // Cartera y `leads.editar`, en la ficha: «Cambiar el principal» junto al teléfono.
  puedeCambiarTelefono?: boolean
  // Abierto desde el «⋯» de la lista o del kanban (`?panel=editar-lead&para=<id>`): qué hacer donde la ficha no está debajo.
  fueraDeLaFicha?: SalidasFueraDeLaFicha
  children: ReactNode
}

// Mientras se cierra, el modal sigue mostrando lo que tenía (lo recién guardado no lo vuelve a armar a la vista), con su número bajo el título.
function useFichaALaVista(abierto: boolean, ficha: LeadDeFicha | null) {
  const aLaVista = useUltimo(abierto ? ficha : null)
  const mostrada = abierto ? ficha : aLaVista
  const numero = useNumeroEscrito(mostrada?.numeros ?? SIN_NUMEROS)
  return { ficha: mostrada, descripcion: mostrada ? (numero.principal ?? undefined) : undefined }
}

// El foco vuelve a quien abrió, salvo que se pase a otro panel o a otra pantalla, que lo toman ellos. «Cambiar el principal» reemplaza la
// entrada del historial: «atrás» no vuelve a la edición con lo escrito ya descartado.
function useSalidas(alCerrar: () => void, puedeCambiarElPrincipal: boolean) {
  const panel = usePanelDeLead()
  // «Agregar teléfono» abierto (`?extra=nuevo`) se cierra con el modal.
  const extra = useAgregarExtraEnPanel()
  const pasando = useRef(false)
  const pasarAOtroPanel = useCallback(() => {
    pasando.current = true
  }, [])
  return {
    pasarAOtroPanel,
    focoAlCerrar: () => {
      const paso = pasando.current
      pasando.current = false
      return paso ? false : focoDeQuienAbrio()
    },
    cerrar: () => {
      if (extra.abierto) {
        extra.cerrar()
      }
      alCerrar()
    },
    alCambiarElPrincipal: puedeCambiarElPrincipal
      ? () => {
          pasarAOtroPanel()
          panel.telefono.reemplazar()
        }
      : null,
  }
}

// «Editar lead» (`?panel=editar-lead`): el mismo modal de tarjetas que «Nuevo lead», con lo guardado y «Guardar cambios».
export function ModalDeEdicion(props: Props) {
  const { catalogos, abierto, fueraDeLaFicha, puedeEditarExtras, puedeConfigurar } = props
  const { ficha, descripcion } = useFichaALaVista(abierto, props.ficha)
  const salidas = useSalidas(props.alCerrar, Boolean(props.puedeCambiarTelefono) && !fueraDeLaFicha)
  return (
    <ModalDeTarjetas
      abierto={abierto}
      titulo={ficha ? `Editar lead · ${ficha.nombre}` : 'Editar lead'}
      descripcion={descripcion}
      alCerrar={salidas.cerrar}
      focoAlCerrar={salidas.focoAlCerrar}
      pasarAOtroPanel={salidas.pasarAOtroPanel}
    >
      {ficha && catalogos ? (
        <EdicionCargada
          // Otra versión de lo que se edita (se recargó tras un conflicto) arranca de nuevo.
          key={`${ficha.id}-${ficha.actualizadoEn}`}
          ficha={ficha}
          catalogos={catalogos}
          abierto={abierto}
          alCerrar={salidas.cerrar}
          fueraDeLaFicha={fueraDeLaFicha}
          puedeEditarExtras={puedeEditarExtras}
          puedeConfigurar={puedeConfigurar}
          alCambiarElPrincipal={salidas.alCambiarElPrincipal}
          alIrse={salidas.pasarAOtroPanel}
        />
      ) : (
        props.children
      )}
    </ModalDeTarjetas>
  )
}
