'use client'

import type { ReactNode } from 'react'
import { cn } from 'cn'
import { valorMostrado } from '@/shared/lib/campos'
import { ValorMostrado } from '@/shared/ui/campos'
import { Monto } from '@/shared/ui/monto'
import { useRegional } from '@/shared/ui/regional'
import type { CampoDeVehiculo } from '../../../entities/campo'
import {
  ROTULO_DEL_COSTO_ESTIMADO,
  type CotizacionAprobadaDeLaFila,
} from '../../../entities/cotizacion-aprobada-de-la-fila'
import {
  encabezadoDePrecio,
  precioDeLaFila,
  type ColumnaDePrecio,
} from '../../../entities/precio-de-la-fila'
import type { Vehiculo } from '../../../entities/vehiculo'
import { CostoEstimado } from './costo-estimado'
import { CLASES_DEL_COSTO_DESTACADO } from './jerarquia-de-la-subasta'

// Lo que se resuelve una vez por página: las mismas filas en todas las tarjetas de la pestaña del origen.
export type FilasDeLaTarjeta = {
  columnaPrecio: ColumnaDePrecio
  // Los campos «en tarjeta» del layout, sin el de la puja ni el de la compra directa (se ven en la tabla, no en la tarjeta).
  campos: readonly CampoDeVehiculo[]
  // Quien mira ve cotizaciones en algún origen: la fila «Costo estimado» existe.
  conCostoEstimado: boolean
  // En un origen de subasta, la cuenta regresiva del cierre de cada vehículo en subasta, con el instante del servidor; nulo = no aplica.
  cuentaRegresiva: { ahora: string } | null
}

type Props = FilasDeLaTarjeta & {
  vehiculo: Pick<Vehiculo, 'precio' | 'atributos' | 'estadoSubasta'>
  aprobada: CotizacionAprobadaDeLaFila | null
}

// Una fila de datos de la tarjeta.
type Dato = {
  clave: string
  rotulo: ReactNode
  // Nulo = falta el dato: «—».
  valor: ReactNode
  // A lo ancho (el costo estimado: monto y modo).
  ancho?: boolean
  // Un monto no se corta: lo que se corta con «…» es un texto.
  dinero?: boolean
  // Lo destaca sobre las demás filas (el costo estimado en un origen de subasta).
  destacado?: boolean
}

// Sin envoltorio por fila (cien tarjetas son cien veces cada nodo: `docs/RENDIMIENTO.md` › «Ítems por página»): el `dt` y el `dd` van directo en la grilla, en
// ese orden, y la columna la dice la clase; `grid-flow-row-dense` pone el `dd` bajo su `dt`. «—» es texto, sin otro nodo.
function Celdas({ dato, columna }: { dato: Dato; columna: 1 | 2 }) {
  const lugar = dato.ancho ? 'col-span-2' : columna === 1 ? 'col-start-1' : 'col-start-2'
  return (
    <>
      <dt className={cn(lugar, 'truncate pt-1.5 text-(length:--text-xs) text-(--color-ink-soft)')}>
        {dato.rotulo}
      </dt>
      <dd
        className={cn(
          lugar,
          'min-w-0',
          dato.destacado ? CLASES_DEL_COSTO_DESTACADO : 'text-(length:--text-sm)',
          dato.valor === null ? 'text-(--color-ink-faint)' : 'text-(--color-ink)',
          dato.dinero ? 'whitespace-nowrap' : 'truncate',
        )}
      >
        {dato.valor ?? '—'}
      </dd>
    </>
  )
}

// Los datos de la tarjeta de la lista, pegados abajo (`mt-auto`): filas fijas, iguales en toda la pestaña, con «—» si falta el dato. Así todas las tarjetas
// miden lo mismo y sus filas quedan alineadas. Primero el precio (no en un origen con puja: ahí la puja y la compra directa se ven sólo en la tabla), el costo
// estimado a lo ancho y después los campos «en tarjeta» de a dos.
export function DatosDeLaTarjeta(props: Props) {
  const { vehiculo, aprobada, columnaPrecio, campos, conCostoEstimado } = props
  // Origen de subasta: lo dice la cuenta regresiva (`FilasDeLaTarjeta`), con o sin cuenta en este vehículo.
  const enSubasta = props.cuentaRegresiva !== null
  const { locale, zonaHoraria } = useRegional()
  const deDos: Dato[] = []
  if (columnaPrecio.tipo === 'precio') {
    const precio = precioDeLaFila(vehiculo, columnaPrecio)
    deDos.push({
      clave: 'precio',
      rotulo: encabezadoDePrecio(columnaPrecio),
      valor: precio === null ? null : <Monto valor={precio.valor} />,
      dinero: true,
    })
  }
  for (const campo of campos) {
    const mostrado = valorMostrado(campo, vehiculo.atributos[campo.clave], {
      locale,
      zona: zonaHoraria,
    })
    deDos.push({
      clave: `campo-${campo.clave}`,
      rotulo: campo.etiqueta,
      valor: mostrado.tipo === 'vacio' ? null : <ValorMostrado valor={mostrado} />,
    })
  }
  const costo: Dato | null = conCostoEstimado
    ? {
        clave: 'costo',
        rotulo: ROTULO_DEL_COSTO_ESTIMADO,
        valor: aprobada === null ? null : <CostoEstimado aprobada={aprobada} />,
        ancho: true,
        dinero: true,
        destacado: enSubasta,
      }
    : null
  // El costo estimado va después de la primera fila de a dos; en un origen de subasta, primero y destacado (después del nombre y de la cuenta regresiva, que
  // `TarjetaVehiculo` pone arriba).
  const datos =
    costo === null
      ? deDos
      : enSubasta
        ? [costo, ...deDos]
        : [...deDos.slice(0, 2), costo, ...deDos.slice(2)]
  let enFila = 0
  return (
    <dl className="mt-auto grid grid-flow-row-dense grid-cols-2 gap-x-3 border-t border-(--color-line) pt-1.5">
      {datos.map((dato) => {
        const columna = dato.ancho ? 1 : (((enFila++ % 2) + 1) as 1 | 2)
        return <Celdas key={dato.clave} dato={dato} columna={columna} />
      })}
    </dl>
  )
}
