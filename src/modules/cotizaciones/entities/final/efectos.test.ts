import { describe, expect, it } from 'vitest'

import {
  AVISO_DE_UNA_FINAL_DE_ANTES,
  avisoDeQuitada,
  frasesDeMarcar,
  frasesDeQuitar,
  mensajeDeMarcada,
  type EfectosConNombres,
  type EfectosDeMarcar,
  type EfectosDeQuitar,
} from './efectos'
import type { FinalQuitada } from './quitar'

const marcar: EfectosConNombres<EfectosDeMarcar> = {
  clase: 'preventa',
  origenId: 'o',
  leadId: 'l',
  vehiculoId: 'v',
  preventas: 3,
  hayMas: false,
  leadACliente: true,
  otraConComprobante: false,
  nombres: { lead: 'Rosa', vehiculo: 'Hilux 2020' },
}

const quitar: EfectosConNombres<EfectosDeQuitar> = {
  clase: 'final',
  origenId: 'o',
  leadId: 'l',
  vehiculoId: 'v',
  preventas: 2,
  hayMas: false,
  leadAProspecto: true,
  comprobante: { serie: 'A', numero: 12 },
  aprobada: 40,
  sinAnotacion: false,
  nombres: { lead: 'Rosa', vehiculo: 'Hilux 2020' },
}

describe('frasesDeMarcar', () => {
  it('dice la final, lo que va a la papelera, el vínculo y el cliente', () => {
    expect(frasesDeMarcar(marcar)).toEqual([
      'Queda como la final y la aprobada de Hilux 2020.',
      'Las 3 preventas de este vehículo van a la papelera (vuelven si quitas la final).',
      'El vehículo queda vinculado a Rosa.',
      'Rosa pasa a ser cliente.',
    ])
  })

  it('una sola, más de las que caben y ninguna', () => {
    expect(frasesDeMarcar({ ...marcar, preventas: 1 })[1]).toBe(
      'La otra preventa de este vehículo va a la papelera (vuelve si quitas la final).',
    )
    expect(frasesDeMarcar({ ...marcar, preventas: 100, hayMas: true })[1]).toBe(
      'Más de 100 preventas de este vehículo van a la papelera (vuelven si quitas la final).',
    )
    expect(frasesDeMarcar({ ...marcar, preventas: 0 })).toHaveLength(3)
  })

  it('sin lead ni vehículo elegidos no los nombra', () => {
    const sin = {
      ...marcar,
      leadId: null,
      vehiculoId: null,
      preventas: 0,
      leadACliente: false,
      nombres: { lead: null, vehiculo: null },
    }
    expect(frasesDeMarcar(sin)).toEqual(['Queda como la final y la aprobada de su vehículo.'])
  })
})

describe('frasesDeQuitar', () => {
  it('dice todo lo que se deshace', () => {
    expect(frasesDeQuitar(quitar)).toEqual([
      'Vuelve a preventa.',
      'Vuelven 2 preventas de la papelera.',
      'Rosa vuelve a prospecto.',
      'Se anula el comprobante A-12.',
      'La aprobada vuelve a #40.',
    ])
  })

  it('lo que no se deshace no se dice; una de antes avisa de la papelera', () => {
    const nada = {
      ...quitar,
      preventas: 0,
      leadAProspecto: false,
      comprobante: null,
      aprobada: null,
      sinAnotacion: true,
    }
    expect(frasesDeQuitar(nada)).toEqual(['Vuelve a preventa.', AVISO_DE_UNA_FINAL_DE_ANTES])
  })
})

const hecho: FinalQuitada = {
  restauradas: 2,
  noRestauradas: 0,
  comprobanteAnulado: null,
  leadClase: 'prospecto',
  sinAnotacion: false,
  actualizadoEn: '2026-12-10T00:00:00+00:00',
}

describe('los avisos de lo hecho', () => {
  it('marcar nombra la cotización', () => {
    expect(mensajeDeMarcada(7)).toContain('Marcaste la n.º 7 como final.')
  })

  it('quitar dice lo que volvió; sin pendientes no ofrece la papelera', () => {
    expect(avisoDeQuitada(7, hecho)).toEqual({
      mensaje: 'Le quitaste la final a la n.º 7. Volvieron 2 preventas de la papelera.',
      verLaPapelera: false,
    })
  })

  it('con pendientes, comprobante o sin anotación', () => {
    const aviso = avisoDeQuitada(7, {
      ...hecho,
      restauradas: 1,
      noRestauradas: 2,
      comprobanteAnulado: { id: 'c', serie: 'A', numero: 3 },
    })
    expect(aviso).toEqual({
      mensaje:
        'Le quitaste la final a la n.º 7. Volvió 1 preventa de la papelera. 2 siguen en la papelera. Se anuló el comprobante A-3.',
      verLaPapelera: true,
    })
    expect(avisoDeQuitada(7, { ...hecho, restauradas: 0, sinAnotacion: true }).verLaPapelera).toBe(
      true,
    )
  })
})
