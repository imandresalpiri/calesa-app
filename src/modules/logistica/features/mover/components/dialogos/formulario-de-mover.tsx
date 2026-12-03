'use client'

import {
  MOTIVO_DE_NOTA_OBLIGATORIA,
  textoDelBoton,
  type DestinoConVista,
} from '@/modules/flujos/client'
import { atajoDe } from '@/shared/lib/atajos'
import { unidadDeLogistica } from '@/shared/lib/rutas'
import { Aviso } from '@/shared/ui/aviso'
import { AvisoDeConflicto } from '@/shared/ui/aviso-de-conflicto'
import { Button } from '@/shared/ui/button'
import { Label } from '@/shared/ui/label'
import { Textarea } from '@/shared/ui/textarea'
import { SE_ANOTA_GANADA } from '../../../../entities/mover/ganada'
import { textoDeLosOpcionales } from '../../../../entities/mover/renglon-de-destino'
import type { UnidadAbierta } from '../../../../entities/nucleo/unidad'
import type { BorradorDeMover } from '../../hooks/use-borrador-de-mover'
import type { MoverLaUnidad } from '../../hooks/use-mover-la-unidad'

const ID_DEL_FORMULARIO = 'formulario-de-mover'
const ID_DEL_MOTIVO = 'motivo-de-mover'
const NOTA = 'text-(length:--text-sm) text-(--color-ink-soft)'

type Props = {
  unidad: UnidadAbierta
  destino: DestinoConVista
  borrador: BorradorDeMover
  mover: MoverLaUnidad
}

// La nota interna del cambio: obligatoria si la fase o la salida la piden (dicho junto al campo, no sólo en el botón). Ctrl/Cmd+Enter envía.
function CampoDeNota(props: {
  pideNota: boolean
  nota: string
  alEscribir: (texto: string) => void
  alEnviar: () => void
}) {
  const { pideNota, nota, alEscribir, alEnviar } = props
  return (
    <div className="grid gap-1.5">
      <Label htmlFor="nota-de-mover">
        {pideNota ? 'Nota interna (obligatoria)' : 'Nota interna (opcional)'}
      </Label>
      <Textarea
        id="nota-de-mover"
        name="nota"
        autoFocus
        value={nota}
        aria-describedby={pideNota ? 'nota-de-mover-ayuda' : undefined}
        onChange={(evento) => {
          alEscribir(evento.target.value)
        }}
        onKeyDown={(evento) => {
          if (atajoDe(evento.nativeEvent) === 'guardarYSeguir') {
            evento.preventDefault()
            alEnviar()
          }
        }}
      />
      {pideNota ? (
        <p id="nota-de-mover-ayuda" className={NOTA}>
          {MOTIVO_DE_NOTA_OBLIGATORIA}
        </p>
      ) : null}
    </div>
  )
}

// El cuerpo del modal de mover: la nota interna, lo que queda sin cumplir y, si el botón del pie está apagado, el motivo. Un conflicto se pinta aquí adentro, con el nombre de
// quien movió antes.
export function FormularioDeMover({ unidad, destino, borrador, mover }: Props) {
  const { estado, enCurso, rechazo, fallo, enviar, recargar } = mover
  const { vista } = destino
  const opcionales = vista?.requisitos.filter((r) => !r.bloqueante && !r.cumplido).length ?? 0
  const alEnviar = () => {
    void enviar()
  }
  return (
    <form
      id={ID_DEL_FORMULARIO}
      className="grid gap-3"
      aria-busy={enCurso}
      data-formulario="mover"
      onSubmit={(evento) => {
        evento.preventDefault()
        alEnviar()
      }}
    >
      {borrador.ganada ? <p className={NOTA}>{SE_ANOTA_GANADA}</p> : null}
      {opcionales > 0 ? <p className={NOTA}>{textoDeLosOpcionales(opcionales)}</p> : null}
      <CampoDeNota
        pideNota={vista?.notaObligatoria ?? false}
        nota={borrador.nota}
        alEscribir={borrador.escribir}
        alEnviar={alEnviar}
      />
      {borrador.conflicto ? (
        <AvisoDeConflicto
          mensaje={borrador.conflicto.mensaje}
          // La página de la unidad es de un vehículo: un ítem sólo recarga (su panel ya es el lugar donde se ve cómo quedó).
          {...(unidad.tipo === 'vehiculo' ? { hrefVer: unidadDeLogistica(unidad.id) } : {})}
          alRecargar={recargar}
          detalle="No se movió nada. Recargar trae su estado y conserva tu nota."
        />
      ) : null}
      {rechazo ? (
        <Aviso tono="aviso">
          <p>{rechazo}</p>
        </Aviso>
      ) : null}
      {fallo ? (
        <Aviso tono="peligro">
          <p>{fallo}</p>
        </Aviso>
      ) : null}
      {/* El motivo ocupa su lugar aunque no haya: escribir la nota no mueve lo de arriba. */}
      <div className="min-h-5">
        {estado.habilitado ? null : (
          <p id={ID_DEL_MOTIVO} data-motivo-del-boton className={NOTA}>
            {estado.motivo}
          </p>
        )}
      </div>
    </form>
  )
}

// El pie del modal de mover: «Cancelar» y el botón que mueve. Sin red, apagado, y la línea viva dice por qué.
export function PieDeMover({
  unidad,
  destino,
  mover,
  enLinea,
  idSinConexion,
  alCancelar,
}: Pick<Props, 'unidad' | 'destino' | 'mover'> & {
  enLinea: boolean
  idSinConexion: string
  alCancelar: () => void
}) {
  const { estado, enCurso } = mover
  const descripcion = !estado.habilitado ? ID_DEL_MOTIVO : enLinea ? undefined : idSinConexion
  return (
    <>
      <Button type="button" variant="ghost" onClick={alCancelar} disabled={enCurso}>
        Cancelar
      </Button>
      <Button
        type="submit"
        form={ID_DEL_FORMULARIO}
        disabled={!estado.habilitado || enCurso || !enLinea}
        aria-describedby={descripcion}
      >
        {textoDelBoton(destino, unidad.faseId === null)}
      </Button>
    </>
  )
}
