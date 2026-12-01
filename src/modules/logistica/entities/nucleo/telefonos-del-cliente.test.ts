import { describe, expect, it } from 'vitest'
import {
  enlaceDeLlamada,
  enlaceDeWhatsApp,
  esquemaDeTelefonosDelCliente,
  numeroInternacional,
  telefonosDelClienteDesde,
} from './telefonos-del-cliente'

describe('los enlaces de un teléfono del cliente', () => {
  it('WhatsApp va a wa.me con los dígitos tal cual', () => {
    expect(enlaceDeWhatsApp('59171234567')).toBe('https://wa.me/59171234567')
  })

  it('llamar va a tel: en formato internacional', () => {
    expect(enlaceDeLlamada('59171234567')).toBe('tel:+59171234567')
  })

  it('lo que se copia es el número internacional', () => {
    expect(numeroInternacional('59171234567')).toBe('+59171234567')
  })
})

describe('telefonosDelClienteDesde', () => {
  it('null es «nada que mostrar»', () => {
    expect(telefonosDelClienteDesde(null)).toEqual({ ok: true, data: null })
  })

  it('reconoce sin cliente y no disponible', () => {
    expect(telefonosDelClienteDesde({ estado: 'sin_cliente' })).toEqual({
      ok: true,
      data: { estado: 'sin_cliente' },
    })
    expect(telefonosDelClienteDesde({ estado: 'no_disponible' })).toEqual({
      ok: true,
      data: { estado: 'no_disponible' },
    })
  })

  it('lee el cliente con sus teléfonos en el orden de la base', () => {
    const data = {
      estado: 'cliente',
      nombre: 'Ana Pérez',
      telefonos: [
        { numero: '59171234567', etiqueta: null, principal: true },
        { numero: '59176543210', etiqueta: 'Oficina', principal: false },
      ],
    }
    expect(telefonosDelClienteDesde(data)).toEqual({ ok: true, data })
  })

  it('un número con letras o un cliente sin teléfonos es un fallo, nunca un «sin cliente»', () => {
    const conLetras = telefonosDelClienteDesde({
      estado: 'cliente',
      nombre: 'Ana',
      telefonos: [{ numero: '591XXXX4567', etiqueta: null, principal: true }],
    })
    expect(conLetras.ok).toBe(false)
    expect(conLetras.ok ? null : conLetras.error.codigo).toBe('inesperado')
    expect(telefonosDelClienteDesde({ estado: 'cliente', nombre: 'Ana', telefonos: [] }).ok).toBe(
      false,
    )
    expect(telefonosDelClienteDesde({ estado: 'otro' }).ok).toBe(false)
  })

  it('el esquema acepta null (sin la clave o fuera de logística)', () => {
    expect(esquemaDeTelefonosDelCliente.safeParse(null).success).toBe(true)
  })
})
