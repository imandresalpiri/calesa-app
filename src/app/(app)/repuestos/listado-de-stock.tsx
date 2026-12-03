import { leerCursorDeStock, leerStock } from '@/modules/repuestos'
import { datosO } from '@/shared/lib/errores'
import { CLAVE_DE_CURSOR } from '@/shared/lib/filtros'
import { unParametro } from '@/shared/lib/rutas'
import { StockConDestino } from './stock-con-destino'

type Props = {
  parametros: Record<string, string | string[] | undefined>
  // El flujo del origen elegido.
  flujoId: string
  puedeEditar: boolean
}

// La vista «Stock» de `/repuestos` (8.10-3, C7): el stock del origen elegido, una página por cursor con la sesión de quien mira (sin `repuestos.ver` la base no devuelve filas; la página ya cortó antes).
export async function ListadoDeStock({ parametros, flujoId, puedeEditar }: Props) {
  const pagina = datosO(
    await leerStock(flujoId, leerCursorDeStock(unParametro(parametros[CLAVE_DE_CURSOR]))),
  )
  return <StockConDestino pagina={pagina} puedeEditar={puedeEditar} />
}
