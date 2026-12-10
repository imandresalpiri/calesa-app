'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import {
  useLecturaDeLaBusqueda,
  type EstadoDeLaBusqueda,
} from '@/shared/ui/ficha-en-bloques/use-lectura-de-la-busqueda'
import { buscarOportunidadesDelLead } from '../../../composicion.client'
import type { Embudo } from '../../../entities/embudo'
import type { Oportunidad, OportunidadDelLead } from '../../../entities/oportunidad'
import type { PaginaDeOportunidadesDelLead } from '../../../entities/repositorios-de-oportunidades'
import {
  embudoDeLaBusqueda,
  embudoDeLaFicha,
  tableroDelLead,
} from '../../../entities/tablero-del-lead'
import type { BloqueDeOportunidades } from './use-bloque-de-oportunidades'
import { useOportunidades } from './use-oportunidades'

// Qué se dibuja en lugar del selector y el tablero: nada (el tablero de lo encontrado), el esqueleto (la primera lectura), el fallo o el
// vacío por búsqueda («Nada con «…»»).
export type VistaDeLaBusqueda = 'tablero' | 'esqueleto' | 'fallo' | 'vacio'

const SIN_NADA = { oportunidades: [], hayMas: false }

// Lo que identifica lo que mandó el servidor: si cambia (se volvió a leer la ficha), se vuelve a buscar.
const versionDe = (inicial: readonly OportunidadDelLead[]) =>
  inicial.map((o) => `${o.id}:${o.actualizadoEn}`).join(',')

function vistaDe(
  estado: EstadoDeLaBusqueda,
  encontrada: PaginaDeOportunidadesDelLead | null,
): VistaDeLaBusqueda {
  if (estado === 'error') {
    return 'fallo'
  }
  if (encontrada === null) {
    return 'esqueleto'
  }
  return encontrada.oportunidades.length > 0 ? 'tablero' : 'vacio'
}

type Args = {
  leadId: string
  // El término de la URL (`useBusquedaDelBloque`); nulo: no se busca.
  termino: string | null
  // Lo que mandó el servidor para el bloque.
  inicial: readonly OportunidadDelLead[]
  embudos: readonly Embudo[]
  // El bloque de siempre: su embudo es el que se prefiere al buscar, y lo que se crea o edita se pone también en él.
  normal: BloqueDeOportunidades
}

// La búsqueda del bloque «Oportunidades» (`docs/GLOSARIO.md` › «Búsqueda en un bloque»): una página de las que coinciden (título, embudo
// o etapa), leída en la base, con la misma forma que el bloque de siempre para que se dibuje con sus mismos componentes. Su embudo es el de
// siempre si tiene algo encontrado y, si no, el primero que lo tenga (`embudoDeLaBusqueda`). Elegir otro en el selector vale sólo mientras
// dura el término: no llama al `elegir()` de siempre, que guarda la preferencia. Mover, eliminar o guardar mientras se busca cambia lo
// encontrado; al cerrar la búsqueda, la ficha se vuelve a leer (lo de siempre no lo vio).
export function useBusquedaDeOportunidades({ leadId, termino, inicial, embudos, normal }: Args) {
  const router = useRouter()
  const lectura = useLecturaDeLaBusqueda(
    termino,
    (texto) => buscarOportunidadesDelLead({ leadId, texto }),
    versionDe(inicial),
  )
  const encontrada = lectura.estado === 'error' ? null : lectura.datos
  const encontradas = useOportunidades(leadId, encontrada ?? SIN_NADA, embudos)
  const [elegidoEn, setElegidoEn] = useState<{ termino: string; id: string } | null>(null)
  const cambio = useRef(false)
  useEffect(() => {
    if (termino === null && cambio.current) {
      cambio.current = false
      router.refresh()
    }
  }, [termino, router])

  const elegido = termino !== null && elegidoEn?.termino === termino ? elegidoEn.id : null
  const embudo = elegido
    ? embudoDeLaFicha(embudos, elegido)
    : embudoDeLaBusqueda(embudos, normal.embudo?.id, encontrada?.oportunidades ?? [])
  const oportunidades: BloqueDeOportunidades['oportunidades'] = {
    ...encontradas,
    moverA: (o, etapa, motivo) => {
      cambio.current = true
      return encontradas.moverA(o, etapa, motivo)
    },
    quitar: (o) => {
      cambio.current = true
      return encontradas.quitar(o)
    },
    alGuardar: (guardada: Oportunidad) => {
      cambio.current = true
      encontradas.alGuardar(guardada)
      normal.oportunidades.alGuardar(guardada)
    },
  }
  const bloque: BloqueDeOportunidades = {
    oportunidades,
    embudo,
    elegir: (id: string) => {
      if (termino !== null) {
        setElegidoEn({ termino, id })
      }
    },
    tablero: embudo
      ? tableroDelLead({
          lista: encontradas.lista,
          hayMas: encontradas.hayMas,
          embudo,
          leadId,
        })
      : null,
  }
  return {
    bloque,
    vista: vistaDe(lectura.estado, encontrada),
    leyendo: termino !== null && lectura.estado === 'leyendo',
    reintentar: lectura.reintentar,
  }
}
