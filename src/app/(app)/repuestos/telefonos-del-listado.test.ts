import { describe, expect, it } from 'vitest'
import { telefonosDelListado } from './telefonos-del-listado'

// La forma de un lead es la de `telefonoParaMostrar()` (probada en `leads`): acá basta una que se note.
const deLead = (numero: string, cc: string) => `${cc} ${numero.slice(cc.length - 1)}`

describe('telefonosDelListado', () => {
  it('un lead con código de país se escribe «+código número»; uno externo, como se escribió', () => {
    expect(
      telefonosDelListado(
        [
          { id: 'a', clienteTelefono: '59170011002', clienteTelefonoCc: '+591' },
          { id: 'b', clienteTelefono: '70011002', clienteTelefonoCc: null },
        ],
        deLead,
      ),
    ).toEqual({ a: '+591 70011002', b: '70011002' })
  })

  it('el enmascarado conserva sus puntos', () => {
    expect(
      telefonosDelListado(
        [{ id: 'a', clienteTelefono: '591•••••02', clienteTelefonoCc: '+591' }],
        deLead,
      ),
    ).toEqual({ a: '+591 •••••02' })
  })

  it('sin teléfono (sin cliente o sin acceso) no hay clave', () => {
    expect(
      telefonosDelListado(
        [
          { id: 'a', clienteTelefono: null, clienteTelefonoCc: null },
          { id: 'b', clienteTelefono: '  ', clienteTelefonoCc: null },
        ],
        deLead,
      ),
    ).toEqual({})
  })
})
