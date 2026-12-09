import { describe, expect, it } from 'vitest'
import { COLUMNAS_DEL_LEAD_PARA_ELEGIR, conAsesores, leadsParaElegirDesde } from './para-elegir'

const ID = '11111111-1111-4111-8111-111111111111'
const OTRO = '22222222-2222-4222-8222-222222222222'

describe('leads para elegir', () => {
  it('nunca pide el teléfono', () => {
    expect(COLUMNAS_DEL_LEAD_PARA_ELEGIR).not.toContain('telefono')
  })

  it('lee nombre y números, y suma el asesor sin cambiar el orden', () => {
    const leads = leadsParaElegirDesde([
      { id: ID, nombre: 'Ana', numero: 12 },
      { id: OTRO, nombre: 'Beto', numero_propio: 3 },
    ])
    expect(leads?.map((l) => l.numeros.numero)).toEqual([12, null])
    expect(
      conAsesores(
        leads ?? [],
        new Map([
          [
            OTRO,
            { oportunidadesAbiertas: 0, duenoNombre: 'Eva', pista: null, embudosConAbierta: 0 },
          ],
        ]),
      ),
    ).toMatchObject([
      { id: ID, asesor: null },
      { id: OTRO, asesor: 'Eva' },
    ])
  })

  it('una forma rota no se lee a medias', () => {
    expect(leadsParaElegirDesde([{ id: ID }])).toBeNull()
  })
})
