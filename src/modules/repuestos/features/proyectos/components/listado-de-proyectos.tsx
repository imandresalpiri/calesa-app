'use client'

import type { ReactNode } from 'react'
import { CORTE_DE_LA_TABLA } from '@/shared/lib/ancho'
import type { EsquemaDeFiltros } from '@/shared/lib/filtros'
import type { VistaDeLista } from '@/shared/lib/vista-de-lista'
import { useAlMenos } from '@/shared/ui/ancho-de-pantalla'
import { FilterShell, type GrupoDeVistaYOpciones } from '@/shared/ui/filtros'
import { ConmutadorDeVista } from '@/shared/ui/lista'
import type { EstadoDelListado } from '../../../entities/proyectos/listado'
import type { PaginaDelListado } from '../../../entities/proyectos/pagina-ordenada'
import { useVistaDeLosProyectos } from '../hooks/use-vista-de-los-proyectos'
import { ResultadoDeProyectos } from './resultado-de-proyectos'

type Props = {
  pagina: PaginaDelListado
  esquema: EsquemaDeFiltros
  estado: EstadoDelListado
  porPagina: { valor: number; opciones: readonly number[] }
  // «Nuevo proyecto» con su atajo, si la persona puede crear (`repuestos.editar`): la página decide, no este componente.
  nuevo: ReactNode
  // Lo que va en la fila de filtros antes de «Nuevo proyecto» (lo arma la página: el ⚙ «Configurar»).
  acciones?: ReactNode
  // Los grupos de «Vista y opciones» que arma la página («Qué ver»); «Ítems por página» lo suma `FilterShell`.
  opciones?: readonly GrupoDeVistaYOpciones[]
  // Tabla o tarjetas, lo que eligió la persona (`repuestos.proyectos_vista`); sin elegir, las tarjetas.
  vistaPreferida: VistaDeLista | null
  // El instante de la lectura (ISO) y el teléfono de cada cliente ya escrito, por id de proyecto: los arma la página.
  ahora: string
  telefonos: Readonly<Record<string, string>>
}

const NOMBRE_DE_LA_VISTA: Record<VistaDeLista, string> = { tabla: 'Tabla', tarjetas: 'Tarjetas' }

// `/repuestos`: los proyectos de repuestos con sus filtros en la URL (`?q=`, `?estado=`, `?por=`, `?cursor=`). La fila abre `/repuestos/<id>`.
export function ListadoDeProyectos({
  pagina,
  esquema,
  estado,
  porPagina,
  nuevo,
  acciones,
  opciones = [],
  vistaPreferida,
  ahora,
  telefonos,
}: Props) {
  const vista = useVistaDeLosProyectos(vistaPreferida)
  const enEscritorio = useAlMenos(CORTE_DE_LA_TABLA)
  // «Tabla | Tarjetas» sólo desde `md`: por debajo siempre son tarjetas y no hay nada que elegir.
  const grupos: GrupoDeVistaYOpciones[] = enEscritorio
    ? [
        ...opciones,
        {
          clave: 'vista',
          titulo: 'Vista',
          contenido: <ConmutadorDeVista vista={vista.vista} alCambiar={vista.cambiar} />,
          resumen: NOMBRE_DE_LA_VISTA[vista.vista],
          sinRed: 'sigue',
        },
      ]
    : [...opciones]
  return (
    <FilterShell
      esquema={esquema}
      porPagina={porPagina}
      acciones={
        <>
          {acciones}
          {nuevo}
        </>
      }
      opciones={grupos}
    >
      <ResultadoDeProyectos
        pagina={pagina}
        estado={estado}
        nuevo={nuevo}
        vista={vista.vista}
        ahora={ahora}
        telefonos={telefonos}
      />
    </FilterShell>
  )
}
