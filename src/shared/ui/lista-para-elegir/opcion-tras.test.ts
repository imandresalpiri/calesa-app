import { describe, expect, it } from 'vitest'
import { opcionTras } from './opcion-tras'

describe('las flechas de la lista', () => {
  it('desde ninguna van a la primera o a la última, y dan la vuelta', () => {
    expect(opcionTras('ArrowDown', -1, 3)).toBe(0)
    expect(opcionTras('ArrowUp', -1, 3)).toBe(2)
    expect(opcionTras('ArrowDown', 2, 3)).toBe(0)
    expect(opcionTras('ArrowUp', 0, 3)).toBe(2)
    expect(opcionTras('ArrowDown', -1, 0)).toBe(-1)
  })
})
