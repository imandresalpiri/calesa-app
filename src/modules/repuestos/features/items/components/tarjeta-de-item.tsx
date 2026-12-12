'use client'

import { formatearNumero } from '@/shared/lib/formato'
import { AbrirResumen, MasAcciones, TarjetaDeLista } from '@/shared/ui/lista'
import { columnasDeLaTabla } from '../../../entities/items/columnas-de-la-tabla'
import type { FilaDeLaHoja } from '../../../entities/items/hoja'
import { queEsElItem } from '../../../entities/items/que-es'
import type { ApoyoDeLaLista } from './apoyo-de-la-tabla'
import { celdaDe, EnStock } from './celdas-de-la-tabla'

type Props = { fila: FilaDeLaHoja; apoyo: ApoyoDeLaLista }

// Un repuesto como tarjeta (`docs/UX.md`: «Repuestos del proyecto»): qué es y su cantidad, su estado con el botón del siguiente arriba y, debajo, los mismos datos de la hoja «Pedidos» en el
// mismo orden que las columnas, cada uno con su rótulo y editable ahí mismo. Todas llevan las mismas líneas (lo que falta dice «—»): miden lo mismo. Un clic fuera de un dato abre su panel
// (`?item=`); el «⋯» va arriba a la derecha. Ninguna tarjeta dentro de otra.
export function TarjetaDeItem({ fila, apoyo }: Props) {
  const queEs = queEsElItem(fila, apoyo.contexto.catalogos)
  const nombre = queEs ?? fila.descripcion
  const datos = columnasDeLaTabla(apoyo.proveedores !== null).filter(
    (c) => c.clave !== 'repuesto' && c.clave !== 'estado',
  )
  return (
    <TarjetaDeLista
      estirada
      alAbrir={() => {
        apoyo.alAbrir(fila.id)
      }}
      acciones={
        <MasAcciones nombre={fila.descripcion} acciones={apoyo.acciones(fila)} id={fila.id} />
      }
    >
      <div
        data-tarjeta-de-item={fila.id}
        data-fila-de-item={fila.id}
        className="grid min-w-0 content-start gap-2"
      >
        <div className="grid min-w-0 gap-0.5 pr-10">
          <AbrirResumen
            nombre={nombre}
            className="min-w-0 text-(length:--text-lg) leading-snug font-semibold [overflow-wrap:anywhere]"
          >
            {nombre}
          </AbrirResumen>
          <p
            title={fila.descripcion}
            className="min-h-5 truncate text-(length:--text-sm) text-(--color-ink-soft)"
          >
            <span>{queEs === null ? '—' : fila.descripcion}</span>
            {' · '}
            <span className="tabular-nums">Cantidad: {formatearNumero(fila.cantidad)}</span>
          </p>
        </div>
        <EnStock fila={fila} />
        {celdaDe('estado', fila, apoyo)}
        <dl className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-x-3 gap-y-2 @md:grid-cols-[repeat(2,minmax(0,1fr))]">
          {datos.map((columna) => (
            <div key={columna.clave} className="grid min-w-0 gap-0.5">
              <dt className="text-(length:--text-xs) text-(--color-ink-soft)">{columna.titulo}</dt>
              <dd className="min-w-0 text-(length:--text-sm)">
                {celdaDe(
                  columna.clave as Exclude<typeof columna.clave, 'repuesto' | 'estado'>,
                  fila,
                  apoyo,
                )}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </TarjetaDeLista>
  )
}
