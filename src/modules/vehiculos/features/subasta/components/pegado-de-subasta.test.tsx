import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PegadoDeSubasta } from './pegado-de-subasta'

afterEach(() => {
  cleanup()
})

function dibujar(tope: number, extra: { texto?: string; soloElPrimero?: boolean } = {}) {
  const alConsultar = vi.fn()
  const alPegarUno = vi.fn()
  const alCambiar = vi.fn()
  render(
    <PegadoDeSubasta
      tope={tope}
      texto={extra.texto ?? ''}
      alCambiar={alCambiar}
      ocupado={false}
      consultando={false}
      recortadas={0}
      soloElPrimero={extra.soloElPrimero ?? false}
      alConsultar={alConsultar}
      alPegarUno={alPegarUno}
    />,
  )
  return { alConsultar, alPegarUno, alCambiar }
}

describe('PegadoDeSubasta con 1 enlace por alta', () => {
  it('es un campo de una línea, sin la ayuda de «uno por línea»', () => {
    dibujar(1)
    const campo = screen.getByLabelText('Enlace de la subasta, VIN o lote')
    expect(campo.tagName).toBe('INPUT')
    expect(campo.id).toBe('pegado-de-subasta')
    expect(screen.queryByText(/Uno por línea/)).toBeNull()
  })

  it('pegar varias líneas usa la primera y no deja al navegador juntarlas', () => {
    const { alPegarUno } = dibujar(1)
    const campo = screen.getByLabelText('Enlace de la subasta, VIN o lote')
    const seguir = fireEvent.paste(campo, {
      clipboardData: { getData: () => ' 58540656 \n12345678\n' },
    })
    expect(seguir).toBe(false)
    expect(alPegarUno).toHaveBeenCalledWith('58540656', true)
  })

  it('avisa que se usó sólo el primero', () => {
    dibujar(1, { texto: '58540656', soloElPrimero: true })
    expect(screen.getByText('Se usó sólo el primer enlace.')).toBeTruthy()
  })

  it('Enter trae sin enviar el formulario; con Ctrl no se toca', () => {
    const { alConsultar } = dibujar(1, { texto: '58540656' })
    const campo = screen.getByLabelText('Enlace de la subasta, VIN o lote')
    expect(fireEvent.keyDown(campo, { key: 'Enter' })).toBe(false)
    expect(alConsultar).toHaveBeenCalledTimes(1)
    expect(fireEvent.keyDown(campo, { key: 'Enter', ctrlKey: true })).toBe(true)
    expect(alConsultar).toHaveBeenCalledTimes(1)
  })

  it('Enter con el campo vacío no consulta ni envía', () => {
    const { alConsultar } = dibujar(1)
    const campo = screen.getByLabelText('Enlace de la subasta, VIN o lote')
    expect(fireEvent.keyDown(campo, { key: 'Enter' })).toBe(false)
    expect(alConsultar).not.toHaveBeenCalled()
  })
})

describe('PegadoDeSubasta con más de 1', () => {
  it('es el de varias líneas con su tope', () => {
    dibujar(3)
    expect(screen.getByLabelText('Enlaces, VIN o lotes').tagName).toBe('TEXTAREA')
    expect(screen.getByText('Uno por línea, hasta 3.')).toBeTruthy()
  })
})
