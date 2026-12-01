'use client'

import { Aviso } from '@/shared/ui/aviso'
import { Confirmar } from '@/shared/ui/confirmar'
import {
  TEXTOS_DE_GUARDAR_ANTES,
  textosDeEliminar,
  textosDeReemplazar,
  type PorDefectoDeLaPlantilla,
} from '../../../../entities/editor/dejar-la-plantilla'
import type { VisibilidadDeArte } from '../../../../entities/tipos'
import type { DejarLaPlantilla } from '../../hooks/use-dejar-la-plantilla'

type Props = {
  dejar: DejarLaPlantilla
  visibilidad: VisibilidadDeArte
  porDefecto: PorDefectoDeLaPlantilla | null
  // Por qué no se guarda aunque haya cambios («Corrige {x} para guardar.»).
  motivoParaNoGuardar: string | null
}

// Los tres diálogos del «⋯» al dejar la plantilla (cada uno con su `?panel=`, de a uno): «Tienes cambios sin guardar» (Cancelar, Descartar,
// «Guardar y seguir»), «Reemplazar «X» por una nueva» y «Eliminar «X»». Ninguno abre otro encima: al confirmar, el siguiente reemplaza al
// que se cierra.
export function ConfirmacionesAlDejarLaPlantilla({
  dejar,
  visibilidad,
  porDefecto,
  motivoParaNoGuardar,
}: Props) {
  const que = { nombre: dejar.nombre, visibilidad, porDefecto }
  const eliminar = textosDeEliminar(que)
  const reemplazar = textosDeReemplazar(que)
  return (
    <>
      <Confirmar
        abierto={dejar.guardarAntes.abierto}
        alCerrar={dejar.guardarAntes.cerrar}
        alConfirmar={dejar.descartarYSeguir}
        titulo={TEXTOS_DE_GUARDAR_ANTES.titulo}
        descripcion={TEXTOS_DE_GUARDAR_ANTES.descripcion}
        etiquetaConfirmar="Descartar"
        alternativa={{
          etiqueta: 'Guardar y seguir',
          alElegir: dejar.guardarYSeguir,
          deshabilitada: motivoParaNoGuardar !== null,
        }}
        focoAlCerrar={() => false}
      >
        {motivoParaNoGuardar === null ? null : <Aviso tono="aviso">{motivoParaNoGuardar}</Aviso>}
      </Confirmar>
      <Confirmar
        abierto={dejar.reemplazar.abierto}
        alCerrar={dejar.reemplazar.cerrar}
        alConfirmar={dejar.seguirConElReemplazo}
        titulo={reemplazar.titulo}
        descripcion={reemplazar.descripcion}
        etiquetaConfirmar="Elegir la nueva"
        focoAlCerrar={() => false}
      />
      <Confirmar
        abierto={dejar.eliminar.abierto}
        alCerrar={dejar.eliminar.cerrar}
        alConfirmar={dejar.eliminarYVolver}
        titulo={eliminar.titulo}
        descripcion={eliminar.descripcion}
        etiquetaConfirmar="Eliminar"
        enCurso={dejar.enCurso}
        focoAlCerrar={() => false}
      />
    </>
  )
}
