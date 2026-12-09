'use client'

import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { useApertura } from '@/shared/ui/use-apertura'
import { useLecturaAlMontar } from '@/shared/ui/use-lectura-al-montar'
import { leerCatalogosDeEdicion } from '../../../composicion.client'
import type { LeadDeFicha } from '../../../entities/ficha'
import { EsperaDelAlta } from '../../alta/components/espera-del-alta'
import { usePanelDeLead } from '../hooks/use-panel-de-lead'
import { DrawerDeTelefonos } from './drawer-de-telefonos'
import { ModalDeEdicion } from './modal-de-edicion'

type Props = {
  ficha: LeadDeFicha
  // Cartera y `leads.editar`: el modal con todo el formulario.
  puedeEditar: boolean
  // Cartera y `leads.telefonos_extra.editar`: los extras se administran. Sin `puedeEditar`, se abre el drawer con sólo los teléfonos; sin
  // ninguno de los dos, no se abre nada aunque la URL lo pida.
  puedeEditarExtras: boolean
  puedeConfigurar: boolean
  // Cartera y `leads.editar`: «Cambiar el principal» junto al teléfono.
  puedeCambiarTelefono: boolean
}

type PropsDelLector = Props & { abierto: boolean; alCerrar: () => void }

// Lee el layout, los catálogos y el acomodo y, con ellos, dibuja el modal. Se monta de nuevo en cada apertura (`key`): cada una arranca de
// lo guardado y con los catálogos al día.
function LectorDeCatalogos(props: PropsDelLector) {
  const { lectura, reintentar } = useLecturaAlMontar(leerCatalogosDeEdicion, props.ficha.id)
  return (
    <ModalDeEdicion
      ficha={props.ficha}
      catalogos={lectura.estado === 'leido' ? lectura.dato : null}
      abierto={props.abierto}
      alCerrar={props.alCerrar}
      puedeEditarExtras={props.puedeEditarExtras}
      puedeConfigurar={props.puedeConfigurar}
      puedeCambiarTelefono={props.puedeCambiarTelefono}
    >
      <EsperaDelAlta fallo={lectura.estado === 'fallo'} alReintentar={reintentar} />
    </ModalDeEdicion>
  )
}

// «Editar lead» desde la ficha (`?panel=editar-lead`). La ficha no manda sus catálogos (el layout completo y 100 orígenes y 100 tipos pesaban
// en el documento de cada visita): se piden al abrirlo, y el código del formulario también llega al abrirlo. Un `?panel=editar-lead` en la URL
// al llegar lo abre igual, con su esqueleto mientras llega.
export function EdicionDeLaFicha(props: Props) {
  const panel = usePanelDeLead()
  const apertura = useApertura(panel.abierto)
  const visto = useAbiertoAlgunaVez(panel.abierto)
  if (!visto || !(props.puedeEditar || props.puedeEditarExtras)) {
    return null
  }
  if (!props.puedeEditar) {
    return (
      <DrawerDeTelefonos
        ficha={props.ficha}
        abierto={panel.abierto}
        alCerrar={panel.cerrar}
        puedeConfigurar={props.puedeConfigurar}
      />
    )
  }
  return (
    <LectorDeCatalogos key={apertura} {...props} abierto={panel.abierto} alCerrar={panel.cerrar} />
  )
}
