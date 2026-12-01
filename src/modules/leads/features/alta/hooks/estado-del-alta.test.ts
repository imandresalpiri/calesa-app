import { describe, expect, it } from 'vitest'
import { CLAVE_DEL_ALTA } from '../../../entities/alta'
import {
  conBorradorRepuesto,
  conCambio,
  conTelefonoRevisado,
  conTelefonoFrenado,
  frenadoPorElTelefono,
  limpio,
  sinElOrigen,
  sinElTipo,
  sinLoQueSeDesactivo,
  trasDuplicado,
  trasRechazo,
  trasValidacion,
} from './estado-del-alta'

const ID = '4a1f5b0e-6f0a-4f6e-9a55-1b6e2a1f0c11'
const EXISTE = {
  estado: 'existe',
  leadId: ID,
  numeros: { numero: 12, numeroPropio: null, creadorDelPropio: null },
  nombre: 'Ana',
  esMio: true,
} as const

describe('estado del alta', () => {
  const inicio = limpio(ID, { nombre: '' })

  it('cambiar un dato resuelve su error y limpia el aviso', () => {
    const con = { ...inicio, errores: { nombre: 'x', otro: 'y' }, aviso: 'algo' }
    const despues = conCambio(con, 'nombre', 'Ana')
    expect(despues.valores['nombre']).toBe('Ana')
    expect(despues.errores).toEqual({ otro: 'y' })
    expect(despues.aviso).toBeNull()
  })

  it('lo que no pasó la validación queda junto a cada campo y el aviso general se va', () => {
    const r = trasValidacion(
      { ...inicio, aviso: 'algo' },
      { nombre: 'x', 'telefonos_extra.0': 'y' },
    )
    expect(r).toMatchObject({ errores: { nombre: 'x', 'telefonos_extra.0': 'y' }, aviso: null })
  })

  it('un rechazo de la base con la clave de un teléfono extra queda en su fila', () => {
    const error = { codigo: 'regla', mensaje: 'x' } as const
    const r = trasRechazo(inicio, error, {
      'telefonos_extra.1': 'Ese teléfono extra ya es de otro lead.',
    })
    expect(r).toMatchObject({
      aviso: null,
      errores: { 'telefonos_extra.1': 'Ese teléfono extra ya es de otro lead.' },
    })
  })

  it('un borrador repuesto mezcla los datos y, si los trae, repone los extras', () => {
    const extras = [{ id: ID, telefono: '70011002' }]
    const r = conBorradorRepuesto(inicio, { nombre: 'Ana' }, extras)
    expect(r.valores['nombre']).toBe('Ana')
    expect(r.extras).toEqual(extras)
    expect(conBorradorRepuesto(inicio, {}, null).extras).toBe(inicio.extras)
  })

  it('un rechazo con campo no repite el mensaje arriba; sin campo sí', () => {
    const error = { codigo: 'regla', mensaje: 'No se puede.' } as const
    expect(trasRechazo(inicio, error, { nombre: 'Escribe el nombre.' }).aviso).toBeNull()
    expect(trasRechazo(inicio, error).aviso).toBe('No se puede.')
    expect(trasRechazo({ ...inicio, pendiente: true }, error).pendiente).toBe(false)
  })
})

