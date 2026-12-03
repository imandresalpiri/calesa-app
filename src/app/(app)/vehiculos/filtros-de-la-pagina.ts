import {
  condicionesDe,
  esquemaDeFiltros,
  esSubastaElegida,
  FILTRO_SUBASTA,
  leerCursorDelCierre,
  ordenElegido,
} from '@/modules/vehiculos'
import { CLAVE_DE_CURSOR, leerFiltros, ordenaDeVerdad } from '@/shared/lib/filtros'
import { cursorDelModo } from '@/shared/lib/filtros/tramos'
import { leerCursor } from '@/shared/lib/paginacion'
import { unParametro } from '@/shared/lib/rutas'

type FuentesDeLaPagina = Parameters<typeof esquemaDeFiltros>[0] & {
  campos: Parameters<typeof condicionesDe>[0]
  vitrina: NonNullable<Parameters<typeof condicionesDe>[2]>['vitrina']
}

// Lo que la URL del inventario pide de sus filtros: el esquema (el por defecto del orden depende de «Subasta»: se mira antes), las condiciones, si ordenan en vez
// de quitar (`?modo=ordenar`) y el cursor de ese orden y de ese modo (el de otro es la primera página).
export function filtrosDeLaPagina(
  parametros: Awaited<PageProps<'/vehiculos'>['searchParams']>,
  {
    fuentes,
    deSubasta,
    zona,
    limpiezaHasta,
    ahora,
  }: {
    fuentes: FuentesDeLaPagina
    deSubasta: boolean
    zona: string
    limpiezaHasta: string | null
    ahora: string
  },
) {
  const esquema = esquemaDeFiltros({
    ...fuentes,
    ...(limpiezaHasta === null ? {} : { limpieza: { activa: true } }),
    conSubasta: deSubasta,
    subastaElegida: esSubastaElegida(unParametro(parametros[FILTRO_SUBASTA])),
  })
  const valores = leerFiltros(esquema, parametros)
  const orden = ordenElegido(esquema, valores)
  const ordena = ordenaDeVerdad(esquema, valores)
  const textoDelCursor = unParametro(parametros[CLAVE_DE_CURSOR])
  return {
    esquema,
    orden,
    ordena,
    condiciones: condicionesDe(fuentes.campos, valores, {
      zona,
      vitrina: fuentes.vitrina,
      ahora,
      ...(limpiezaHasta === null ? {} : { limpieza: { hasta: limpiezaHasta } }),
    }),
    cursor: cursorDelModo(
      orden === 'cierre' ? leerCursorDelCierre(textoDelCursor) : leerCursor(textoDelCursor),
      ordena,
    ),
  }
}
