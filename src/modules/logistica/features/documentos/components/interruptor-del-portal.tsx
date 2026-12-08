'use client'

import { useId } from 'react'
import { Aviso } from '@/shared/ui/aviso'
import { AvisoDeConflicto } from '@/shared/ui/aviso-de-conflicto'
import { Label } from '@/shared/ui/label'
import { Switch } from '@/shared/ui/switch'
import type { DocumentoDeLaUnidad, TipoDeDocumento } from '../../../entities/documentos/documento'
import {
  quePuedeHacer,
  yaNoSeVeEnElPortal,
  YA_NO_SE_VE_EN_EL_PORTAL,
} from '../../../entities/documentos/revision'
import { useEditarElDocumento } from '../hooks/use-editar-el-documento'
import type { ContextoDeLaFila } from './contexto-de-la-fila'

type Props = {
  documento: DocumentoDeLaUnidad
  tipo: TipoDeDocumento | null
  contexto: ContextoDeLaFila
}

const FILA = 'flex min-h-11 items-center gap-2 md:min-h-8'
const NOTA = 'text-(length:--text-sm) text-(--color-ink-soft) sm:text-right'

// «Visible en el portal» de un documento (D23), en la franja bajo el visor. Quien aprueba tiene el interruptor (encenderlo, sólo si el tipo lo admite; apagado dice por qué; apagar siempre se
// puede); sin ese permiso se lee el estado («Visible en el portal: No»). Cambiar manda sólo `visible_portal` con la versión de la fila; si falla, el interruptor sigue en su valor y se dice.
export function InterruptorDelPortal({ documento, tipo, contexto }: Props) {
  const id = useId()
  const puede = quePuedeHacer(documento, tipo, contexto.claves).portal
  const { editar, enCurso, error, conflicto } = useEditarElDocumento(contexto.unidadId, documento)
  const sinPermiso = contexto.claves.aprobar === false
  const motivo = !sinPermiso && puede.tipo === 'apagada' ? puede.motivo : null
  const texto = motivo ?? (yaNoSeVeEnElPortal(documento, tipo) ? YA_NO_SE_VE_EN_EL_PORTAL : null)
  const idTexto = `${id}-motivo`

  return (
    <div className="grid min-w-0 gap-1 sm:justify-items-end" data-portal-del-documento>
      {sinPermiso ? (
        <p className={FILA}>Visible en el portal: {documento.visiblePortal ? 'Sí' : 'No'}</p>
      ) : (
        <div className={FILA}>
          <Switch
            id={id}
            size="sm"
            checked={documento.visiblePortal}
            disabled={puede.tipo !== 'habilitada' || enCurso}
            aria-describedby={texto ? idTexto : undefined}
            onCheckedChange={(valor) => {
              void editar(
                { visible_portal: valor },
                valor ? 'Ahora se ve en el portal.' : 'Ya no se ve en el portal.',
              )
            }}
          />
          <Label htmlFor={id} className="text-(--color-ink)">
            Visible en el portal
          </Label>
        </div>
      )}
      {texto ? (
        <p id={idTexto} className={NOTA}>
          {texto}
        </p>
      ) : null}
      {conflicto ? (
        <AvisoDeConflicto
          mensaje={conflicto}
          alRecargar={contexto.releer}
          detalle="No se cambió nada. Recargar trae la versión nueva."
        />
      ) : null}
      {error ? (
        <Aviso tono="peligro">
          <p>{error}</p>
        </Aviso>
      ) : null}
    </div>
  )
}
