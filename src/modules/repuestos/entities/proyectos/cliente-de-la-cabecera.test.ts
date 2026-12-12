import { describe, expect, it } from 'vitest'
import {
  clienteDeLaCabecera,
  LEAD_SIN_NOMBRE,
  textoDelCliente,
  CLIENTE_NO_DISPONIBLE,
  CLIENTE_QUE_NO_PUEDES_VER,
  type LeadDeLaCabecera,
} from './cliente-de-la-cabecera'

const LEAD = '00000000-0000-4000-8000-000000000001'
const OTRO = '00000000-0000-4000-8000-000000000002'
const numeros = { numero: 120, numeroPropio: null, creadorDelPropio: null }
const lead: LeadDeLaCabecera = {
  id: LEAD,
  nombre: 'Ana Pérez',
  numeros,
  enCartera: false,
  telefono: '+591 720••••12',
}

describe('clienteDeLaCabecera', () => {
  it('con un lead que se ve, el lead (con sus números y si está en la cartera)', () => {
    expect(clienteDeLaCabecera({ leadId: LEAD, clienteNombre: null, lead })).toEqual({
      tipo: 'lead',
      id: LEAD,
      nombre: 'Ana Pérez',
      numeros,
      enCartera: false,
      telefono: '+591 720••••12',
    })
  })

  it('fuera de su cartera el teléfono llega enmascarado; en ella, completo', () => {
    const propio = { ...lead, enCartera: true, telefono: '+591 72011002' }
    expect(clienteDeLaCabecera({ leadId: LEAD, clienteNombre: null, lead: propio })).toMatchObject({
      tipo: 'lead',
      telefono: '+591 72011002',
    })
  })

  it('fuera de su cartera, con el trabajo abierto, el teléfono es el completo del trabajo', () => {
    const porTrabajo = {
      estado: 'lead',
      id: LEAD,
      nombre: 'Ana',
      telefono: '+591 72011002',
    } as const
    expect(
      clienteDeLaCabecera({ leadId: LEAD, clienteNombre: null, lead, porTrabajo }),
    ).toMatchObject({ tipo: 'lead', enCartera: false, telefono: '+591 72011002' })
    // El trabajo de otro lead no suma nada.
    expect(
      clienteDeLaCabecera({
        leadId: LEAD,
        clienteNombre: null,
        lead,
        porTrabajo: { ...porTrabajo, id: OTRO },
      }),
    ).toMatchObject({ telefono: '+591 720••••12' })
  })

  it('un teléfono en blanco es nulo', () => {
    expect(
      clienteDeLaCabecera({ leadId: LEAD, clienteNombre: null, lead: { ...lead, telefono: ' ' } }),
    ).toMatchObject({ telefono: null })
  })

  it('manda el lead aunque el proyecto tenga también un nombre escrito', () => {
    expect(clienteDeLaCabecera({ leadId: LEAD, clienteNombre: 'Taller', lead }).tipo).toBe('lead')
  })

  it('un lead que no se ve (o no se leyó) es «oculto» y no deja ver el nombre escrito', () => {
    expect(clienteDeLaCabecera({ leadId: LEAD, clienteNombre: 'Taller', lead: null })).toEqual({
      tipo: 'oculto',
    })
  })

  it('un lead leído con otro id es «oculto»', () => {
    expect(clienteDeLaCabecera({ leadId: OTRO, clienteNombre: null, lead })).toEqual({
      tipo: 'oculto',
    })
  })

  it('sin verlo por `leads.ver`, el que da el trabajo: sólo para enlazarlo', () => {
    const entrada = { leadId: LEAD, clienteNombre: null, lead: null }
    expect(
      clienteDeLaCabecera({
        ...entrada,
        porTrabajo: { estado: 'lead', id: LEAD, nombre: ' Ana Pérez ' },
      }),
    ).toEqual({ tipo: 'por_trabajo', id: LEAD, nombre: 'Ana Pérez', telefono: null })
    expect(clienteDeLaCabecera({ ...entrada, porTrabajo: { estado: 'no_disponible' } })).toEqual({
      tipo: 'no_disponible',
    })
    // De otro lead, o sin razón: oculto, como siempre.
    expect(
      clienteDeLaCabecera({ ...entrada, porTrabajo: { estado: 'lead', id: OTRO, nombre: 'X' } }),
    ).toEqual({ tipo: 'oculto' })
    expect(clienteDeLaCabecera({ ...entrada, porTrabajo: null })).toEqual({ tipo: 'oculto' })
  })
})

