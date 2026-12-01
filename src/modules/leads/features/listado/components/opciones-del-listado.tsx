'use client'

import type { VistaGuardada } from '@/modules/equipo/client'
import { CORTE_DE_LA_TABLA } from '@/shared/lib/ancho'
import type { EsquemaDeFiltros } from '@/shared/lib/filtros'
import type { VistaDeLista } from '@/shared/lib/vista-de-lista'
import { useAlMenos } from '@/shared/ui/ancho-de-pantalla'
import type { GrupoDeVistaYOpciones } from '@/shared/ui/filtros'
import { ConmutadorDeVista as ConmutadorDeTablaOTarjetas } from '@/shared/ui/lista'
import type { ModoDelListado } from '../../../entities/alcance'
import { ConmutadorDeVista } from '../../embudo/components/conmutador-de-vista'
import { OpcionesDeCsv } from '../../exportar/components/opciones-de-csv'
import { EnlaceAPapeleraDeLeads } from '../../papelera/components/enlace-a-papelera'
import { SelectorDeAlcance } from './selector-de-alcance'
import { VistasDeLeads } from './vistas-de-leads'

type Datos = {
  esquema: EsquemaDeFiltros
  vistas: readonly VistaGuardada[]
  modo: ModoDelListado
  puedeVerTodos: boolean
  puedeExportar: boolean
  puedeCrear: boolean
  puedeAbrirPapelera: boolean
  alExportar: () => void
  vista: { vista: VistaDeLista; cambiar: (vista: VistaDeLista) => void }
}

const NOMBRE_DE_LA_VISTA: Record<VistaDeLista, string> = { tabla: 'Tabla', tarjetas: 'Tarjetas' }

// Los grupos de «Vista y opciones» del listado de leads: «Lista | Embudo», «Tabla | Tarjetas» (sólo en escritorio: por debajo de 768 px siempre van
// las tarjetas), el alcance, las vistas guardadas y «Más» (CSV y papelera), cada uno sólo para quien puede. «Ítems por página» lo suma `FilterShell`.
// Cambiar tabla o tarjetas no cierra el panel ni necesita red (se guarda en la cuenta con su aviso de siempre).
export function useOpcionesDelListado(datos: Datos): GrupoDeVistaYOpciones[] {
  const { modo, puedeVerTodos, puedeExportar, puedeCrear, puedeAbrirPapelera } = datos
  const enEscritorio = useAlMenos(CORTE_DE_LA_TABLA)
  const grupos: GrupoDeVistaYOpciones[] = [
    {
      clave: 'vista',
      titulo: 'Vista',
      contenido: <ConmutadorDeVista actual="lista" />,
      resumen: 'Lista',
    },
  ]
  if (enEscritorio) {
    grupos.push({
      clave: 'forma',
      titulo: 'Tabla o tarjetas',
      contenido: (
        <ConmutadorDeTablaOTarjetas vista={datos.vista.vista} alCambiar={datos.vista.cambiar} />
      ),
      resumen: NOMBRE_DE_LA_VISTA[datos.vista.vista],
      sinRed: 'sigue',
    })
  }
  if (puedeVerTodos) {
    grupos.push({
      clave: 'alcance',
      titulo: 'Qué leads ver',
      contenido: <SelectorDeAlcance modo={modo} />,
      resumen: modo === 'todos' ? 'Todos' : 'Míos',
    })
  }
  grupos.push({
    clave: 'vistas',
    titulo: 'Vistas guardadas',
    contenido: <VistasDeLeads esquema={datos.esquema} vistas={datos.vistas} modo={modo} />,
  })
  if (puedeExportar || puedeCrear || puedeAbrirPapelera) {
    grupos.push({
      clave: 'mas',
      titulo: 'Más',
      contenido: (
        <>
          <OpcionesDeCsv
            puedeExportar={puedeExportar}
            puedeImportar={puedeCrear}
            alExportar={datos.alExportar}
          />
          {puedeAbrirPapelera ? <EnlaceAPapeleraDeLeads /> : null}
        </>
      ),
    })
  }
  return grupos
}
