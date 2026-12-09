import { describe, expect, it } from 'vitest'
import { pasosDeLaHoja } from './pasos-de-la-hoja'

describe('pasosDeLaHoja', () => {
  it('«Hoja · Preventa», «Cliente» y «Vista previa», que abre su panel; no hay «Oficina»', () => {
    expect(pasosDeLaHoja({ clase: 'preventa', vistaPrevia: 'vista-previa' })).toEqual([
      { clave: 'hoja', etiqueta: 'Hoja · Preventa', panel: null },
      { clave: 'cliente', etiqueta: 'Cliente', panel: null },
      { clave: 'vista_previa', etiqueta: 'Vista previa', panel: 'vista-previa' },
    ])
  })

  it('con el estado de la cotización, «Hoja» abre su panel', () => {
    const [hoja] = pasosDeLaHoja({
      clase: 'preventa',
      vistaPrevia: null,
      estado: 'estado-de-la-cotizacion',
    })
    expect(hoja?.panel).toBe('estado-de-la-cotizacion')
  })

  it('una final lo dice en la hoja', () => {
    expect(pasosDeLaHoja({ clase: 'final', vistaPrevia: null }).map((p) => p.etiqueta)).toEqual([
      'Hoja · Final',
      'Cliente',
    ])
  })
})
