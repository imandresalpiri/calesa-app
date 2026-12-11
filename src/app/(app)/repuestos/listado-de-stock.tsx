import type { ReactNode } from 'react'
import {
  esquemaDelStock,
  leerCursorDeStock,
  leerFasesDelStock,
  leerStock,
  pedidoDelStock,
} from '@/modules/repuestos'
import { datosO } from '@/shared/lib/errores'
import { CLAVE_DE_CURSOR, leerFiltros } from '@/shared/lib/filtros'
import { unParametro } from '@/shared/lib/rutas'
import type { VistaDeLista } from '@/shared/lib/vista-de-lista'
import type { GrupoDeVistaYOpciones } from '@/shared/ui/filtros'
import { StockConDestino } from './stock-con-destino'

type Props = {
  parametros: Record<string, string | string[] | undefined>
  // El flujo del origen elegido.
  flujoId: string
  puedeEditar: boolean
  // Tabla o tarjetas, lo que eligió la persona (`repuestos.stock_vista`).
  vistaPreferida: VistaDeLista | null
  // «Qué ver» de «Vista y opciones» y el ⚙ «Configurar»: los arma la página.
  opciones: readonly GrupoDeVistaYOpciones[]
  acciones: ReactNode
}

// La vista «Stock» de `/repuestos` (8.10-3, C7): el stock del origen elegido, una página por cursor con la sesión de quien mira (sin `repuestos.ver` la base no devuelve filas; la
// página ya cortó antes). «Dónde está» y «Más de 30 días» los acota la base; la búsqueda mira la página cargada. El instante de la lectura va al cliente: «hace N días» se cuenta contra él.
export async function ListadoDeStock({
  parametros,
  flujoId,
  puedeEditar,
  vistaPreferida,
  opciones,
  acciones,
}: Props) {
  const fases = datosO(await leerFasesDelStock(flujoId))
  const esquema = esquemaDelStock(fases)
  const ahora = new Date()
  const pedido = pedidoDelStock(leerFiltros(esquema, parametros), fases, ahora)
  const pagina = datosO(
    await leerStock(flujoId, leerCursorDeStock(unParametro(parametros[CLAVE_DE_CURSOR])), pedido),
  )
  return (
    <StockConDestino
      pagina={pagina}
      puedeEditar={puedeEditar}
      esquema={esquema}
      ahora={ahora.toISOString()}
      vistaPreferida={vistaPreferida}
      opciones={opciones}
      acciones={acciones}
    />
  )
}
