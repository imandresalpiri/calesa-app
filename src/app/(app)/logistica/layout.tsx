import type { ReactNode } from 'react'
import { CLASE_DE_ARRIBA_DE_LA_LISTA } from './arriba-de-la-lista'

// Logística (6.01): cada página dibuja arriba su barra (`BarraDeLogistica`: los orígenes y las pestañas del elegido) y, debajo, su contenido. El layout no lleva
// la barra: no recibe `?origen=` ni se vuelve a dibujar al navegar entre páginas hermanas. Sí le dice a la caja de la lista cuánto ocupa la barra.
export default function LayoutDeLogistica({ children }: { children: ReactNode }) {
  return <div className={`grid gap-4 ${CLASE_DE_ARRIBA_DE_LA_LISTA}`}>{children}</div>
}
