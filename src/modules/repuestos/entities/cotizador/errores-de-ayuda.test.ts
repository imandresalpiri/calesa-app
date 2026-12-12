import { describe, expect, it } from 'vitest'

import { rechazoDeAyuda } from './errores-de-ayuda'
import { SIN_PERMISO_PARA_EL_COTIZADOR } from './errores-de-configuracion'

describe('el rechazo de la base al guardar o mover una tabla de ayuda', () => {
  it('sin la clave: sin permiso, con el texto de Configuración', () => {
    expect(rechazoDeAyuda({ code: '42501', message: 'permission denied for table x' })).toEqual({
      ok: false,
      error: { codigo: 'sin_permiso', mensaje: SIN_PERMISO_PARA_EL_COTIZADOR },
    })
  })

  it('PT409: conflicto con el mensaje de la base', () => {
    const mensaje = 'Otra persona cambió esta tabla de ayuda. Recarga para ver lo nuevo.'
    expect(rechazoDeAyuda({ code: 'PT409', message: mensaje })).toEqual({
      ok: false,
      error: { codigo: 'conflicto', mensaje },
    })
  })

  it.each([
    ['23505', 'titulo', 'Ya hay una tabla de ayuda con ese título.', 'duplicado'],
    ['23514', 'titulo', 'Ya hay 20 tablas de ayuda: renombra y reusa una desactivada.', 'regla'],
    ['22023', 'moneda', 'Elige una moneda activa.', 'regla'],
    ['22023', 'filas', 'Una tabla de ayuda lleva como mucho 100 filas.', 'regla'],
    ['22023', 'hacia', 'Ya es la primera.', 'regla'],
  ])('%s con hint %s: en su campo', (code, hint, message, codigo) => {
    expect(rechazoDeAyuda({ code, hint, message })).toEqual({
      ok: false,
      error: { codigo, mensaje: message },
      porCampo: { [hint]: message },
    })
  })

  it('el error de una fila va a su campo sin el «Fila N: »', () => {
    const message = 'Fila 2: "Hasta" tiene que ser mayor que el monto.'
    expect(rechazoDeAyuda({ code: '22023', hint: 'filas.1.hasta', message })).toEqual({
      ok: false,
      error: { codigo: 'regla', mensaje: message },
      porCampo: { 'filas.1.hasta': '"Hasta" tiene que ser mayor que el monto.' },
    })
    const texto = rechazoDeAyuda({
      code: '22023',
      hint: 'filas.0.texto',
      message: 'Fila 1: el texto va de 1 a 120 caracteres.',
    })
    expect(!texto.ok && texto.porCampo).toEqual({
      'filas.0.texto': 'El texto va de 1 a 120 caracteres.',
    })
  })

  it('un hint que no es un campo del formulario no va a ningún campo', () => {
    const r = rechazoDeAyuda({
      code: '22023',
      hint: 'id',
      message: 'Falta el id de la tabla de ayuda.',
    })
    expect(r).toEqual({
      ok: false,
      error: { codigo: 'regla', mensaje: 'Falta el id de la tabla de ayuda.' },
    })
  })

  it('un error sin código conocido es inesperado', () => {
    const r = rechazoDeAyuda({ code: 'XX000', message: 'boom' })
    expect(!r.ok && r.error.codigo).toBe('inesperado')
  })
})
