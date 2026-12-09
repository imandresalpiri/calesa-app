import { act, renderHook } from '@testing-library/react'
import type { KeyboardEvent } from 'react'
import { describe, expect, it, vi } from 'vitest'
import type { EtapaGuardada } from '../../../entities/embudo'
import type { PistaDeLaTarjeta } from '../../../entities/pista-de-etapas'
import { usePistaDeEtapas } from './use-pista-de-etapas'

const etapas: EtapaGuardada[] = ['Nuevo', 'Cotizado', 'Ganado'].map((nombre, i) => ({
  id: `e${String(i)}`,
  nombre,
  color: 'gris',
  esInicial: i === 0,
  esGanada: i === 2,
  esPerdida: false,
}))

const pista: PistaDeLaTarjeta = {
  id: 'o1',
  titulo: 'Hilux',
  embudoId: 'm1',
  embudoNombre: 'Ventas',
  etapaId: 'e0',
  etapaNombre: 'Nuevo',
}

const tecla = (key: string) => {
  const evento = { key, preventDefault: vi.fn(), stopPropagation: vi.fn() }
  return evento as unknown as KeyboardEvent<HTMLElement> & typeof evento
}

function montar(puedeMover = true) {
  const alElegir = vi.fn()
  const anunciar = vi.fn()
  const hook = renderHook(() => usePistaDeEtapas({ pista, etapas, puedeMover, alElegir, anunciar }))
  const pulsar = (key: string) => {
    const evento = tecla(key)
    act(() => {
      hook.result.current.alTeclado(evento)
    })
    return evento
  }
  return { hook, pulsar, alElegir, anunciar }
}

describe('usePistaDeEtapas con el teclado', () => {
  it('→ elige la siguiente y lo anuncia; Enter la mueve', () => {
    const { hook, pulsar, alElegir, anunciar } = montar()
    pulsar('ArrowRight')
    expect(hook.result.current.elegida).toBe('e1')
    expect(anunciar).toHaveBeenLastCalledWith('Elegiste «Cotizado».')
    pulsar('ArrowRight')
    expect(hook.result.current.elegida).toBe('e2')
    pulsar('Enter')
    expect(alElegir).toHaveBeenCalledWith(etapas[2])
    expect(hook.result.current.elegida).toBeNull()
  })

  it('← en el borde no elige nada, y volver a la actual no mueve', () => {
    const { hook, pulsar, alElegir } = montar()
    pulsar('ArrowLeft')
    expect(hook.result.current.elegida).toBeNull()
    pulsar('ArrowRight')
    pulsar('ArrowLeft')
    expect(hook.result.current.elegida).toBeNull()
    pulsar('Enter')
    expect(alElegir).not.toHaveBeenCalled()
  })

  it('Esc cancela, lo anuncia y no deja que cierre lo de atrás', () => {
    const { hook, pulsar, alElegir, anunciar } = montar()
    pulsar('ArrowRight')
    const esc = pulsar('Escape')
    expect(hook.result.current.elegida).toBeNull()
    expect(esc.stopPropagation).toHaveBeenCalled()
    expect(anunciar).toHaveBeenLastCalledWith('Se canceló: «Hilux» sigue en «Nuevo».')
    expect(alElegir).not.toHaveBeenCalled()
  })

  it('salir de la pista olvida lo elegido sin mover', () => {
    const { hook, pulsar, alElegir } = montar()
    pulsar('ArrowRight')
    act(() => {
      hook.result.current.alPerderFoco()
    })
    expect(hook.result.current.elegida).toBeNull()
    expect(alElegir).not.toHaveBeenCalled()
  })

  it('sin permiso nada responde', () => {
    const { hook, pulsar, alElegir, anunciar } = montar(false)
    const flecha = pulsar('ArrowRight')
    pulsar('Enter')
    expect(hook.result.current.elegida).toBeNull()
    expect(flecha.preventDefault).not.toHaveBeenCalled()
    expect(alElegir).not.toHaveBeenCalled()
    expect(anunciar).not.toHaveBeenCalled()
  })
})
