import { describe, expect, it } from 'vitest'
import { conExtraAgregado, conExtraCambiado, sinElExtra } from './extras-del-alta'
import { limpio } from './estado-del-alta'

const ID = '4a1f5b0e-6f0a-4f6e-9a55-1b6e2a1f0c11'
const A = '0b6c5a4e-1f2d-4c3b-9a8e-7d6c5b4a3f21'
const B = '1c7d6b5f-2e3a-4d4c-8b9f-8e7d6c5b4a32'
const C = '2d8e7c6a-3f4b-4e5d-9caf-9f8e7d6c5b43'

const conTres = () => ({
  ...limpio(ID, { nombre: 'Ana' }),
  extras: [
    { id: A, telefono: '70011001' },
    { id: B, telefono: '70011002' },
    { id: C, telefono: '70011003' },
  ],
})

describe('las filas de los teléfonos extra', () => {
  it('agregar suma una fila vacía al final, con el id que se le da', () => {
    const r = conExtraAgregado({ ...conTres(), aviso: 'algo' }, ID)
    expect(r.extras.at(-1)).toEqual({ id: ID, telefono: '' })
    expect(r.extras).toHaveLength(4)
    expect(r.aviso).toBeNull()
  })

  it('escribir en una fila cambia sólo esa y resuelve sólo su motivo', () => {
    const antes = { ...conTres(), errores: { 'telefonos_extra.0': 'x', 'telefonos_extra.1': 'y' } }
    const r = conExtraCambiado(antes, 1, '71122334')
    expect(r.extras.map((e) => e.telefono)).toEqual(['70011001', '71122334', '70011003'])
    expect(r.errores).toEqual({ 'telefonos_extra.0': 'x' })
  })

  it('quitar una fila se lleva su motivo y sube los de abajo con sus teléfonos', () => {
    const antes = {
      ...conTres(),
      errores: {
        nombre: 'n',
        'telefonos_extra.0': 'primero',
        'telefonos_extra.1': 'segundo',
        'telefonos_extra.2': 'tercero',
      },
    }
    const r = sinElExtra(antes, 1)
    expect(r.extras.map((e) => e.id)).toEqual([A, C])
    expect(r.errores).toEqual({
      nombre: 'n',
      'telefonos_extra.0': 'primero',
      'telefonos_extra.1': 'tercero',
    })
  })

  it('una clave parecida que no es de una fila no se toca', () => {
    const antes = { ...conTres(), errores: { 'telefonos_extra.x': 'raro', telefonos_extra: 'z' } }
    expect(sinElExtra(antes, 0).errores).toEqual(antes.errores)
  })
})
