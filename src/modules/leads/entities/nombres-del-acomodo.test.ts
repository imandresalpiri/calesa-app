import { describe, expect, it } from 'vitest'
import { acomodoDeFabrica } from './acomodo-de-fabrica'
import { DE_FABRICA } from './acomodo.soporte'
import { cambiarTexto } from '@/shared/lib/acomodo/edicion'
import { nombreDelControl, nombresDelAcomodo } from './nombres-del-acomodo'

describe('cómo se nombra cada pieza del acomodo', () => {
  it('un control fijo por su nombre de siempre, un campo por su etiqueta y uno que ya no está por su clave', () => {
    expect(nombreDelControl('telefono_principal', DE_FABRICA)).toBe('Teléfono principal')
    expect(nombreDelControl('origen', DE_FABRICA)).toBe('Origen del lead')
    expect(nombreDelControl('edad', DE_FABRICA)).toBe('Edad')
    expect(nombreDelControl('borrado', DE_FABRICA)).toBe('borrado')
  })

  it('en un anuncio, con comillas; la tarjeta por su título escrito o el automático', () => {
    const fabrica = acomodoDeFabrica(DE_FABRICA)
    const nombres = nombresDelAcomodo(fabrica, DE_FABRICA)
    expect(nombres.campo('nombre')).toBe('«Nombre»')
    expect(nombres.tarjeta('contacto')).toBe('«Contacto»')
    expect(nombres.tarjeta('no-esta')).toBe('«no-esta»')
    const conTitulo = cambiarTexto(fabrica, 'contacto', { titulo: 'Quién es' })
    expect(nombresDelAcomodo(conTitulo, DE_FABRICA).tarjeta('contacto')).toBe('«Quién es»')
  })
})
