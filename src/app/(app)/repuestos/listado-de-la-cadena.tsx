import type { ReactNode } from 'react'
import {
  CLAVE_DE_ORIGEN_DE_LA_CADENA,
  CLAVE_DE_PROYECTO_DE_LA_CADENA,
  claveDelFlujo,
  destinoDelPanelDe,
  esquemaDeLaCadena,
  flujoDeLaCadena,
  flujoPorConfigurar,
  itemAbiertoDe,
  leerCadenaDeRepuestos,
  leerFlujoDeUnProyecto,
  leerFlujosDeRepuestosVisibles,
  pedidoDeLaCadena,
  rutaDeLaCadena,
} from '@/modules/repuestos'
import { CadenaDeRepuestos } from '@/modules/repuestos/pantallas/flujo-cadena'
import { datosO } from '@/shared/lib/errores'
import { leerFiltros } from '@/shared/lib/filtros'
import type { GrupoDeVistaYOpciones } from '@/shared/ui/filtros'
import type { Permisos } from '@/shared/lib/permisos'
import { unParametro } from '@/shared/lib/rutas'
import { EstadoVacio } from '@/shared/ui/estados'
import { PanelDelItem } from './panel-del-item'
import { grupoDeOrigen } from './vistas-de-repuestos'

type Parametros = Record<string, string | string[] | undefined>

type Props = {
  parametros: Parametros
  permisos: Permisos
  // «Qué ver» en «Vista y opciones» (lo arma la página).
  opciones: readonly GrupoDeVistaYOpciones[]
  // Lo que va en la fila de filtros, junto a «Vista y opciones» (el ⚙ «Configurar»).
  acciones: ReactNode
}

// Qué flujo se dibuja (`flujoDeLaCadena`) y los que se ofrecen: con `?proyecto=`, el de ese proyecto; si no, el de `?origen=` o el primero. Dos lecturas en paralelo.
export async function elegirElFlujo(parametros: Parametros) {
  const [visibles, delProyecto] = await Promise.all([
    leerFlujosDeRepuestosVisibles().then(datosO),
    leerFlujoDeUnProyecto(unParametro(parametros[CLAVE_DE_PROYECTO_DE_LA_CADENA])).then(datosO),
  ])
  const origen = unParametro(parametros[CLAVE_DE_ORIGEN_DE_LA_CADENA])
  return { visibles, elegido: flujoDeLaCadena({ visibles, delProyecto, origen }) }
}

export function SinFlujosDeRepuestos() {
  return <EstadoVacio compacto titulo="Todavía no hay ningún flujo de repuestos." />
}

// La vista «Cadena» de `/repuestos` (8.13-3): el flujo de un origen (o el de «Sin vehículo») por vez, con una lectura por fase y la sesión de quien mira (la página ya cortó sin `repuestos.ver`) y, con `?item=`, el panel del ítem. Una lectura que
// falla sube al `error.tsx` de `(app)` con «Reintentar». El instante de la lectura va al cliente: los días en la fase se cuentan contra él.
export async function ListadoDeLaCadena({ parametros, permisos, opciones, acciones }: Props) {
  const { visibles, elegido } = await elegirElFlujo(parametros)
  if (elegido === null) return <SinFlujosDeRepuestos />
  const esquema = esquemaDeLaCadena()
  const filtros = pedidoDeLaCadena(
    leerFiltros(esquema, parametros),
    unParametro(parametros[CLAVE_DE_PROYECTO_DE_LA_CADENA]),
    elegido.flujoId,
  )
  const cadena = datosO(await leerCadenaDeRepuestos(filtros))
  // Cambiar de origen conserva la búsqueda y suelta lo del flujo anterior: proyecto, fase e ítem.
  const porOrigen = grupoDeOrigen({
    flujos: visibles,
    elegido,
    hrefDe: (origen) => rutaDeLaCadena({ origen, q: filtros.q }),
  })
  return (
    <>
      <CadenaDeRepuestos
        cadena={cadena}
        filtros={filtros}
        esquema={esquema}
        ahora={new Date().toISOString()}
        flujo={flujoPorConfigurar(permisos, elegido)}
        origen={claveDelFlujo(elegido)}
        opciones={[...opciones, porOrigen]}
        acciones={acciones}
      />
      <PanelDelItem
        itemId={itemAbiertoDe(parametros)}
        destino={destinoDelPanelDe(parametros)}
        permisos={permisos}
      />
    </>
  )
}
