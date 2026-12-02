'use client'

import { VistasGuardadas, type VistaGuardada } from '@/modules/equipo/client'
import { parametrosDeFiltros, type EsquemaDeFiltros } from '@/shared/lib/filtros'
import { CLAVE_DE_VISTA, type VistaDeLista } from '@/shared/lib/vista-de-lista'
import { useFiltrosDelListado } from '@/shared/ui/filtros'
import { CLAVE_DE_AGRUPAR } from '../../../entities/listado/grupos-del-listado'
import { CLAVE_DE_ORIGEN } from '../../../entities/ruta-de-la-hoja'

type Props = {
  esquema: EsquemaDeFiltros
  vistas: readonly VistaGuardada[]
  // Cómo se ve ahora: una vista guardada lo recuerda también (tabla o tarjetas y si va agrupada).
  vista: VistaDeLista
  agrupar: boolean
  // La pestaña de origen elegida (null = «Todos»): no es del esquema, pero la vista la guarda.
  origen: string | null
}

// Las vistas guardadas de las cotizaciones: la búsqueda y los filtros de ahora (`?q=`, `?origen=`, `?clase=`, `?cuales=`; el origen es de las pestañas, no del esquema), la vista (`?vista=`) y la agrupación
// (`?agrupar=`). `?vehiculo=` y `?lead=` no son del esquema: una vista no los guarda. Una vista con un origen que quien mira ya no ve, o un filtro que ya no existe, se
// aplica sin él (la lectura de la URL lo descarta); una vieja, sin vista ni agrupación, deja las de la persona.
export function VistasDeCotizaciones({ esquema, vistas, vista, agrupar, origen }: Props) {
  const filtros = useFiltrosDelListado()
  return (
    <VistasGuardadas
      pantalla="cotizaciones"
      vistas={vistas}
      actuales={{
        ...parametrosDeFiltros(esquema, filtros.valores),
        ...(origen === null ? {} : { [CLAVE_DE_ORIGEN]: origen }),
        [CLAVE_DE_VISTA]: vista,
        [CLAVE_DE_AGRUPAR]: agrupar ? 'si' : 'no',
      }}
      puedeGuardar={filtros.hayFiltros || origen !== null}
    />
  )
}
