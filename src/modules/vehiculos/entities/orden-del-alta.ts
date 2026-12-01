// El alta de vehículo en una columna (el panel «Vehículo» de la hoja de cotizar): las tarjetas del acomodo del origen en el orden en que se leen,
// sin su lugar en la rejilla. Sin el bloque de la subasta: el panel lo abre aparte («Traer de la subasta», `?alta=subasta`). Puras.
import type { LecturaDelAcomodo } from '@/shared/lib/acomodo/forma'
import {
  aplicarElAcomodo,
  type CampoDelModelo,
  type ModeloDelAcomodo,
  type TarjetaColocada,
} from '@/shared/lib/acomodo/modelo'
import { TRAER_DE_LA_SUBASTA } from './modelo-del-alta'

export const ordenDelAlta = <C extends CampoDelModelo>(
  lectura: LecturaDelAcomodo,
  modelo: ModeloDelAcomodo<C>,
): TarjetaColocada<C>[] => aplicarElAcomodo(lectura, modelo, { ocultos: [TRAER_DE_LA_SUBASTA] })
