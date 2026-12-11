'use client'

import { Aviso } from '@/shared/ui/aviso'
import { AvisoDeConflicto } from '@/shared/ui/aviso-de-conflicto'
import { Button } from '@/shared/ui/button'
import { avisarConDeshacer } from '@/shared/ui/toasts'
import type { DeclaracionLeida, VehiculoDeDeclaracion } from '../../../entities/aduana/declaracion'
import { useCambiarVehiculos } from '../hooks/use-cambiar-vehiculos'
import { FilaDeLaDeclaracion } from './fila-de-la-declaracion'

type Props = {
  declaracion: DeclaracionLeida
  // Por qué no se agrega ni se quita (nulo = se puede).
  motivo: string | null
  recienAgregados: ReadonlySet<string>
  alAgregar: () => void
}

const LINEA = 'text-(length:--text-sm) text-(--color-ink-soft)'

function Lista({
  declaracion,
  recienAgregados,
  alQuitar,
  apagado,
}: Pick<Props, 'declaracion' | 'recienAgregados'> & {
  alQuitar: ((vehiculo: VehiculoDeDeclaracion) => void) | null
  apagado: boolean
}) {
  const primeroNuevo = declaracion.vehiculos.find((v) => recienAgregados.has(v.vehiculoId))
  if (declaracion.vehiculos.length === 0) {
    return (
      <p className={LINEA}>
        {declaracion.hayOcultos ? 'No ves ninguno de sus vehículos.' : 'Sin vehículos.'}
      </p>
    )
  }
  return (
    <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">
      {declaracion.vehiculos.map((vehiculo) => (
        <FilaDeLaDeclaracion
          key={vehiculo.vehiculoId}
          vehiculo={vehiculo}
          nuevo={recienAgregados.has(vehiculo.vehiculoId)}
          traer={primeroNuevo?.vehiculoId === vehiculo.vehiculoId}
          alQuitar={
            alQuitar
              ? () => {
                  alQuitar(vehiculo)
                }
              : null
          }
          apagado={apagado}
        />
      ))}
    </ul>
  )
}

// Por qué no se agrega ni se quita, y lo que pasó con el último cambio.
function Avisos({
  motivo,
  cambios: c,
}: {
  motivo: string | null
  cambios: ReturnType<typeof useCambiarVehiculos>
}) {
  return (
    <>
      {motivo !== null ? <p className={LINEA}>{motivo}</p> : null}
      {motivo === null && !c.enLinea ? (
        <p className={LINEA}>Sin conexión: no se puede agregar ni quitar.</p>
      ) : null}
      {c.conflicto ? (
        <AvisoDeConflicto
          mensaje={c.conflicto}
          alRecargar={c.recargar}
          detalle="No se guardó nada. Recargar trae su estado."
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

// «Vehículos (N)»: los de la declaración, con «Agregar vehículos» en su cabecera y «Quitar» en cada uno (con el permiso y sin canal; si no, se dice por qué). «Quitar»
// guarda en el momento y se puede deshacer.
export function VehiculosDeLaDeclaracion({
  declaracion,
  motivo,
  recienAgregados,
  alAgregar,
}: Props) {
  const c = useCambiarVehiculos(declaracion)
  const apagado = !c.enLinea || c.enCurso || c.conflicto !== null
  const cuantos = `${String(declaracion.vehiculos.length)}${declaracion.hayMas ? '+' : ''}`

  function quitar(vehiculo: VehiculoDeDeclaracion) {
    void c.guardar({ agregar: [], quitar: [vehiculo.vehiculoId] }, (version) => {
      avisarConDeshacer(`Se quitó ${vehiculo.titulo}`, () => {
        void c.deshacer({ agregar: [vehiculo.vehiculoId], quitar: [] }, version)
      })
    })
  }

  return (
    <section aria-labelledby="vehiculos-de-la-declaracion" className="grid min-w-0 gap-2">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
        <h3
          id="vehiculos-de-la-declaracion"
          className="text-(length:--text-base) font-medium text-(--color-ink)"
        >
          Vehículos ({cuantos})
        </h3>
        {motivo === null ? (
          <Button className="h-11 md:h-9" disabled={!c.enLinea} onClick={alAgregar}>
            Agregar vehículos
          </Button>
        ) : null}
      </div>
      <Avisos motivo={motivo} cambios={c} />
      <Lista
        declaracion={declaracion}
        recienAgregados={recienAgregados}
        alQuitar={motivo === null ? quitar : null}
        apagado={apagado}
      />
      {declaracion.hayMas ? (
        <p className={LINEA}>Hay más vehículos de los que se muestran.</p>
      ) : null}
      {declaracion.hayOcultos && declaracion.vehiculos.length > 0 ? (
        <p className={LINEA}>y otros que no puedes ver</p>
      ) : null}
    </section>
  )
}
