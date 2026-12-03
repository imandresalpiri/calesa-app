import { describe, expect, it } from 'vitest'
import {
  avisoDeOtraPestana,
  claveDondeQueda,
  origenInicialDelProyecto,
  type PestanaDelAlta,
} from './pestana-del-alta'

const COPART = '00000000-0000-4000-8000-000000000101'
const COREA = '00000000-0000-4000-8000-000000000102'
const origenes = [
  { origenId: COPART, nombre: 'Copart' },
  { origenId: COREA, nombre: 'Corea' },
]
const EN_COPART: PestanaDelAlta = { origenId: COPART, deVehiculo: true, origenes }
const SIN: PestanaDelAlta = { origenId: null, deVehiculo: false, origenes }
const externo = { origen: 'externo', vehiculoId: '', vehiculoOrigenId: '' } as const
const de = (vehiculoOrigenId: string) =>
  ({ origen: 'vehiculo', vehiculoId: 'v', vehiculoOrigenId }) as const

describe('la pestaña de «Nuevo proyecto»', () => {
  it('empieza «De un vehículo» en un origen que usa repuestos y «Externo» en el resto', () => {
    expect(origenInicialDelProyecto(EN_COPART)).toBe('vehiculo')
    expect(origenInicialDelProyecto(SIN)).toBe('externo')
  })

  it('el proyecto queda donde está su vehículo; externo, en «Sin vehículo»; sin vehículo elegido, no se sabe', () => {
    expect(claveDondeQueda(de(COREA))).toBe(COREA)
    expect(claveDondeQueda(externo)).toBe('sin-vehiculo')
    expect(claveDondeQueda({ origen: 'vehiculo', vehiculoId: '', vehiculoOrigenId: '' })).toBeNull()
    expect(claveDondeQueda(de(''))).toBeNull()
  })

  it('avisa sólo si queda en otra pestaña', () => {
    expect(avisoDeOtraPestana(EN_COPART, de(COPART))).toBeNull()
    expect(avisoDeOtraPestana(SIN, externo)).toBeNull()
    expect(avisoDeOtraPestana(EN_COPART, de(COREA))).toBe(
      'Ese vehículo es de Corea: al guardar pasas a esa pestaña.',
    )
    expect(avisoDeOtraPestana(SIN, de(COPART))).toContain('Copart')
    expect(avisoDeOtraPestana(EN_COPART, externo)).toContain('«Sin vehículo»')
    expect(avisoDeOtraPestana(EN_COPART, de('00000000-0000-4000-8000-000000000999'))).toBeNull()
  })
})
