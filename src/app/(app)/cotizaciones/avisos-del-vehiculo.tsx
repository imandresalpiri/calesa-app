import { connection } from 'next/server'
import { integracionActiva } from '@/modules/empresa'
import { CLAVE_DE_GANADA, VALOR_DE_GANADA } from '@/modules/logistica'
import { avisoDeSubastaCerrada, type AvisoDelVehiculo, type Vehiculo } from '@/modules/vehiculos'
import { AvisosDelVehiculo } from '@/modules/vehiculos/pantallas/cotizar'
import type { Permisos } from '@/shared/lib/permisos'
import { unidadDeLogistica } from '@/shared/lib/rutas'

type Elegido = { vehiculo: Vehiculo; editable: boolean }

type Props = {
  // El vehículo de la hoja, con si quien mira lo puede editar (`editablesDe`); null si la hoja no tiene vehículo.
  elegido: Elegido | null
  // El origen de la hoja; null si no se leyó (una guardada que no cambia de vehículo): entonces no se pregunta por la subasta.
  origen: { id: string; nombre: string; tipo: string } | null
  permisos: Permisos
  // En una guardada, el vehículo que pide la URL no se puede usar: «No se puede usar».
  rechazado?: boolean
}

// La subasta cerrada del elegido (`docs/UX.md` › «Cotizar»), leída sólo si es candidato: de subasta y fuera de su fase. Pregunta por apibara.
async function subastaCerrada(
  elegido: Elegido | null,
  origen: Props['origen'],
  permisos: Permisos,
) {
  if (elegido === null || origen?.tipo !== 'subasta' || elegido.vehiculo.situacion === 'fase') {
    return null
  }
  await connection()
  return avisoDeSubastaCerrada({
    vehiculo: elegido.vehiculo,
    origen,
    permisos,
    editable: elegido.editable,
    apibaraActiva: await integracionActiva('apibara'),
    ahora: new Date(),
  })
}

// Los avisos del vehículo de la hoja (docs/GLOSARIO.md › «Avisos del vehículo»): van en el hueco de la tarjeta, dentro de su propio `<Suspense fallback={null}>`, así
// no frenan la hoja y lo que llega tarde no mueve nada. Con vehículo se dibujan aunque no haya ninguno: el modal abierto sigue (dice que ya no quedan) y una URL que lo
// pide sin avisos se limpia. «La ganamos» lleva al mover de logística en su modo: `vehiculos` no conoce `logistica`, el enlace lo arma esta página.
export async function AvisosDelVehiculoDeLaHoja({
  elegido,
  origen,
  permisos,
  rechazado = false,
}: Props) {
  const subasta = await subastaCerrada(elegido, origen, permisos)
  const avisos: AvisoDelVehiculo[] = [
    ...(rechazado ? [{ tipo: 'no_se_puede_usar' as const }] : []),
    ...(subasta === null ? [] : [{ tipo: 'subasta_cerrada' as const, datos: subasta }]),
  ]
  const id = elegido?.vehiculo.id ?? null
  if (id === null && avisos.length === 0) return null
  return (
    <AvisosDelVehiculo
      key={id ?? 'sin-vehiculo'}
      avisos={avisos}
      hrefLaGanamos={
        id === null ? null : `${unidadDeLogistica(id)}?${CLAVE_DE_GANADA}=${VALOR_DE_GANADA}`
      }
    />
  )
}
