import { describe, expect, it, vi } from 'vitest'
import { CLAVES_DE_NUEVO } from '@/shared/lib/claves-de-nuevo'
import { accionesOcultasEnElLive, rotuloDeLaAccionRapida } from './accion-rapida'
import { LIVE_APAGADO_DE_PRUEBA, liveEncendido } from '../live.soporte'

// `equipo/shell.client` reexporta hooks cuyas Server Actions importan `server-only`: en Vitest el import llega entero y cae. Aquí sólo se usa `seOcultaEnElLive`.
vi.mock('server-only', () => ({}))

describe('accionesOcultasEnElLive', () => {
  it('con el Live apagado no se oculta nada', () => {
    expect(accionesOcultasEnElLive(LIVE_APAGADO_DE_PRUEBA)).toEqual([])
  })

  it('con el Live encendido se ocultan las de las áreas que sus ajustes no muestran', () => {
    const ocultas = accionesOcultasEnElLive(liveEncendido())
    // Por defecto: vehículos y cotizaciones a la vista; leads, repuestos y agenda, no.
    expect(ocultas).toEqual(
      expect.arrayContaining([
        'lead',
        'seguimiento',
        'recordatorio',
        'proyecto',
        'evento',
        'tarea',
      ]),
    )
    expect(ocultas).not.toContain('vehiculo')
    expect(ocultas).not.toContain('cotizacion')
    expect(ocultas).not.toContain('vehiculo-al-cotizar')
  })

  it('con los leads completos, «Nuevo lead» se ve', () => {
    expect(accionesOcultasEnElLive(liveEncendido({ clientes: 'completo' }))).not.toContain('lead')
  })
})

describe('rotuloDeLaAccionRapida', () => {
  it('toda clave tiene su rótulo, con verbo', () => {
    for (const clave of CLAVES_DE_NUEVO) {
      expect(rotuloDeLaAccionRapida(clave).length).toBeGreaterThan(0)
    }
    expect(rotuloDeLaAccionRapida('lead')).toBe('Nuevo lead')
    expect(rotuloDeLaAccionRapida('cotizacion')).toBe('Cotizar')
  })
})
