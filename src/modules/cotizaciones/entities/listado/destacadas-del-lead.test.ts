import { describe, expect, it } from 'vitest'
import { filasDeLaFichaDelLead, finalesDeMas } from './destacadas-del-lead'

const fila = (id: string, extra: { final?: boolean; aprobada?: boolean } = {}) => ({
  id,
  clase: extra.final ? ('final' as const) : ('preventa' as const),
  estado: 'activa' as const,
  aprobada: extra.aprobada ?? false,
})
const ids = (filas: { id: string }[]) => filas.map((f) => f.id)

describe('filasDeLaFichaDelLead', () => {
  it('las finales, después las aprobadas y después las recientes, sin repetir', () => {
    const destacadas = [
      fila('f1', { final: true, aprobada: true }),
      fila('f2', { final: true, aprobada: true }),
      fila('a', { aprobada: true }),
    ]
    const recientes = [fila('r1'), destacadas[2]!, fila('r2'), destacadas[0]!]
    const vista = filasDeLaFichaDelLead(destacadas, recientes, false)
    expect(ids(vista.filas)).toEqual(['f1', 'f2', 'a', 'r1', 'r2'])
    expect(vista.hayMas).toBe(false)
  })

  it('una final anterior a las diez recientes entra igual y la fila sigue en diez', () => {
    const recientes = Array.from({ length: 10 }, (_, i) => fila(`r${String(i)}`))
    const vista = filasDeLaFichaDelLead([fila('vieja', { final: true })], recientes, true)
    expect(vista.filas).toHaveLength(10)
    expect(vista.filas[0]?.id).toBe('vieja')
    expect(vista.hayMas).toBe(true)
  })
})

describe('finalesDeMas', () => {
  it('con una o ninguna no dice nada', () => {
    expect(finalesDeMas(0, 'l')).toBeNull()
    expect(finalesDeMas(1, 'l')).toBeNull()
  })

  it('cuenta las que no están en la ranura y lleva al listado filtrado', () => {
    expect(finalesDeMas(2, 'l')).toEqual({
      texto: '+1 final',
      ruta: '/cotizaciones?lead=l&clase=final',
    })
    expect(finalesDeMas(10, 'l')?.texto).toBe('+9 finales')
    expect(finalesDeMas(3, 'l')?.texto).toBe('+2 finales')
    expect(finalesDeMas(11, 'l')?.texto).toBe('9+ finales')
  })
})
