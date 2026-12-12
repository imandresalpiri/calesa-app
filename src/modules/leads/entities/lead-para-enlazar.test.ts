import { describe, expect, it } from 'vitest'
import { COLUMNAS_DEL_LEAD_PARA_ENLAZAR, leadParaEnlazarDesde } from './lead-para-enlazar'

const ID = '00000000-0000-4000-8000-000000000001'

describe('leadParaEnlazarDesde', () => {
  it('arma el lead con sus números y si está en la cartera', () => {
    expect(
      leadParaEnlazarDesde({
        id: ID,
        nombre: 'Ana Pérez',
        numero: 120,
        numero_propio: 4,
        numero_propio_creador: 'Berta',
        en_cartera: false,
        telefono_principal: '591••••••12',
        telefono_cc: '+591',
      }),
    ).toEqual({
      id: ID,
      nombre: 'Ana Pérez',
      numeros: { numero: 120, numeroPropio: 4, creadorDelPropio: 'Berta' },
      enCartera: false,
      telefono: '591••••••12',
      telefonoCc: '+591',
    })
  })

  it('sin teléfono en la fila, nulo', () => {
    const lead = leadParaEnlazarDesde({ id: ID, nombre: 'Ana', en_cartera: true })
    expect(lead?.telefono).toBeNull()
    expect(lead?.telefonoCc).toBeNull()
  })

  it('un número que no se ve llega nulo y no se inventa', () => {
    expect(
      leadParaEnlazarDesde({ id: ID, nombre: 'Ana', numero: null, en_cartera: true })?.numeros,
    ).toEqual({ numero: null, numeroPropio: null, creadorDelPropio: null })
  })

  it('una forma rota es nula', () => {
    expect(leadParaEnlazarDesde({ id: 'x', nombre: 'Ana', en_cartera: true })).toBeNull()
    expect(leadParaEnlazarDesde({ id: ID, nombre: 'Ana' })).toBeNull()
    expect(leadParaEnlazarDesde(null)).toBeNull()
  })

  it('el teléfono sólo sale de su columna de la vista (la enmascarada) y el código de país', () => {
    expect(COLUMNAS_DEL_LEAD_PARA_ENLAZAR).toMatch(/telefono_principal, telefono_cc/)
    expect(COLUMNAS_DEL_LEAD_PARA_ENLAZAR).not.toMatch(/telefono_visible|telefonos/)
  })
})