describe('clienteDeLaCabecera: el lead y el nombre escrito', () => {
  it('gana el acceso mayor: el lead que se ve manda sobre el del trabajo', () => {
    expect(
      clienteDeLaCabecera({
        leadId: LEAD,
        clienteNombre: null,
        lead,
        porTrabajo: { estado: 'no_disponible' },
      }).tipo,
    ).toBe('lead')
  })

  it('un nombre de lead vacío se escribe «Sin nombre»', () => {
    const cliente = clienteDeLaCabecera({
      leadId: LEAD,
      clienteNombre: null,
      lead: { ...lead, nombre: '  ' },
    })
    expect(cliente).toMatchObject({ tipo: 'lead', nombre: LEAD_SIN_NOMBRE })
  })

  it('sin lead, el nombre escrito a mano (recortado); sin nada, «ninguno»', () => {
    expect(clienteDeLaCabecera({ leadId: null, clienteNombre: ' Taller ', lead: null })).toEqual({
      tipo: 'libre',
      nombre: 'Taller',
      telefono: null,
    })
    expect(clienteDeLaCabecera({ leadId: null, clienteNombre: '   ', lead: null })).toEqual({
      tipo: 'ninguno',
    })
    expect(clienteDeLaCabecera({ leadId: null, clienteNombre: null, lead })).toEqual({
      tipo: 'ninguno',
    })
  })
})

describe('el cliente sin lead', () => {
  it('lleva el teléfono escrito del proyecto', () => {
    expect(
      clienteDeLaCabecera({
        leadId: null,
        clienteNombre: 'Taller',
        clienteTelefono: ' +591 70000000 ',
        lead: null,
      }),
    ).toEqual({ tipo: 'libre', nombre: 'Taller', telefono: '+591 70000000' })
  })

  it('sólo con teléfono, el nombre es «Sin nombre»', () => {
    expect(
      clienteDeLaCabecera({
        leadId: null,
        clienteNombre: null,
        clienteTelefono: '70000000',
        lead: null,
      }),
    ).toEqual({ tipo: 'libre', nombre: LEAD_SIN_NOMBRE, telefono: '70000000' })
  })
})

describe('textoDelCliente', () => {
  it('el lead va con su ficha; lo demás, sin enlace', () => {
    expect(
      textoDelCliente({
        tipo: 'lead',
        id: LEAD,
        nombre: 'Ana Pérez',
        numeros,
        enCartera: true,
        telefono: null,
      }),
    ).toEqual({
      texto: 'Ana Pérez',
      href: `/leads/${LEAD}`,
    })
    expect(
      textoDelCliente({ tipo: 'por_trabajo', id: LEAD, nombre: 'Ana Pérez', telefono: null }),
    ).toEqual({
      texto: 'Ana Pérez',
      href: `/leads/${LEAD}`,
    })
    expect(textoDelCliente({ tipo: 'no_disponible' })).toEqual({
      texto: CLIENTE_NO_DISPONIBLE,
      href: null,
    })
    expect(textoDelCliente({ tipo: 'oculto' })).toEqual({
      texto: CLIENTE_QUE_NO_PUEDES_VER,
      href: null,
    })
    expect(textoDelCliente({ tipo: 'libre', nombre: 'Luis', telefono: null })).toEqual({
      texto: 'Luis',
      href: null,
    })
    expect(textoDelCliente({ tipo: 'ninguno' })).toEqual({ texto: '—', href: null })
  })
})
