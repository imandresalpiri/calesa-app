'use client'

import { AyudaDeAtajos } from '@/shared/ui/atajos'
import {
  ModalNuevaPlantillaDiferido,
  ModalOtroFormatoDiferido,
} from '../../../plantillas/components/diferidos'
import type { useDocumentoDelEditor } from '../../hooks/use-documento-del-editor'
import type { PropsDelEditorDeArtes } from '../../tipos'
import type { useMenuDelEditor } from '../../hooks/use-menu-del-editor'
import { ConfirmacionesAlDejarLaPlantilla } from './confirmaciones-al-dejar-la-plantilla'

type Props = {
  menu: ReturnType<typeof useMenuDelEditor>
  // Lo que la página le pasó al editor (la plantilla, los orígenes donde se crea otra, quien mira y si es su por defecto).
  datos: PropsDelEditorDeArtes
  // El documento que se edita: lo que se ve, también sin guardar, es lo que se duplica; su guardado dice por qué no se guarda.
  documento: Pick<ReturnType<typeof useDocumentoDelEditor>, 'editor' | 'guardado'>
}

// Lo que abre el «⋯» de la barra: «Atajos de teclado» (también con «?»), «Duplicar en otro formato» (`?panel=otro-formato`) y «Nueva plantilla»
// (`?panel=nueva`, o con `&reemplaza=<id>`), montados sólo mientras la URL lo pide (cada apertura empieza de cero), y las confirmaciones de
// dejar la plantilla.
export function AbiertoDesdeElMenu({ menu, datos, documento }: Props) {
  const { plantilla } = datos
  const { dejar } = menu
  const fuente = { id: plantilla.id, nombre: dejar.nombre, formato: plantilla.formato }
  return (
    <>
      <AyudaDeAtajos abierta={menu.atajos} alCambiar={menu.setAtajos} />
      {menu.otroFormato.abierto ? (
        <ModalOtroFormatoDiferido
          fuente={fuente}
          documento={() => documento.editor.estado.documento}
          alCerrar={menu.otroFormato.cerrar}
        />
      ) : null}
      {dejar.nueva.abierto ? (
        <ModalNuevaPlantillaDiferido
          origenes={datos.origenes}
          origenInicial={plantilla.origenId}
          ejemplo={null}
          personaId={datos.personaId}
          alCerrar={dejar.alCerrarLaNueva}
          alCrear={dejar.alCrearLaNueva}
          reemplaza={dejar.reemplazaAEsta ? dejar.nombre : null}
        />
      ) : null}
      <ConfirmacionesAlDejarLaPlantilla
        dejar={dejar}
        visibilidad={plantilla.visibilidad}
        porDefecto={datos.porDefecto}
        motivoParaNoGuardar={documento.guardado.motivo}
      />
    </>
  )
}
