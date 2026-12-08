'use client'

import type { ReactNode } from 'react'
import { formatearFecha } from '@/shared/lib/fechas'
import { useRegional } from '@/shared/ui/regional'
import type { DocumentoDeLaUnidad } from '../../../entities/documentos/documento'
import { formatearBytes } from '../../../entities/documentos/tamano'
import { textoDelVencimiento } from '../../../entities/documentos/vencimiento'
import { Badge } from '@/shared/ui/badge'
import { EstadoDelDocumento } from './estado-del-documento'

const OTRA_PERSONA = 'otra persona'

type Nombres = Readonly<Record<string, string>>

function nombreDe(id: string | null, nombres: Nombres): string | null {
  return id ? (nombres[id] ?? OTRA_PERSONA) : null
}

// El estado en texto y el vencimiento («Vence el 3 mar 2027», «Vencido»): lo que la fila y la vista previa dicen primero.
export function EstadoYVencimiento({
  documento,
  hoy,
}: {
  documento: Pick<DocumentoDeLaUnidad, 'estado' | 'venceEl'>
  hoy: string
}) {
  const vencimiento = textoDelVencimiento(documento.venceEl, hoy)
  return (
    <>
      <EstadoDelDocumento estado={documento.estado} />
      {vencimiento ? (
        <Badge variant={vencimiento === 'Vencido' ? 'destructive' : 'outline'}>{vencimiento}</Badge>
      ) : null}
    </>
  )
}

// «Subido por Ana el 3 mar 2027 · Revisado por Luis el 4 mar 2027», en una línea (entera en `title`): sin nombre un uuid nunca se muestra (D8).
function Autoria({ documento, nombres }: { documento: DocumentoDeLaUnidad; nombres: Nombres }) {
  const { zonaHoraria } = useRegional()
  const subidoPor = nombreDe(documento.subidoPor, nombres)
  const revisadoPor = nombreDe(documento.revisadoPor, nombres)
  const fecha = (iso: string) => formatearFecha(iso, { zona: zonaHoraria })
  const subido = `Subido${subidoPor ? ` por ${subidoPor}` : ''} el ${fecha(documento.creadoEn)}`
  const texto = documento.revisadoEn
    ? `${subido} · Revisado${revisadoPor ? ` por ${revisadoPor}` : ''} el ${fecha(documento.revisadoEn)}`
    : subido
  return (
    <p className="min-w-0 truncate text-(length:--text-xs)" title={texto}>
      {texto}
    </p>
  )
}

// La franja bajo el visor: a la izquierda estado, vencimiento y peso; a la derecha `portal` (en el celular, debajo). Después el motivo del rechazo, quién lo subió y revisó y la nota.
export function DatosDelDocumento({
  documento,
  nombres,
  hoy,
  portal,
}: {
  documento: DocumentoDeLaUnidad
  nombres: Nombres
  hoy: string
  portal: ReactNode
}) {
  return (
    <div
      className="grid shrink-0 grid-cols-[minmax(0,1fr)] gap-y-0 text-(length:--text-sm) text-(--color-ink-soft) sm:gap-y-1"
      data-datos-del-documento
    >
      <div className="flex min-w-0 flex-col sm:flex-row sm:items-start sm:justify-between sm:gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 sm:min-h-11 md:min-h-8">
          <EstadoYVencimiento documento={documento} hoy={hoy} />
          {documento.bytes !== null ? <span>{formatearBytes(documento.bytes)}</span> : null}
        </div>
        {portal}
      </div>
      {documento.estado === 'rechazado' && documento.motivoDeRechazo ? (
        <p className="text-destructive min-w-0 break-words">
          Rechazado: {documento.motivoDeRechazo}
        </p>
      ) : null}
      <Autoria documento={documento} nombres={nombres} />
      {documento.nota ? (
        <p className="min-w-0 break-words text-(--color-ink)">{documento.nota}</p>
      ) : null}
    </div>
  )
}
