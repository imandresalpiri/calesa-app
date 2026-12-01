import { describe, expect, it } from 'vitest'
import { creadoDeLaUrl, puedeAnotarElPrimerSeguimiento, tituloDeLeadCreado } from './lead-creado'

describe('«Lead creado»', () => {
  it('el título dice si se creó o se tomó, con el nombre', () => {
    expect(tituloDeLeadCreado({ nombre: 'Ana Quispe', adoptado: false })).toBe(
      'Lead creado · Ana Quispe',
    )
    expect(tituloDeLeadCreado({ nombre: 'Ana Quispe', adoptado: true })).toBe(
      'Lead tomado · Ana Quispe',
    )
  })

  it('anotar el primer seguimiento pide leads.editar y el lead en la cartera', () => {
    expect(puedeAnotarElPrimerSeguimiento(true, { enCartera: true })).toBe(true)
    expect(puedeAnotarElPrimerSeguimiento(false, { enCartera: true })).toBe(false)
    expect(puedeAnotarElPrimerSeguimiento(true, { enCartera: false })).toBe(false)
  })

  it('la URL lo abre sólo con su panel y un id en `para`', () => {
    const id = '4a1f5b0e-6f0a-4f6e-9a55-1b6e2a1f0c11'
    expect(creadoDeLaUrl('lead-creado', id)).toBe(id)
    expect(creadoDeLaUrl('nuevo-lead', id)).toBeNull()
    expect(creadoDeLaUrl('lead-creado', null)).toBeNull()
    expect(creadoDeLaUrl('lead-creado', 'abc')).toBeNull()
    expect(creadoDeLaUrl('lead-creado', `${id}x`)).toBeNull()
  })
})
