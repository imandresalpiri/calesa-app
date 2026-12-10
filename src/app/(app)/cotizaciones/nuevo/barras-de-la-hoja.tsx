import { Suspense, type ReactNode } from 'react'
import {
  AlLugarDelVehiculo,
  PasosDeLaHoja,
  RanuraDeLaCabecera,
} from '@/modules/cotizaciones/pantallas/cotizar'
import { EstadoDeLaNueva } from '@/modules/cotizaciones/pantallas/final-cotizar'
import type { EstadoDelLive } from '@/modules/equipo'
import { type ClienteElegido } from '@/modules/leads'
import { BarraDelCliente } from '@/modules/leads/pantallas/cotizar'
import type { OrigenResumen } from '@/modules/origenes'
import { elegidoDesde } from '@/modules/vehiculos'
import { puede, type Permisos } from '@/shared/lib/permisos'
import { AvisosDelVehiculoDeLaHoja } from '../avisos-del-vehiculo'
import { barraDelCliente } from '../cliente-de-la-hoja'
import type { VehiculoDeLaUrl } from '../vehiculo-de-la-hoja'
import { BarraConHistorial } from './barra-con-historial'
import type { leerLoDeLaHoja, paraElegirDe } from './lecturas-de-la-hoja'

// Lo de arriba de la hoja de cotizar, en dos filas que no se vuelven a montar al elegir (`docs/UX.md` › «Cotizar»): (1) las barras, `data-cabecera-de-la-hoja`: las
// pestañas de origen y, por la ranura de la cabecera (los modos de tipo de cambio, «Ver total en moneda local» y el ⚙ de la hoja, que llegan por un portal), lo que es de la
// hoja entera; (2) los pasos, tarjetas del mismo ancho y alto: «Hoja · Preventa», «Cliente», «Vista previa» y, a quien puede, «Privada». La tarjeta del vehículo, con sus
// avisos en su hueco, baja a su lugar en la hoja por un portal estable (`AlLugarDelVehiculo`, docs/GLOSARIO.md › «Lugar del vehículo»). Todo fuera del componente con `key`,
// así elegir otro vehículo o cliente no las vuelve a montar.
// Cada tarjeta dice «Obligatorio» si el rol de quien mira no puede guardar sin ese vínculo en este origen. `reservaDeLaCabecera`: la cabecera quieta que la ranura muestra
// antes de hidratar.
export function BarrasDeLaHoja({
  sesion,
  origen,
  pestanas,
  elegido,
  cliente,
  reglas,
  reservaDeLaCabecera,
}: {
  sesion: { permisos: Permisos; live: EstadoDelLive }
  origen: OrigenResumen
  pestanas: ReactNode
  elegido: VehiculoDeLaUrl
  cliente: ClienteElegido | null
  reglas: Pick<Awaited<ReturnType<typeof leerLoDeLaHoja>>, 'conteo' | 'alta'> & {
    obligatorios: { lead: boolean; vehiculo: boolean }
    paraElegir: ReturnType<typeof paraElegirDe>
    abierta: string
  }
  reservaDeLaCabecera: ReactNode
}) {
  const { obligatorios, conteo, alta, paraElegir, abierta } = reglas
  // El título es lo que falta para guardar cuando no hay vehículo y ni el cliente ni el vehículo obligatorios lo impiden antes (el orden de `loQueFalta()`): entonces la tarjeta
  // del vehículo invita también a escribirlo.
  const pideElTitulo = !obligatorios.vehiculo && !(obligatorios.lead && cliente === null)
  return (
    <>
      <div className="@container/cabecera min-w-0">
        <div
          data-cabecera-de-la-hoja=""
          className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2"
        >
          {pestanas}
          <RanuraDeLaCabecera reserva={reservaDeLaCabecera} />
        </div>
      </div>
      <PasosDeLaHoja
        clase="preventa"
        estado={
          <EstadoDeLaNueva
            permisos={sesion.permisos}
            origenId={origen.id}
            vehiculo={elegido !== null}
            cliente={cliente !== null}
          />
        }
        cliente={
          <BarraDelCliente
            {...barraDelCliente(sesion)}
            elegido={cliente}
            obligatorio={obligatorios.lead}
          />
        }
      />
      <AlLugarDelVehiculo>
        <BarraConHistorial
          origen={origen}
          elegido={elegido ? elegidoDesde(elegido.vehiculo) : null}
          conteo={conteo}
          alta={alta}
          puedeVer={puede(sesion.permisos, 'vehiculos.ver', origen.id)}
          paraElegir={paraElegir}
          abierta={abierta}
          obligatorio={obligatorios.vehiculo}
          pideElTitulo={pideElTitulo}
          avisos={
            <Suspense fallback={null}>
              <AvisosDelVehiculoDeLaHoja
                elegido={elegido}
                origen={origen}
                permisos={sesion.permisos}
              />
            </Suspense>
          }
        />
      </AlLugarDelVehiculo>
    </>
  )
}
