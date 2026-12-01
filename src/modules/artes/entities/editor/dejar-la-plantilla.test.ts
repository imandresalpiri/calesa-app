import { describe, expect, it } from 'vitest'
import { textosDeEliminar, textosDeReemplazar } from './dejar-la-plantilla'

const base = { nombre: 'Promo', visibilidad: 'privada', porDefecto: null } as const

describe('lo que dicen los diálogos al dejar la plantilla', () => {
  it('eliminar la nombra y dice lo que no se pierde', () => {
    expect(textosDeEliminar(base)).toEqual({
      titulo: 'Eliminar «Promo»',
      descripcion: 'No se puede deshacer. Las imágenes que usa quedan en la biblioteca.',
    })
  })

  it('reemplazar nombra la que se elimina al crear la nueva', () => {
    const { titulo, descripcion } = textosDeReemplazar(base)
    expect(titulo).toBe('Reemplazar «Promo» por una nueva')
    expect(descripcion).toContain('Se elimina «Promo» cuando crees la nueva.')
  })

  it('avisa si es la por defecto de quien mira, para su tipo y su origen', () => {
    const { descripcion } = textosDeEliminar({
      ...base,
      porDefecto: { origenNombre: 'Subastas', tipo: 'pdf' },
    })
    expect(descripcion).toContain(
      'Es tu plantilla por defecto para PDF (Subastas): dejará de serlo.',
    )
    expect(
      textosDeEliminar({ ...base, porDefecto: { origenNombre: 'Subastas', tipo: 'imagen' } })
        .descripcion,
    ).toContain('para imagen (Subastas)')
  })

  it('avisa si es de la empresa: otros dejan de verla y de usarla por defecto', () => {
    expect(textosDeEliminar({ ...base, visibilidad: 'empresa' }).descripcion).toContain(
      'Es de la empresa',
    )
    expect(textosDeEliminar(base).descripcion).not.toContain('empresa')
  })
})
