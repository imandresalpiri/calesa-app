'use client'

import { EyeIcon } from 'lucide-react'
import { formatearFechaHora, fechaRelativa } from '@/shared/lib/fechas'
import { IconoDelCatalogo } from '@/shared/ui/icono-del-catalogo/icono-del-catalogo'
import { MasAcciones } from '@/shared/ui/lista'
import { autorDe, ETIQUETA_DE_VISIBLE, type Seguimiento } from '../../../entities/seguimiento'
import { nombreDelVehiculoDeNota } from '../../../entities/vehiculo-de-nota'
import { DocumentoDeSeguimiento } from './documento-de-seguimiento'

type Props = {
  seguimiento: Seguimiento
  zona: string
  // Mío y con el lead en la cartera: «Editar» y «Eliminar» en su «⋯».
  editable: boolean
  enCurso: boolean
  alEditar: () => void
  alEliminar: () => void
}

// El «⋯» de un seguimiento propio: «Editar» (abre el modal cuando el menú terminó de cerrarse) y «Eliminar» (con «Deshacer»).
function MasDeLaFila({
  seguimiento,
  enCurso,
  alEditar,
  alEliminar,
}: Pick<Props, 'seguimiento' | 'enCurso' | 'alEditar' | 'alEliminar'>) {
  return (
    <MasAcciones
      nombre={`«${seguimiento.titulo}»`}
      id={`seguimiento-${seguimiento.id}`}
      acciones={[
        {
          tipo: 'accion',
          clave: 'editar',
          etiqueta: 'Editar',
          deshabilitada: enCurso,
          despuesDeCerrar: true,
          alElegir: alEditar,
        },
        {
          tipo: 'accion',
          clave: 'eliminar',
          etiqueta: 'Eliminar',
          deshabilitada: enCurso,
          destructiva: true,
          alElegir: alEliminar,
        },
      ]}
    />
  )
}

// La nota en una sola línea recortada: el documento se aplana (sus párrafos y listas van en línea) sin perder negritas ni enlaces.
const NOTA_EN_UNA_LINEA =
  'truncate text-(length:--text-sm) text-(--color-ink-soft) [&_*]:inline [&_*]:whitespace-nowrap [&_*]:text-(--color-ink-soft) [&_br]:hidden [&_li]:mr-1 [&_p]:mr-1'

// El título a la izquierda y, a la derecha, cuándo fue (la fecha entera en `title`); si no caben, el cuándo baja.
function TituloYCuando({ seguimiento, zona }: Pick<Props, 'seguimiento' | 'zona'>) {
  return (
    <div className="flex min-w-0 grow flex-wrap items-baseline gap-x-2 pt-1.5">
      <h3 className="min-w-0 text-(length:--text-sm) font-medium break-words text-(--color-ink)">
        {seguimiento.titulo}
      </h3>
      <time
        dateTime={seguimiento.ocurridoEn}
        title={formatearFechaHora(seguimiento.ocurridoEn, { zona })}
        className="ml-auto text-(length:--text-xs) whitespace-nowrap text-(--color-ink-faint)"
      >
        {fechaRelativa(seguimiento.ocurridoEn, { zona })}
      </time>
    </div>
  )
}

// Un seguimiento del bloque «Seguimiento»: el icono de su tipo, el título con el cuándo a la derecha, la nota en una línea gris y, debajo,
// «Llamada · Ana · <vehículo>» (el nombre del tipo a la vista: un tipo sin icono, o desactivado, sigue nombrando a los suyos); el ojo
// si lo ve el cliente.
// Lo que se hace con él, en su «⋯» (`data-mas-acciones="seguimiento-<id>"`: el modal de editar le devuelve el foco ahí). El `<li>` lo pone la lista.
export function FilaDeSeguimiento({
  seguimiento,
  zona,
  editable,
  enCurso,
  alEditar,
  alEliminar,
}: Props) {
  const vehiculo = nombreDelVehiculoDeNota(seguimiento)
  return (
    <article
      aria-label={seguimiento.titulo}
      className="grid min-w-0 grid-cols-[2rem_minmax(0,1fr)] items-start gap-x-3"
    >
      <span
        aria-hidden
        className="flex size-8 items-center justify-center rounded-full bg-(--color-surface-3) text-(--color-ink-soft)"
      >
        <IconoDelCatalogo clave={seguimiento.tipoIcono} className="size-4" />
      </span>
      <div className="grid min-w-0 gap-0.5">
        <div className="flex min-w-0 items-start gap-1">
          <TituloYCuando seguimiento={seguimiento} zona={zona} />
          {seguimiento.visibilidad === 'publico' ? (
            <span
              title={ETIQUETA_DE_VISIBLE}
              className="flex size-8 shrink-0 items-center justify-center text-(--color-ink-faint)"
            >
              <EyeIcon aria-hidden className="size-4" />
              <span className="sr-only">{ETIQUETA_DE_VISIBLE}</span>
            </span>
          ) : null}
          {editable ? (
            <MasDeLaFila
              seguimiento={seguimiento}
              enCurso={enCurso}
              alEditar={alEditar}
              alEliminar={alEliminar}
            />
          ) : null}
        </div>
        <div className={NOTA_EN_UNA_LINEA}>
          <DocumentoDeSeguimiento
            documento={seguimiento.detalleDoc}
            texto={seguimiento.detalleTexto}
          />
        </div>
        <p className="truncate text-(length:--text-xs) text-(--color-ink-faint)">
          <span className="text-(--color-ink-soft)">{seguimiento.tipoNombre}</span>
          {' · '}
          {autorDe(seguimiento)}
          {vehiculo ? ` · ${vehiculo}` : null}
        </p>
      </div>
    </article>
  )
}
