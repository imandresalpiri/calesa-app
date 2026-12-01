'use client'

import { useSearchParams } from 'next/navigation'
import { VistasGuardadas, type VistaGuardada } from '@/modules/equipo/client'
import { parametrosDeFiltros, type EsquemaDeFiltros } from '@/shared/lib/filtros'
import { useFiltrosDelListado } from '@/shared/ui/filtros'
import { CLAVE_DE_VISTA, esVistaDeLista } from '@/shared/lib/vista-de-lista'
import { CLAVE_DE_ALCANCE, VALOR_TODOS, type ModoDelListado } from '../../../entities/alcance'

type Props = {
  esquema: EsquemaDeFiltros
  vistas: readonly VistaGuardada[]
  modo: ModoDelListado
}

// Las vistas guardadas de los leads: los filtros de ahora, si se miran todos, «todos» y, si la persona la eligió (`?vista=`), tabla o tarjetas (una vista
// sin ella se ve como la persona prefiere). Una vista
// de «todos» aplicada por quien ya no lo puede ver se lee como «míos»: el parámetro se ignora.
export function VistasDeLeads({ esquema, vistas, modo }: Props) {
  const filtros = useFiltrosDelListado()
  const pedida = useSearchParams().get(CLAVE_DE_VISTA)
  return (
    <VistasGuardadas
      pantalla="leads"
      vistas={vistas}
      actuales={{
        ...(modo === 'todos' ? { [CLAVE_DE_ALCANCE]: VALOR_TODOS } : {}),
        ...(esVistaDeLista(pedida) ? { [CLAVE_DE_VISTA]: pedida } : {}),
        ...parametrosDeFiltros(esquema, filtros.valores),
      }}
      puedeGuardar={filtros.hayFiltros || modo === 'todos'}
    />
  )
}
