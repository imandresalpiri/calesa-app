import { Suspense, type ReactNode } from 'react'
import {
  CLAVE_DE_VEHICULO,
  MOTIVO_DE_LA_FINAL,
  seEdita,
  tituloBaseDeLaHermana,
  topeDelTituloEnPar,
  type CambioPermitido,
  type ParDeHoja,
} from '@/modules/cotizaciones'
import { AlLugarDelVehiculo, ProveedorDelTitulo } from '@/modules/cotizaciones/pantallas/cotizacion'
import { elegidoDesde, type Vehiculo } from '@/modules/vehiculos'
import type { ModoDeLaBarra } from '@/modules/vehiculos/pantallas/cotizar'
import { puede, type Permisos } from '@/shared/lib/permisos'
import { AvisosDelVehiculoDeLaHoja } from '../avisos-del-vehiculo'
import { BarraDeLaGuardadaDiferida } from './diferidos'
import type { LoDelVehiculo } from './vehiculo-de-la-guardada'

type Guardada = {
  cotizacion: {
    id: string
    numero: number
    clase: 'preventa' | 'final'
    origenId: string
    vehiculoId: string | null
    titulo: string | null
    tituloManual: boolean
    actualizadoEn: string
  }
  puedeGuardar: boolean
}

// Lo que la regla de `cotizaciones` permite, en el modo de la barra de `vehiculos`.
const MODO: Readonly<Record<CambioPermitido, ModoDeLaBarra>> = {
  elige: 'cambiar',
  final: 'ver_elegido',
  no: 'solo_mostrar',
}

// El título de una guardada (T307) sobre la cabecera y la hoja: lo guardado, sin `key` (remontaría la hoja y su guardado): con la versión nueva (tras guardar o
// «Recargar») el proveedor vuelve a lo guardado y su borrador va por versión. El automático es el título del vehículo **de la hoja** (el elegido para cambiarlo, T315, o el
// guardado) si quien mira lo ve; si no, el guardado (la base no deja guardar a quien no ve el vehículo). Un manual se respeta.
export function ConElTituloDeLaGuardada({
  hoja,
  personaId,
  vehiculo,
  par,
  children,
}: {
  hoja: Guardada & { opcionDelPar?: string | null | undefined }
  personaId: string
  vehiculo: Vehiculo | null
  // Con la variante en par, el título se edita sin la opción de esta (la base la pone al guardar) y con el tope menor.
  par?: ParDeHoja | undefined
  children: ReactNode
}) {
  const etiqueta = par?.opciones.find((o) => o.clave === hoja.opcionDelPar)?.etiqueta
  const cotizacion =
    etiqueta === undefined
      ? hoja.cotizacion
      : { ...hoja.cotizacion, titulo: tituloBaseDeLaHermana(hoja.cotizacion.titulo, etiqueta) }
  return (
    <ProveedorDelTitulo
      deLaPestana={{
        personaId,
        cotizacionId: cotizacion.id,
        actualizadoEn: cotizacion.actualizadoEn,
      }}
      vehiculo={vehiculo?.titulo ?? (cotizacion.tituloManual ? null : cotizacion.titulo)}
      titulo={cotizacion.titulo}
      tituloManual={cotizacion.tituloManual}
      puede={seEdita(hoja)}
      {...(par ? { tope: topeDelTituloEnPar(par) } : {})}
    >
      {children}
    </ProveedorDelTitulo>
  )
}

// La tarjeta del vehículo de una guardada (en lugar de «Vehículo: X»): el título grande y el vehículo de la hoja debajo; si la hoja se edita (`seEdita()`), abre el panel con el campo del
// título y, en una preventa, el de cotizar para elegir otro (T315). Baja a su lugar en la hoja (`AlLugarDelVehiculo`, docs/GLOSARIO.md › «Lugar del vehículo»), que la
// reserva desde el HTML. Sus avisos son los del vehículo recién elegido (no del guardado: la guardada no paga esas lecturas al abrirse) o, si el que pide la URL no se
// puede usar, «No se puede usar».
export function barraDeLaCabecera(
  hoja: Guardada,
  vehiculo: Vehiculo | null,
  delVehiculo: LoDelVehiculo,
  permisos: Permisos,
) {
  const { cotizacion } = hoja
  const { cambio, nuevo, origen, alta, rechazado } = delVehiculo
  return (
    <AlLugarDelVehiculo>
      <BarraDeLaGuardadaDiferida
        origenId={cotizacion.origenId}
        esSubasta={origen?.tipo === 'subasta'}
        claveDeLaUrl={CLAVE_DE_VEHICULO}
        numero={cotizacion.numero}
        elegido={vehiculo === null ? null : elegidoDesde(vehiculo)}
        conVehiculo={cotizacion.vehiculoId !== null || nuevo !== null}
        puedeVer={puede(permisos, 'vehiculos.ver', cotizacion.origenId)}
        puedeGuardar={seEdita(hoja)}
        modo={MODO[cambio]}
        motivoSinCambiar={cambio === 'final' ? MOTIVO_DE_LA_FINAL : null}
        alta={alta}
        avisos={
          <Suspense fallback={null}>
            <AvisosDelVehiculoDeLaHoja
              elegido={nuevo}
              origen={origen}
              permisos={permisos}
              rechazado={rechazado}
            />
          </Suspense>
        }
      />
    </AlLugarDelVehiculo>
  )
}
