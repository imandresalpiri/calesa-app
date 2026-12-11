'use client'

import { formatearFecha } from '@/shared/lib/fechas'
import { AbrirResumen, MasAcciones, TarjetaDeLista } from '@/shared/ui/lista'
import { Monto } from '@/shared/ui/monto'
import { useRegional } from '@/shared/ui/regional'
import { textoDelSello } from '../../../entities/dinero/pago'
import { accionesDeMenuDelPago, type AccionesDelMenuDelPago } from './menu-del-pago'

type Props = AccionesDelMenuDelPago

// Un pago de la unidad: concepto, fecha, método, el monto en su moneda y, si no es la base, el equivalente que guardó la base (`monto_base`: acá nunca se calcula). Sin confirmar dice
// «Sin confirmar» y, con la clave, su «⋯» ofrece «Confirmar pago» (toda acción va ahí: ningún botón suelto); confirmado muestra el sello (quién y cuándo) y ningún control de edición. Tocarla abre su panel, también sin permiso de editar y con el pago confirmado (en lectura).
export function FilaDePago(props: Props) {
  const { pago, alEditar } = props
  const { monedaBase, zonaHoraria } = useRegional()
  const menu = accionesDeMenuDelPago(props)
  const nombre = `pago ${pago.concepto}`
  const sello = textoDelSello(pago, zonaHoraria)
  return (
    <TarjetaDeLista
      alAbrir={alEditar}
      acciones={
        menu.length > 0 ? (
          <MasAcciones nombre={nombre} acciones={menu} id={`pago-${pago.id}-mas`} />
        ) : null
      }
    >
      <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <AbrirResumen nombre={nombre} className="min-w-0 font-medium break-words">
          {pago.concepto}
        </AbrirResumen>
        <span className="text-(length:--text-sm) text-(--color-ink-soft)">
          {formatearFecha(pago.fecha, { zona: zonaHoraria })}
        </span>
      </div>
      {pago.metodo ? (
        <p className="min-w-0 text-(length:--text-sm) break-words text-(--color-ink-soft)">
          {pago.metodo}
        </p>
      ) : null}
      <p className="flex min-w-0 flex-wrap items-baseline gap-x-2 text-(length:--text-sm)">
        <Monto valor={pago.monto} moneda={pago.moneda} className="font-medium" />
        {pago.moneda !== monedaBase ? (
          <span className="text-(--color-ink-soft)">
            Equivale a <Monto valor={pago.montoBase} />
          </span>
        ) : null}
      </p>
      <p
        className="min-w-0 text-(length:--text-sm) break-words text-(--color-ink-soft)"
        data-sello={sello === null ? 'sin-confirmar' : 'confirmado'}
      >
        {sello ?? 'Sin confirmar'}
      </p>
    </TarjetaDeLista>
  )
}
