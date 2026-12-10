import { describe, expect, it } from 'vitest'
import { numeroDeComprobante } from './numero-de-comprobante'

describe('numeroDeComprobante', () => {
  it('serie y número con guion, sin separador de miles', () => {
    expect(numeroDeComprobante('A', 1200)).toBe('A-1200')
  })
})
