import { describe, expect, it } from 'vitest'
import {
  AP_GUARDADO_CONFLICTO,
  MENSAJE_DEL_VENCIMIENTO_AP,
  SIN_PERMISO_PARA_EL_VENCIMIENTO_AP,
  rechazoDelVencimientoAp,
} from './vencimiento-ap'

describe('rechazoDelVencimientoAp', () => {
  it('PT409 es un conflicto con el texto de la base; sin texto, el propio', () => {
    expect(
      rechazoDelVencimientoAp({
        code: 'PT409',
        message: 'Otra persona cambió este proyecto.',
        hint: 'conflicto',
      }),
    ).toEqual({
      ok: false,
      error: { codigo: 'conflicto', mensaje: 'Otra persona cambió este proyecto.' },
    })
    expect(rechazoDelVencimientoAp({ code: 'PT409', message: '' })).toEqual({
      ok: false,
      error: { codigo: 'conflicto', mensaje: AP_GUARDADO_CONFLICTO },
    })
  })

  it('el proyecto cerrado conserva el texto que lo explica', () => {
    expect(
      rechazoDelVencimientoAp({
        code: '23514',
        message: 'El proyecto está cerrado: reábrelo para cambiar el vencimiento AP.',
        hint: 'proyecto',
      }),
    ).toEqual({
      ok: false,
      error: {
        codigo: 'regla',
        mensaje: 'El proyecto está cerrado: reábrelo para cambiar el vencimiento AP.',
      },
    })
  })

  it('sin permiso y un día que no existe se dicen con su texto', () => {
    expect(rechazoDelVencimientoAp({ code: '42501', message: 'permission denied' })).toEqual({
      ok: false,
      error: { codigo: 'sin_permiso', mensaje: SIN_PERMISO_PARA_EL_VENCIMIENTO_AP },
    })
    expect(
      rechazoDelVencimientoAp({ code: '22008', message: 'date/time field value out of range' }),
    ).toEqual({
      ok: false,
      error: { codigo: 'regla', mensaje: MENSAJE_DEL_VENCIMIENTO_AP },
      porCampo: { apVenceEl: MENSAJE_DEL_VENCIMIENTO_AP },
    })
  })

  it('lo desconocido no se muestra técnico', () => {
    expect(rechazoDelVencimientoAp({ code: 'XX000', message: 'boom' })).toMatchObject({
      error: { codigo: 'inesperado' },
    })
  })
})
