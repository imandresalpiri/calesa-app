import { describe, expect, it } from 'vitest'
import { accionesDelRechazo, rechazoDeProyecto } from './errores'

const ORIGEN = '00000000-0000-4000-8000-0000000000a1'
const OTRO = '00000000-0000-4000-8000-0000000000a2'
const NADA = { usaRepuestos: [], flujo: [] }

describe('rechazoDeProyecto', () => {
  it('un vehículo que ya tiene proyecto va junto al campo del vehículo', () => {
    const r = rechazoDeProyecto({
      code: '23505',
      message: 'Ese vehículo ya tiene un proyecto.',
      hint: 'vehiculo_id',
    })
    expect(r).toMatchObject({
      ok: false,
      error: { codigo: 'duplicado', mensaje: 'Ese vehículo ya tiene un proyecto.' },
      porCampo: { vehiculoId: 'Ese vehículo ya tiene un proyecto.' },
    })
  })

  it('sin etiqueta la base dice qué escribir y va junto al campo', () => {
    const r = rechazoDeProyecto({
      code: '22023',
      message: 'Escribe qué vehículo es.',
      hint: 'vehiculo_etiqueta',
    })
    expect(r).toMatchObject({ porCampo: { vehiculoEtiqueta: 'Escribe qué vehículo es.' } })
  })

  it('un lead que no se ve (o en la papelera o el limbo) va junto al campo del cliente con el texto de la base', () => {
    const r = rechazoDeProyecto({
      code: '42501',
      message: 'No encontramos este lead o no tienes acceso.',
      hint: 'lead_id',
    })
    expect(r).toMatchObject({
      ok: false,
      porCampo: { leadId: 'No encontramos este lead o no tienes acceso.' },
    })
  })

  it('el identificador repetido no apunta a ningún campo', () => {
    const r = rechazoDeProyecto({
      code: '23505',
      message: 'Ese identificador ya está en uso.',
      hint: 'id',
    })
    expect(r.ok).toBe(false)
    expect('porCampo' in r).toBe(false)
  })

  it('un origen que no usa repuestos, o sin fases, va junto al vehículo con su causa', () => {
    const mensaje = '«Corea» no usa repuestos: no se puede crear un proyecto para sus vehículos.'
    const r = rechazoDeProyecto({
      code: '23514',
      message: mensaje,
      hint: 'vehiculo_id',
      details: `origen_sin_repuestos:${ORIGEN}`,
    })
    expect(r).toEqual({
      ok: false,
      error: { codigo: 'regla', mensaje, causa: `origen_sin_repuestos:${ORIGEN}` },
      porCampo: { vehiculoId: mensaje },
    })
  })

  it('un error técnico no se muestra tal cual', () => {
    const r = rechazoDeProyecto({ code: 'XX000', message: 'relation does not exist', hint: 'vin' })
    expect(r).toMatchObject({ ok: false, error: { codigo: 'inesperado' } })
    expect('porCampo' in r).toBe(false)
  })
})

describe('accionesDelRechazo', () => {
  const ruta = `/configuracion/origenes/${ORIGEN}/fases?flujo=repuestos`

  it('origen apagado: «Configurar repuestos» a quien cambia «Usa repuestos» ahí; a los demás, a quién pedírselo', () => {
    const causa = `origen_sin_repuestos:${ORIGEN}`
    expect(accionesDelRechazo(causa, { usaRepuestos: 'todos', flujo: [] })).toEqual({
      acciones: [{ tipo: 'ir', etiqueta: 'Configurar repuestos', ruta }],
      pedido: null,
    })
    expect(accionesDelRechazo(causa, { usaRepuestos: [OTRO], flujo: 'todos' })).toEqual({
      acciones: [],
      pedido: 'Para encender repuestos en ese origen, pídeselo a quien administra los roles.',
    })
  })

  it('origen sin fases: «Configurarlo» a quien configura el flujo de ese origen', () => {
    const causa = `origen_sin_fases:${ORIGEN}`
    expect(accionesDelRechazo(causa, { usaRepuestos: [], flujo: [ORIGEN] }).acciones).toEqual([
      { tipo: 'ir', etiqueta: 'Configurarlo', ruta },
    ])
    expect(accionesDelRechazo(causa, { usaRepuestos: 'todos', flujo: [OTRO] }).pedido).toBe(
      'Para configurar ese flujo, pídeselo a quien administra los roles.',
    )
  })

  it('otra causa, o ninguna, no tiene salida', () => {
    for (const causa of [undefined, 'otra', 'origen_sin_fases:no-es-guid']) {
      expect(accionesDelRechazo(causa, NADA)).toEqual({ acciones: [], pedido: null })
    }
  })
})
