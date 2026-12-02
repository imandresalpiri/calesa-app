'use client'

import { useMemo } from 'react'
import { EstadoError } from '@/shared/ui/estados'
import { ModalDeFormulario } from '@/shared/ui/modal-de-formulario'
import { Skeleton } from '@/shared/ui/skeleton'
import { useApertura } from '@/shared/ui/use-apertura'
import type { OpcionDelCampoActivo } from '../../../entities/campo-activo-del-alta'
import type { OrigenEnElPerfil } from '../../../entities/campo-activo-del-perfil'
import { useModalDelNuevoVehiculo } from '../hooks/use-modal-del-nuevo-vehiculo'
import { useOrigenesDelPerfil } from '../hooks/use-origenes-del-perfil'
import { idDelSelect, SelectDelOrigen } from './select-del-origen'

type Props = {
  abierto: boolean
  alCerrar: () => void
  // Lo elegido que sigue en el alta, por origen (lo leyó la página).
  elegidos: Readonly<Record<string, OpcionDelCampoActivo>>
  // Cuántos orígenes tendrá: el esqueleto mide eso mientras se leen.
  cuantos: number
}

const SIN_ORIGENES: readonly OrigenEnElPerfil[] = []

// «Nuevo vehículo abre en» (`?panel=nuevo-vehiculo-abre-en`): un select por origen donde la persona da de alta. Cada apertura lee los orígenes
// y empieza de lo guardado.
export function ModalDelNuevoVehiculo(props: Props) {
  const apertura = useApertura(props.abierto)
  return <FormularioDelNuevoVehiculo key={apertura} {...props} />
}

function EsqueletoDeLosSelects({ cuantos }: { cuantos: number }) {
  return (
    <div role="status" aria-busy="true" aria-label="Cargando tus orígenes" className="grid gap-4">
      {Array.from({ length: Math.max(cuantos, 1) }, (_, i) => (
        <div key={i} className="grid gap-1.5">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-11 w-full md:h-9" />
        </div>
      ))}
    </div>
  )
}

function FormularioDelNuevoVehiculo({ abierto, alCerrar, elegidos, cuantos }: Props) {
  const { lectura, reintentar } = useOrigenesDelPerfil()
  const origenes = useMemo(
    () =>
      lectura.estado === 'listo'
        ? lectura.origenes.map((origen) => ({ ...origen, elegido: elegidos[origen.id] ?? null }))
        : SIN_ORIGENES,
    [lectura, elegidos],
  )
  const modal = useModalDelNuevoVehiculo({ origenes, abierto, alCerrar })
  const [primero] = origenes
  return (
    <ModalDeFormulario
      id="nuevo-vehiculo-abre-en"
      abierto={abierto}
      alCerrar={alCerrar}
      titulo="Nuevo vehículo abre en"
      descripcion="Dónde queda el cursor al abrir el alta de un vehículo en cada origen. Lo que pone el origen lo elige quien lo configura."
      focoInicial={() => (primero ? document.getElementById(idDelSelect(primero.id)) : null)}
      formulario={{ ...modal.formulario, sinPoderEnviar: lectura.estado !== 'listo' }}
    >
      {lectura.estado === 'cargando' ? <EsqueletoDeLosSelects cuantos={cuantos} /> : null}
      {lectura.estado === 'error' ? (
        <EstadoError
          compacto
          titulo="No se pudieron leer tus orígenes."
          alReintentar={reintentar}
        />
      ) : null}
      {lectura.estado === 'listo'
        ? origenes.map((origen, i) => (
            <SelectDelOrigen
              key={origen.id}
              primero={i === 0}
              origen={origen}
              apibara={lectura.apibara}
              valor={modal.valorDe(origen.id)}
              alElegir={(valor) => {
                modal.elegir(origen.id, valor)
              }}
              error={modal.formulario.errores[origen.id]}
              deshabilitado={modal.formulario.enCurso}
            />
          ))
        : null}
    </ModalDeFormulario>
  )
}
