'use client'

import { cn } from 'cn'
import { SeparadorEntreListas } from '@/shared/ui/filtros'
import { AbrirResumen, SufijoDeVisto, TarjetaDeLista } from '@/shared/ui/lista'
import { MiniaturaDeVehiculo } from '@/shared/ui/miniatura-de-vehiculo'
import { useRegional } from '@/shared/ui/regional'
import {
  ETIQUETA_DE_QUIETO,
  clienteDeLaFila,
  diasQuieto,
  resumenDeFases,
  textoDelUltimoMovimiento,
} from '../../../entities/proyectos/fila-del-listado'
import {
  estadoDeLaFila,
  vehiculoDeLaFila,
  type FilaDeProyecto,
} from '../../../entities/proyectos/listado'
import { AvisoDelAp } from './aviso-del-ap'
import { BarraDeFases } from './barra-de-fases'
import { EstadoDelProyecto } from './estado-del-proyecto'
import type { PropsDeLaListaDeProyectos } from './tabla-de-proyectos'

const REJILLA =
  'grid auto-rows-fr grid-cols-[minmax(0,1fr)] gap-2 md:grid-cols-[repeat(2,minmax(0,1fr))] xl:grid-cols-[repeat(3,minmax(0,1fr))]'

type PropsDeUna = Pick<PropsDeLaListaDeProyectos, 'alAbrir' | 'ahora' | 'telefonos'> & {
  proyecto: FilaDeProyecto
}

// Una tarjeta: el cliente (lo más grande) con su teléfono; el vehículo con su portada, su nombre y su VIN; cómo van los repuestos (la barra por fase y lo mismo con palabras); y al pie
// el N.º, el estado, el AP y el último movimiento. Todas miden lo mismo (la rejilla iguala las filas) y las líneas están siempre, con o sin dato. Un cerrado se atenúa.
function TarjetaDeProyecto({ proyecto, alAbrir, ahora, telefonos }: PropsDeUna) {
  const { zonaHoraria } = useRegional()
  const vehiculo = vehiculoDeLaFila(proyecto)
  const cliente = clienteDeLaFila(proyecto)
  const telefono = telefonos[proyecto.id]
  const quieto = diasQuieto(proyecto, { ahora, zona: zonaHoraria }) !== null
  return (
    <TarjetaDeLista
      estirada
      idDeVisto={proyecto.id}
      alAbrir={() => {
        alAbrir(proyecto.id)
      }}
    >
      <div className={cn('grid min-w-0 content-start gap-2', proyecto.cerradoEn && 'opacity-70')}>
        <div className="min-w-0">
          <p className="line-clamp-2 min-w-0 text-(length:--text-lg) leading-snug font-semibold break-words text-(--color-ink)">
            <AbrirResumen
              nombre={`proyecto ${String(proyecto.numero)} de ${cliente.texto}`}
              className="min-w-0 [overflow-wrap:anywhere]"
            >
              {cliente.texto}
            </AbrirResumen>
            {/* Fuera del botón: su `aria-label` tapa a los hijos. */}
            <SufijoDeVisto id={proyecto.id} />
          </p>
          <p className="min-h-5 text-(length:--text-sm) text-(--color-ink-soft) tabular-nums">
            {telefono ?? '—'}
          </p>
        </div>
        <div className="flex min-w-0 items-start gap-3">
          <MiniaturaDeVehiculo ruta={proyecto.vehiculoPortada} />
          <div className="min-w-0 flex-1 text-(length:--text-sm)">
            <p className="line-clamp-2 font-medium break-words text-(--color-ink)">
              {vehiculo.titulo}
            </p>
            <p className="min-h-5 break-words text-(--color-ink-soft) tabular-nums">
              {proyecto.vin ?? '—'}
            </p>
          </div>
        </div>
        <div className="grid gap-1">
          <BarraDeFases fases={proyecto.resumenPorFase} />
          <p className="line-clamp-2 min-h-10 text-(length:--text-sm) [overflow-wrap:anywhere] text-(--color-ink-soft)">
            {resumenDeFases(proyecto.resumenPorFase)}
          </p>
        </div>
        <div className="flex min-h-10 flex-wrap items-center gap-x-2 gap-y-1 text-(length:--text-sm)">
          <span className="font-medium text-(--color-ink) tabular-nums">#{proyecto.numero}</span>
          <EstadoDelProyecto estado={estadoDeLaFila(proyecto)} />
          <AvisoDelAp fila={proyecto} ahora={ahora} zona={zonaHoraria} />
          <span
            className={cn(
              'text-(--color-ink-soft)',
              quieto && 'font-medium text-(--color-aviso-ink)',
            )}
          >
            {textoDelUltimoMovimiento(proyecto, { ahora, zona: zonaHoraria })}
            {quieto ? ` · ${ETIQUETA_DE_QUIETO}` : ''}
          </span>
        </div>
      </div>
    </TarjetaDeLista>
  )
}

function Rejilla({
  proyectos,
  ...resto
}: Omit<PropsDeUna, 'proyecto'> & { proyectos: readonly FilaDeProyecto[] }) {
  return (
    <ul className={REJILLA}>
      {proyectos.map((proyecto) => (
        <TarjetaDeProyecto key={proyecto.id} proyecto={proyecto} {...resto} />
      ))}
    </ul>
  )
}

// Los proyectos de la página en tarjetas (celular, o escritorio si así se eligió). Con «Ordenar», los que cumplen y los que no van en dos rejillas con su separador entre ambas:
// una línea dentro de una rejilla de filas iguales mediría lo que una tarjeta.
export function TarjetasDeProyectos({ proyectos, orden, ...resto }: PropsDeLaListaDeProyectos) {
  if (orden === null || orden.cumplen >= proyectos.length) {
    return <Rejilla proyectos={proyectos} {...resto} />
  }
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-2">
      {orden.cumplen > 0 ? (
        <Rejilla proyectos={proyectos.slice(0, orden.cumplen)} {...resto} />
      ) : null}
      <SeparadorEntreListas />
      <Rejilla proyectos={proyectos.slice(orden.cumplen)} {...resto} />
    </div>
  )
}
