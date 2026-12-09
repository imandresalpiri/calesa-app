'use client'

import { textoDelSaludo } from '../../../entities/saludo'
import { useNombreDeSaludo } from '../hooks/use-nombre-de-saludo'
import { useSaludoDelMomento } from '../hooks/use-saludo-del-momento'

// El lugar se reserva con las dos variantes más anchas, invisibles (`::before` y `::after`, en la misma celda): ni al montar ni al cambiar
// la hora se mueve lo que va a su derecha.
const RESERVA =
  'before:invisible before:col-start-1 before:row-start-1 before:truncate before:content-[attr(data-tarde)] after:invisible after:col-start-1 after:row-start-1 after:truncate after:content-[attr(data-noche)]'

// El saludo de la barra superior (docs/GLOSARIO.md › «Saludo»), a la derecha de «Recargar la página». Texto plano. Bajo 28 rem de barra no
// se dibuja; y si queda menos de 6 rem libres, pasa a una segunda línea que no se ve: se oculta antes que empujar los botones.
export function SaludoDeLaBarra({ automatico }: { automatico: string | null }) {
  const { elegido } = useNombreDeSaludo()
  const saludo = useSaludoDelMomento()
  const nombre = elegido ?? automatico
  const texto = saludo === null ? null : textoDelSaludo(saludo, nombre)
  return (
    <div
      data-hueco="saludo"
      className="hidden h-6 min-w-0 shrink-[999] flex-wrap overflow-hidden @min-[28rem]:flex"
    >
      <span aria-hidden className="h-6 w-0" />
      <p
        title={texto ?? undefined}
        data-tarde={textoDelSaludo('Buenas tardes', nombre)}
        data-noche={textoDelSaludo('Buenas noches', nombre)}
        className={`grid min-w-24 grow basis-0 grid-cols-[minmax(0,1fr)] text-(length:--text-sm) leading-6 text-(--color-ink) ${RESERVA}`}
      >
        <span className="col-start-1 row-start-1 truncate">{texto}</span>
      </p>
    </div>
  )
}
