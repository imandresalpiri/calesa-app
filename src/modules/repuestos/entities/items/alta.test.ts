import { describe, expect, it } from 'vitest'
import {
  CAMPOS_DE_CATALOGO_DEL_ALTA,
  ENTRADA_VACIA,
  campoDeLaColumna,
  entradaDeItemNuevo,
  entradaParaSeguir,
  hayAlgoEscrito,
  nombresDeLaTanda,
  opcionesDelAlta,
  textoDeLaTanda,
  validarEntradaDelAlta,
} from './alta'
import type { CatalogosDeLaHoja } from './hoja'

const ID = '7f9c1d2e-3a4b-4c5d-8e6f-0123456789ab'
const OTRO = '8f9c1d2e-3a4b-4c5d-8e6f-0123456789ab'

describe('el alta de un ítem', () => {
  it('seguir deja la descripción y la cantidad vacías y conserva lo común de la tanda', () => {
    const entrada = {
      descripcion: 'Faro',
      cantidad: '4',
      tipoPiezaId: ID,
      condicionId: OTRO,
      modoTransporteId: OTRO,
      tallerId: ID,
      bodegaId: OTRO,
      pedidoEl: '2026-12-10',
      numeroDeOrden: 'OC-7',
      tracking: '1Z999',
    }
    expect(entradaParaSeguir(entrada)).toEqual({
      ...ENTRADA_VACIA,
      tipoPiezaId: ID,
      condicionId: OTRO,
      modoTransporteId: OTRO,
      tallerId: ID,
      bodegaId: OTRO,
      pedidoEl: '2026-12-10',
      numeroDeOrden: 'OC-7',
    })
  })

  it('la descripción, una cantidad cambiada o un tracking cuentan como escrito; lo que se conserva, no', () => {
    expect(hayAlgoEscrito(ENTRADA_VACIA)).toBe(false)
    expect(hayAlgoEscrito({ ...ENTRADA_VACIA, tipoPiezaId: ID })).toBe(false)
    expect(hayAlgoEscrito({ ...ENTRADA_VACIA, tallerId: ID, numeroDeOrden: 'OC-7' })).toBe(false)
    expect(hayAlgoEscrito({ ...ENTRADA_VACIA, tracking: '1Z' })).toBe(true)
    expect(hayAlgoEscrito({ ...ENTRADA_VACIA, descripcion: ' x ' })).toBe(true)
    expect(hayAlgoEscrito({ ...ENTRADA_VACIA, cantidad: '3' })).toBe(true)
  })
})

describe('lo escrito en el alta de un ítem', () => {
  it('valida con las reglas de las celdas y no manda una elección vacía', () => {
    expect(validarEntradaDelAlta({ ...ENTRADA_VACIA, descripcion: ' Faro ' })).toEqual({
      ok: true,
      datos: { descripcion: 'Faro', cantidad: 1 },
    })
    expect(
      validarEntradaDelAlta({
        ...ENTRADA_VACIA,
        descripcion: 'Faro',
        cantidad: '',
        tallerId: ID,
        pedidoEl: '2026-12-10',
        numeroDeOrden: ' OC-7 ',
        tracking: ' ',
      }),
    ).toEqual({
      ok: true,
      datos: {
        descripcion: 'Faro',
        taller_id: ID,
        pedido_el: '2026-12-10',
        numero_de_orden: 'OC-7',
      },
    })
    expect(validarEntradaDelAlta(ENTRADA_VACIA)).toMatchObject({
      ok: false,
      columna: 'descripcion',
    })
    for (const cantidad of ['0', '1.5', 'dos', '-2', '99999999999']) {
      expect(validarEntradaDelAlta({ ...ENTRADA_VACIA, descripcion: 'x', cantidad })).toMatchObject(
        {
          ok: false,
          columna: 'cantidad',
        },
      )
    }
    expect(
      validarEntradaDelAlta({ ...ENTRADA_VACIA, descripcion: 'x', tipoPiezaId: 'no-es-guid' }),
    ).toMatchObject({ ok: false, columna: 'tipo_pieza_id' })
  })

  it('una cantidad que no es entero llega como NaN para que la regla la rechace', () => {
    expect(entradaDeItemNuevo({ ...ENTRADA_VACIA, cantidad: '1.5' }).cantidad).toBeNaN()
  })

  it('cada columna del alta tiene su campo', () => {
    expect(campoDeLaColumna('descripcion')).toBe('descripcion')
    expect(campoDeLaColumna('cantidad')).toBe('cantidad')
    for (const c of CAMPOS_DE_CATALOGO_DEL_ALTA) {
      expect(campoDeLaColumna(c.columna)).toBe(c.campo)
    }
    expect(campoDeLaColumna('pedido_el')).toBe('pedidoEl')
    expect(campoDeLaColumna('numero_de_orden')).toBe('numeroDeOrden')
    expect(campoDeLaColumna('tracking')).toBe('tracking')
    expect(campoDeLaColumna('precio_cliente')).toBeNull()
  })
})

describe('lo que el alta ofrece y cuenta', () => {
  it('ofrece sólo los valores activos', () => {
    const vacio = { valores: [] }
    const catalogos: CatalogosDeLaHoja = {
      tipo_pieza: {
        valores: [
          { id: ID, nombre: 'Bomba', activo: true },
          { id: OTRO, nombre: 'Vieja', activo: false },
        ],
      },
      condicion: vacio,
      pais_origen: vacio,
      modo_transporte: vacio,
      taller: vacio,
      bodega: vacio,
    }
    expect(opcionesDelAlta(catalogos, 'tipo_pieza')).toEqual([{ valor: ID, etiqueta: 'Bomba' }])
    expect(opcionesDelAlta(catalogos, 'condicion')).toEqual([])
  })

  it('la tanda dice cuántos y nombra los últimos cinco, el más reciente primero', () => {
    expect(textoDeLaTanda(0)).toBe('Todavía no agregas ítems en esta tanda.')
    expect(textoDeLaTanda(1)).toBe('1 agregado en esta tanda')
    expect(textoDeLaTanda(3)).toBe('3 agregados en esta tanda')
    expect(nombresDeLaTanda(['a', 'b', 'c', 'd', 'e', 'f', 'g'])).toEqual(['g', 'f', 'e', 'd', 'c'])
    expect(nombresDeLaTanda(['a'])).toEqual(['a'])
  })
})
