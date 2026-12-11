'use client'

import { useRef, type ReactNode } from 'react'
import { Aviso } from '@/shared/ui/aviso'
import { AvisoDeConflicto } from '@/shared/ui/aviso-de-conflicto'
import { avisarConDeshacer } from '@/shared/ui/toasts'
import type { DeclaracionLeida } from '../../../entities/aduana/declaracion'
import {
  motivoDeFila,
  motivoParaNoAgregar,
  textoDeAgregados,
  type VehiculoParaDeclarar,
} from '../../../entities/aduana/para-elegir'
import { MINIMO_DE_BUSQUEDA_DE_UNIDADES } from '../../../entities/nucleo/unidad-buscada'
import { useCambiarVehiculos } from '../hooks/use-cambiar-vehiculos'
import { useElegirVehiculos } from '../hooks/use-elegir-vehiculos'
import {
  useVehiculosParaDeclarar,
  type VehiculosParaDeclarar,
} from '../hooks/use-vehiculos-para-declarar'
import { BarraParaElegir } from './barra-para-elegir'
import { ListaParaDeclarar } from './lista-para-declarar'
import { PieParaElegir } from './pie-para-elegir'

type Props = {
  declaracion: DeclaracionLeida
  origenId: string
  // Por qué ya no se puede agregar (otra persona asignó el canal mientras se elegía); nulo = se puede.
  motivo: string | null
  // El canal y los tributos de la declaración: se sigue viendo cuál es mientras se elige.
  estado: ReactNode
  alCerrar: () => void
  alAgregar: (ids: readonly string[]) => void
}

function textoBajoLaLista(lista: VehiculosParaDeclarar): string {
  if (lista.faltaTexto) return MINIMO_DE_BUSQUEDA_DE_UNIDADES.aviso
  if (lista.error) return ''
  if (lista.esperando) return 'Buscando…'
  return lista.buscado === null ? 'Los de fases con aduana; al buscar, todos los del origen.' : ''
}

// Lo que pasó al querer agregar.
function Avisos({ cambios: c }: { cambios: ReturnType<typeof useCambiarVehiculos> }) {
  return (
    <>
      {c.conflicto ? (
        <AvisoDeConflicto
          mensaje={c.conflicto}
          alRecargar={c.recargar}
          detalle="No se guardó nada. Recargar trae su estado y conserva lo que elegiste."
        />
      ) : null}
      {c.aviso ? (
        <Aviso tono="peligro">
          <p>{c.aviso}</p>
        </Aviso>
      ) : null}
    </>
  )
}

// El paso «Agregar vehículos»: buscador arriba, la lista a la vista sin escribir y, abajo, «Agregar N vehículos». Se manda en un solo envío y se puede deshacer.
export function PasoAgregarVehiculos(props: Props) {
  const { declaracion, origenId } = props
  const c = useCambiarVehiculos(declaracion)
  const lista = useVehiculosParaDeclarar({
    declaracionId: declaracion.id,
    origenId,
    version: declaracion.actualizadoEn,
  })
  const yaEstan = new Set(declaracion.vehiculos.map((v) => v.vehiculoId))
  const motivoDe = (fila: VehiculoParaDeclarar) => motivoDeFila(fila, declaracion.id, yaEstan)
  const bloqueadas = lista.filas.filter((f) => motivoDe(f) !== null).map((f) => f.id)
  const eleccion = useElegirVehiculos(new Set([...yaEstan, ...bloqueadas]))
  const refDeLaLista = useRef<HTMLUListElement>(null)
  const sinRed = c.enLinea ? null : 'Sin conexión: no se puede agregar.'

  function agregar() {
    const ids = eleccion.elegidos
    void c.guardar({ agregar: ids, quitar: [] }, (version) => {
      avisarConDeshacer(textoDeAgregados(ids.length), () => {
        void c.deshacer({ agregar: [], quitar: ids }, version)
      })
      eleccion.quitarTodos()
      props.alAgregar(ids)
      props.alCerrar()
    })
  }

  return (
    <section aria-labelledby="agregar-vehiculos" className="flex h-full min-h-0 flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3
          id="agregar-vehiculos"
          className="text-(length:--text-base) font-medium text-(--color-ink)"
        >
          Agregar vehículos
        </h3>
        {props.estado}
      </div>
      <BarraParaElegir
        lista={lista}
        refDeLaLista={refDeLaLista}
        elegidos={eleccion.elegidos.length}
        alQuitarTodos={eleccion.quitarTodos}
      />
      <ListaParaDeclarar
        lista={lista}
        refDeLaLista={refDeLaLista}
        marcados={eleccion.marcados}
        motivoDe={motivoDe}
        alAlternar={eleccion.alternar}
      />
      <p className="min-h-5 text-(length:--text-sm) text-(--color-ink-soft)">
        {textoBajoLaLista(lista)}
      </p>
      <Avisos cambios={c} />
      <PieParaElegir
        elegidos={eleccion.elegidos.length}
        motivo={
          props.motivo ??
          sinRed ??
          motivoParaNoAgregar(eleccion.elegidos.length, declaracion.vehiculos.length)
        }
        enCurso={c.enCurso}
        detenido={c.conflicto !== null}
        alCancelar={() => {
          eleccion.quitarTodos()
          props.alCerrar()
        }}
        alAgregar={agregar}
      />
    </section>
  )
}
