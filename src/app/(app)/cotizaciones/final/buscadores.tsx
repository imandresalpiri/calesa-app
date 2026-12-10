'use client'

import { ElegirLead } from '@/modules/buscador/client'
import type { ElegidoParaLaFinal } from '@/modules/cotizaciones/pantallas/final-ayudas'
import { ElegirVehiculoEnLinea } from '@/modules/vehiculos/pantallas/elegir-en-linea'

type AlElegir = { alElegir: (elegido: ElegidoParaLaFinal) => void }

export function BuscadorDeLead({ alElegir }: AlElegir) {
  return (
    <ElegirLead
      etiqueta="Cliente para la final"
      alElegir={(lead) => {
        alElegir({ id: lead.id, nombre: lead.nombre ?? 'Lead sin nombre' })
      }}
    />
  )
}

export function BuscadorDeVehiculo({ origenId, alElegir }: AlElegir & { origenId: string }) {
  return (
    <ElegirVehiculoEnLinea
      origenId={origenId}
      etiqueta="Vehículo para la final"
      alElegir={alElegir}
    />
  )
}
