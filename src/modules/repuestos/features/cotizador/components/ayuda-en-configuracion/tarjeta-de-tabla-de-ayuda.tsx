'use client'

import { Fragment } from 'react'
import { Badge } from '@/shared/ui/badge'
import { AbrirResumen, MasAcciones, TarjetaDeLista, type AccionDeMenu } from '@/shared/ui/lista'
import { Monto } from '@/shared/ui/monto'
import { resumenDeLaTabla, type TablaDeAyuda } from '../../../../entities/cotizador/ayuda'
import { PREFIJO_DE_TABLAS_DE_AYUDA } from '../../hooks/use-mover-tabla-de-ayuda'

const FILAS_DEL_RESUMEN = 3
const YA_ES_LA_PRIMERA = 'Ya es la primera.'
const YA_ES_LA_ULTIMA = 'Ya es la última.'

type Props = {
  tabla: TablaDeAyuda
  primera: boolean
  ultima: boolean
  moviendo: boolean
  alEditar: () => void
  alMover: (hacia: 'arriba' | 'abajo') => void
}

function acciones({ primera, ultima, moviendo, alEditar, alMover }: Omit<Props, 'tabla'>) {
  const lista: AccionDeMenu[] = [
    {
      tipo: 'accion',
      clave: 'editar',
      etiqueta: 'Editar…',
      despuesDeCerrar: true,
      alElegir: alEditar,
    },
    {
      tipo: 'accion',
      clave: 'subir',
      etiqueta: 'Subir',
      deshabilitada: primera || moviendo,
      alElegir: () => {
        alMover('arriba')
      },
    },
    {
      tipo: 'accion',
      clave: 'bajar',
      etiqueta: 'Bajar',
      deshabilitada: ultima || moviendo,
      alElegir: () => {
        alMover('abajo')
      },
    },
  ]
  if (primera) lista.push({ tipo: 'nota', clave: 'motivo-subir', texto: YA_ES_LA_PRIMERA })
  if (ultima) lista.push({ tipo: 'nota', clave: 'motivo-bajar', texto: YA_ES_LA_ULTIMA })
  return lista
}

// Una tabla de ayuda en Configuración: título, moneda, «Desactivada» y sus primeras filas a la vista. Un toque la abre en su modal; el «⋯» lleva
// «Editar…», «Subir» y «Bajar» (apagadas en el borde, con su motivo).
export function TarjetaDeTablaDeAyuda({ tabla, ...resto }: Props) {
  const nombre = `la tabla «${tabla.titulo}»`
  const resumen = resumenDeLaTabla(tabla, FILAS_DEL_RESUMEN)
  return (
    <TarjetaDeLista
      alAbrir={resto.alEditar}
      acciones={
        <MasAcciones
          nombre={nombre}
          id={`${PREFIJO_DE_TABLAS_DE_AYUDA}-${tabla.id}-mas`}
          acciones={acciones(resto)}
        />
      }
    >
      <div className="grid min-w-0 gap-1">
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <AbrirResumen
            nombre={nombre}
            verbo="Editar"
            className="min-w-0 font-medium [overflow-wrap:anywhere] text-(--color-ink)"
          >
            {tabla.titulo}
          </AbrirResumen>
          <span className="text-(length:--text-sm) text-(--color-ink-soft)">{tabla.moneda}</span>
          {tabla.activa ? null : <Badge variant="outline">Desactivada</Badge>}
        </span>
        <p className="min-w-0 text-(length:--text-sm) [overflow-wrap:anywhere] text-(--color-ink-soft)">
          {resumen.filas.length === 0 ? 'Sin filas.' : null}
          {resumen.filas.map((fila, i) => (
            <Fragment key={i}>
              {i > 0 ? ' · ' : null}
              {fila.texto}{' '}
              <span className="whitespace-nowrap tabular-nums">
                <Monto valor={Number(fila.monto)} moneda={tabla.moneda} />
                {fila.hasta === null ? null : (
                  <>
                    {' – '}
                    <Monto valor={Number(fila.hasta)} moneda={tabla.moneda} />
                  </>
                )}
              </span>
            </Fragment>
          ))}
          {resumen.quedan > 0 || resumen.hayMas
            ? ` · y ${resumen.hayMas ? 'más de ' : ''}${String(resumen.quedan)} más`
            : null}
        </p>
      </div>
    </TarjetaDeLista>
  )
}
