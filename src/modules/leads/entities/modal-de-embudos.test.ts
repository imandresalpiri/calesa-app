import { describe, expect, it } from 'vitest'
import {
  MOTIVO_LEAD_FUERA_DE_LA_PAGINA,
  embudoInicialDelModal,
  motivoParaNoAbrirLosEmbudos,
  salidasALaFicha,
} from './modal-de-embudos'
import type { AbiertaEnEmbudo } from './oportunidad-unica'

const abierta = (embudoId: string): AbiertaEnEmbudo => ({
  embudoId,
  embudoNombre: embudoId,
  esDefault: false,
  oportunidadId: `o-${embudoId}`,
})

describe('embudoInicialDelModal', () => {
  it('abre en el primer embudo con una abierta que no es el de la pista', () => {
    expect(embudoInicialDelModal([abierta('m1'), abierta('m2'), abierta('m3')], 'm1')).toBe('m2')
  })

  it('si no hay otro, en el de la pista; sin nada, ninguno', () => {
    expect(embudoInicialDelModal([abierta('m1')], 'm1')).toBe('m1')
    expect(embudoInicialDelModal([], null)).toBeNull()
  })
})

describe('salidasALaFicha', () => {
  it('llevan a la sección de la ficha con su panel', () => {
    expect(salidasALaFicha.nueva('L1')).toBe(
      '/leads/L1?seccion=oportunidades&panel=nueva-oportunidad',
    )
    expect(salidasALaFicha.editar('L1', 'O1')).toBe(
      '/leads/L1?seccion=oportunidades&panel=editar-oportunidad&oportunidad=O1',
    )
    expect(salidasALaFicha.perdida('L1', 'O1', 'E1')).toBe(
      '/leads/L1?seccion=oportunidades&panel=mover-oportunidad&oportunidad=O1&destino=E1',
    )
  })
})

describe('motivoParaNoAbrirLosEmbudos', () => {
  it('abre sólo con un lead de la página', () => {
    expect(motivoParaNoAbrirLosEmbudos('L1', ['L1', 'L2'])).toBeNull()
    expect(motivoParaNoAbrirLosEmbudos('L9', ['L1'])).toBe(MOTIVO_LEAD_FUERA_DE_LA_PAGINA)
    expect(motivoParaNoAbrirLosEmbudos(null, ['L1'])).toBe(MOTIVO_LEAD_FUERA_DE_LA_PAGINA)
  })
})
