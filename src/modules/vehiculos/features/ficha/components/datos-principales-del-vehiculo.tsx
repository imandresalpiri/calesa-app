'use client'

import { useId } from 'react'
import type {
  CampoDeLayout,
  Categoria,
  DatoClaveResuelto,
  OrigenResumen,
} from '@/modules/origenes/client'
import { Dato, ValorMostrado } from '@/shared/ui/campos'
import { TITULO_DE_BLOQUE } from '@/shared/ui/ficha-en-bloques/estilos'
import { useRegional } from '@/shared/ui/regional'
import { datosClaveDelVehiculo } from '../../../entities/datos-clave-del-vehiculo'
import type { Vehiculo } from '../../../entities/vehiculo'

type Props = {
  vehiculo: Vehiculo
  origen: OrigenResumen
  categorias: readonly Categoria[]
  // Los datos clave del origen (≤ 4, la lista guardada o la de fábrica) y los campos del layout que son datos clave: los demás no viajan.
  datosClave: readonly DatoClaveResuelto[]
  camposClave: readonly CampoDeLayout[]
}

// «Datos principales» de la columna izquierda de la ficha: sólo los datos clave del origen, en su orden, en dos columnas (rótulo chico arriba y valor
// abajo; en una con menos de 18 rem de contenedor, como con el texto al 200 %). Todos los datos están en la ficha completa.
export function DatosPrincipalesDelVehiculo({
  vehiculo,
  origen,
  categorias,
  datosClave,
  camposClave,
}: Props) {
  const { locale, zonaHoraria } = useRegional()
  const id = useId()
  const datos = datosClaveDelVehiculo(datosClave, vehiculo, {
    tipoDeOrigen: origen.tipo,
    campos: camposClave,
    categorias,
    locale,
    zona: zonaHoraria,
  })
  return (
    <section aria-labelledby={id} className="@container grid min-w-0 gap-3">
      <h2 id={id} className={TITULO_DE_BLOQUE}>
        Datos principales
      </h2>
      {datos.length > 0 ? (
        <dl className="grid grid-cols-1 gap-x-4 gap-y-3 @[18rem]:grid-cols-2 [&_dd]:font-medium">
          {datos.map((dato) => (
            <Dato key={dato.clave} etiqueta={dato.etiqueta}>
              <ValorMostrado valor={dato.valor} />
            </Dato>
          ))}
        </dl>
      ) : null}
    </section>
  )
}