describe('estado del alta: el teléfono', () => {
  const inicio = limpio(ID, { nombre: '' })

  it('un teléfono con dueño frena; uno sin dueño frena hasta tomarlo', () => {
    expect(frenadoPorElTelefono(null, false)).toBeNull()
    expect(frenadoPorElTelefono({ estado: 'libre' }, false)).toBeNull()
    expect(frenadoPorElTelefono(EXISTE, false)).toContain('Ya existe: Ana (N.º 12)')
    expect(frenadoPorElTelefono({ estado: 'de_otro', dueno: 'Diego' }, false)).toContain(
      'Lo tiene Diego',
    )
    expect(frenadoPorElTelefono({ estado: 'limbo' }, false)).toContain('toma el lead')
    expect(frenadoPorElTelefono({ estado: 'limbo' }, true)).toBeNull()
  })

  it('frenar o un duplicado dejan el motivo en el teléfono', () => {
    const frenado = conTelefonoFrenado(inicio, 'No.')
    expect(frenado).toMatchObject({ errores: { telefono_principal: 'No.' } })
    const duplicado = trasDuplicado({ ...inicio, adoptar: true, pendiente: true }, EXISTE)
    expect(duplicado).toMatchObject({ adoptar: false, pendiente: false })
    expect(duplicado.errores['telefono_principal']).toBe(
      'Ya existe: Ana (N.º 12), y es tuyo. No se creó nada.',
    )
    expect(trasDuplicado(inicio, { estado: 'limbo' }).errores['telefono_principal']).toContain(
      'sin dueño',
    )
  })

  it('al salir del campo se dice si lo escrito no es un teléfono, y vacío no se marca', () => {
    const con = (telefono: string) => limpio(ID, { telefono_principal: telefono })
    expect(conTelefonoRevisado(con('70abc'), '+591').errores['telefono_principal']).toContain(
      'sólo lleva números',
    )
    expect(conTelefonoRevisado(con('70011002'), '+591').errores).toEqual({})
    expect(conTelefonoRevisado(con('  '), '+591').errores).toEqual({})
    expect(conTelefonoRevisado(con('70011002'), null).errores['telefono_principal']).toContain(
      '«+»',
    )
  })
})

describe('estado del alta: lo que se apagó mientras se escribía', () => {
  const escrito = () =>
    limpio(ID, { nombre: 'Ana', [CLAVE_DEL_ALTA.origen]: 'o1', [CLAVE_DEL_ALTA.tipo]: 't1' })

  it('el tipo se deja sin elegir y no se toca lo demás', () => {
    const despues = sinElTipo(escrito())
    expect(despues.valores[CLAVE_DEL_ALTA.tipo]).toBe('')
    expect(despues.valores[CLAVE_DEL_ALTA.origen]).toBe('o1')
    expect(despues.valores['nombre']).toBe('Ana')
  })

  it('según el campo del rechazo: el origen, el tipo, los dos, o ninguno', () => {
    const rechazo = (clave: string) => sinLoQueSeDesactivo({ [clave]: 'se desactivó' })?.(escrito())
    expect(rechazo(CLAVE_DEL_ALTA.origen)?.valores).toMatchObject({
      [CLAVE_DEL_ALTA.origen]: '',
      [CLAVE_DEL_ALTA.tipo]: 't1',
    })
    expect(rechazo(CLAVE_DEL_ALTA.tipo)?.valores).toMatchObject({
      [CLAVE_DEL_ALTA.origen]: 'o1',
      [CLAVE_DEL_ALTA.tipo]: '',
    })
    const los2 = sinLoQueSeDesactivo({
      [CLAVE_DEL_ALTA.origen]: 'x',
      [CLAVE_DEL_ALTA.tipo]: 'y',
    })?.(escrito())
    expect(los2?.valores).toMatchObject({ [CLAVE_DEL_ALTA.origen]: '', [CLAVE_DEL_ALTA.tipo]: '' })
    // Un rechazo de otro dato no vuelve a leer ni borra nada.
    expect(sinLoQueSeDesactivo({ [CLAVE_DEL_ALTA.nombre]: 'Escribe el nombre.' })).toBeNull()
    expect(sinLoQueSeDesactivo(undefined)).toBeNull()
  })
})

describe('estado del alta: el origen que se apagó', () => {
  it('deja el origen sin elegir y no toca lo demás', () => {
    const antes = limpio(ID, { nombre: 'Ana', [CLAVE_DEL_ALTA.origen]: 'o1' })
    const despues = sinElOrigen(antes)
    expect(despues.valores[CLAVE_DEL_ALTA.origen]).toBe('')
    expect(despues.valores['nombre']).toBe('Ana')
    expect(despues.id).toBe(ID)
  })
})
