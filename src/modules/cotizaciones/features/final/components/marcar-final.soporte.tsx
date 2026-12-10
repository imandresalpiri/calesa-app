import type { EfectosDeMarcar } from '../../../entities/final/efectos'
import type { AyudasDeLaFinal } from './ayudas-de-la-final'

// El terreno de los tests del diálogo de marcar: los ids y las ayudas que `src/app` daría (los efectos y los dos buscadores).

export const ID = '22222222-2222-4222-8222-222222222222'
export const ORIGEN = '33333333-3333-4333-8333-333333333333'
export const OTRO_ORIGEN = '44444444-4444-4444-8444-444444444444'
export const LEAD = '55555555-5555-4555-8555-555555555555'
export const VEHICULO = '66666666-6666-4666-8666-666666666666'

// La base como la contaría `cotizacion_final_efectos()`: lo propio de la cotización y, si le falta, lo elegido.
export const ayudas = (propios: Partial<EfectosDeMarcar>): AyudasDeLaFinal => ({
  leerEfectos: (pedido) => {
    const base: EfectosDeMarcar = {
      clase: 'preventa',
      origenId: ORIGEN,
      leadId: LEAD,
      vehiculoId: VEHICULO,
      preventas: 0,
      hayMas: false,
      leadACliente: true,
      otraConComprobante: false,
      ...propios,
    }
    return Promise.resolve({
      ok: true,
      data: {
        ...base,
        leadId: base.leadId ?? pedido.leadId ?? null,
        vehiculoId: base.vehiculoId ?? pedido.vehiculoId ?? null,
        nombres: { lead: 'Rosa', vehiculo: 'Hilux' },
      },
    })
  },
  BuscadorDeLead: ({ alElegir }) => (
    <button
      type="button"
      onClick={() => {
        alElegir({ id: LEAD, nombre: 'Rosa' })
      }}
    >
      Elegir a Rosa
    </button>
  ),
  BuscadorDeVehiculo: ({ alElegir }) => (
    <button
      type="button"
      onClick={() => {
        alElegir({ id: VEHICULO, nombre: 'Hilux' })
      }}
    >
      Elegir la Hilux
    </button>
  ),
})
