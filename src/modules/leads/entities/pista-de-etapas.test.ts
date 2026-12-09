import { describe, expect, it } from 'vitest'
import type { EtapaGuardada } from './embudo'
import {
  MOTIVO_FUERA_DE_LA_CARTERA,
  MOTIVO_SIN_ETAPAS,
  MOTIVO_SIN_PERMISO,
  MOTIVO_UNA_ETAPA,
  etapaMasCercana,
  etapaVecinaDeLaPista,
  motivoParaNoMoverLaPista,
  nombreDelPunto,
  otrosEmbudos,
  pistaEnLaEtapa,
  puntosDeLaPista,
  textoDeOtrosEmbudos,
  type PistaDeLaTarjeta,
  type PuntoDeLaPista,
} from './pista-de-etapas'

const etapas = (n: number): EtapaGuardada[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `e${String(i)}`,
    nombre: `Etapa ${String(i)}`,
    color: 'gris',
    esInicial: i === 0,
    esGanada: i === n - 2,
    esPerdida: i === n - 1,
  }))

// Los puntos en una línea: el índice de cada etapa, «…» por cada salto, `*` la actual y `!` la elegida.
const comoTexto = (puntos: PuntoDeLaPista[]) =>
  puntos
    .map((p) =>
      p.tipo === 'salto'
        ? '…'
        : `${p.etapa.id.slice(1)}${p.actual ? '*' : ''}${p.elegida ? '!' : ''}`,
    )
    .join(' ')

const pista: PistaDeLaTarjeta = {
  id: 'o1',
  titulo: 'Hilux',
  embudoId: 'm1',
  embudoNombre: 'Ventas',
  etapaId: 'e1',
  etapaNombre: 'Etapa 1',
}

describe('puntosDeLaPista', () => {
  it('con hasta 7 etapas las dibuja todas', () => {
    expect(comoTexto(puntosDeLaPista(etapas(3), 'e1', null))).toBe('0 1* 2')
    expect(comoTexto(puntosDeLaPista(etapas(7), 'e6', null))).toBe('0 1 2 3 4 5 6*')
  })

  it('con más de 7: la primera, la anterior, la actual, la siguiente y la última, con «…» entre medio', () => {
    expect(comoTexto(puntosDeLaPista(etapas(8), 'e4', null))).toBe('0 … 3 4* 5 … 7')
    expect(comoTexto(puntosDeLaPista(etapas(12), 'e6', null))).toBe('0 … 5 6* 7 … 11')
  })

  it('con la actual en un borde no repite puntos ni deja saltos vacíos', () => {
    expect(comoTexto(puntosDeLaPista(etapas(12), 'e0', null))).toBe('0* 1 … 11')
    expect(comoTexto(puntosDeLaPista(etapas(12), 'e11', null))).toBe('0 … 10 11*')
    expect(comoTexto(puntosDeLaPista(etapas(8), 'e1', null))).toBe('0 1* 2 … 7')
  })

  it('la elegida con el teclado se suma aunque estuviera oculta', () => {
    expect(comoTexto(puntosDeLaPista(etapas(12), 'e6', 'e3'))).toBe('0 … 3! … 5 6* 7 … 11')
    expect(comoTexto(puntosDeLaPista(etapas(12), 'e6', 'e7'))).toBe('0 … 5 6* 7! … 11')
  })

  it('una actual que no está en el embudo deja las de los bordes', () => {
    expect(comoTexto(puntosDeLaPista(etapas(12), 'otra', null))).toBe('0 … 11')
  })
})

describe('etapaMasCercana', () => {
  it('elige el centro más cercano a la x del puntero', () => {
    expect(etapaMasCercana([10, 30, 50], 0)).toBe(0)
    expect(etapaMasCercana([10, 30, 50], 38)).toBe(1)
    expect(etapaMasCercana([10, 30, 50], 400)).toBe(2)
  })

  it('sin puntos, ninguno', () => {
    expect(etapaMasCercana([], 10)).toBe(-1)
  })
})

describe('etapaVecinaDeLaPista', () => {
  it('recorre todas las etapas y se detiene en los bordes', () => {
    expect(etapaVecinaDeLaPista(etapas(12), 'e6', 1)?.id).toBe('e7')
    expect(etapaVecinaDeLaPista(etapas(12), 'e6', -1)?.id).toBe('e5')
    expect(etapaVecinaDeLaPista(etapas(3), 'e2', 1)).toBeNull()
    expect(etapaVecinaDeLaPista(etapas(3), 'e0', -1)).toBeNull()
  })
})

describe('motivoParaNoMoverLaPista', () => {
  const base = { enCartera: true, puedeEditar: true, etapas: etapas(3) }

  it('se mueve con la cartera, el permiso y al menos dos etapas', () => {
    expect(motivoParaNoMoverLaPista(base)).toBeNull()
    expect(motivoParaNoMoverLaPista({ ...base, etapas: etapas(2) })).toBeNull()
  })

  it('fuera de la cartera no se mueve, aunque tenga el permiso', () => {
    expect(motivoParaNoMoverLaPista({ ...base, enCartera: false })).toBe(MOTIVO_FUERA_DE_LA_CARTERA)
  })

  it('sin leads.editar no se mueve', () => {
    expect(motivoParaNoMoverLaPista({ ...base, puedeEditar: false })).toBe(MOTIVO_SIN_PERMISO)
  })

  it('sin las etapas o con una sola, tampoco', () => {
    expect(motivoParaNoMoverLaPista({ ...base, etapas: null })).toBe(MOTIVO_SIN_ETAPAS)
    expect(motivoParaNoMoverLaPista({ ...base, etapas: etapas(1) })).toBe(MOTIVO_UNA_ETAPA)
  })
})

describe('otros embudos', () => {
  it('cuenta los embudos con una abierta además del de la pista', () => {
    expect(otrosEmbudos(0, null)).toBe(0)
    expect(otrosEmbudos(1, pista)).toBe(0)
    expect(otrosEmbudos(4, pista)).toBe(3)
  })

  it('lo dice sin pasar del tope', () => {
    expect(textoDeOtrosEmbudos(0)).toBeNull()
    expect(textoDeOtrosEmbudos(1)).toBe('+1 embudo')
    expect(textoDeOtrosEmbudos(3)).toBe('+3 embudos')
    expect(textoDeOtrosEmbudos(9)).toBe('+9 embudos')
    expect(textoDeOtrosEmbudos(10)).toBe('+9+ embudos')
  })
})

describe('nombres y la pista movida', () => {
  it('el punto actual lo dice en su nombre', () => {
    expect(nombreDelPunto({ nombre: 'Cotizado' }, true)).toBe('Cotizado, etapa actual')
    expect(nombreDelPunto({ nombre: 'Cotizado' }, false)).toBe('Cotizado')
  })

  it('mover cambia sólo la etapa', () => {
    expect(pistaEnLaEtapa(pista, { id: 'e2', nombre: 'Etapa 2' })).toEqual({
      ...pista,
      etapaId: 'e2',
      etapaNombre: 'Etapa 2',
    })
  })
})
