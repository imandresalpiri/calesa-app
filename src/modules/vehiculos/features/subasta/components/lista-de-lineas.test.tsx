import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Linea } from '../lineas'
import { ListaDeLineas } from './lista-de-lineas'

afterEach(() => {
  cleanup()
})

const FICHA = {
  consulta: '00000000-0000-0000-0000-0000000000c1',
  data: { lot_number: '58540656' },
  url: null,
}
const LISTA: Linea = {
  clave: '0',
  texto: '58540656',
  entrada: { tipo: 'lote', valor: '58540656' },
  estado: {
    tipo: 'lista',
    ficha: FICHA,
    datos: { columnas: { titulo: 'Toyota Corolla' }, atributos: {}, sinCoincidencia: [] },
  },
}
const FALLIDA: Linea = {
  clave: '1',
  texto: '12345678',
  entrada: { tipo: 'lote', valor: '12345678' },
  estado: { tipo: 'fallida', codigo: 'no_encontrado', mensaje: 'apibara no encontró ese lote.' },
}

function dibujar(lineas: Linea[], conRevisar: boolean) {
  return render(
    <ListaDeLineas
      lineas={lineas}
      conRevisar={conRevisar}
      usada={null}
      ocupado={false}
      puedeConfigurar={false}
      guardando={null}
      alUsar={vi.fn()}
      alReintentar={vi.fn()}
      alSeguirAMano={vi.fn()}
      alGuardarListas={vi.fn()}
    />,
  )
}

describe('ListaDeLineas sin «Revisar y guardar» (1 enlace por alta)', () => {
  it('una línea traída no se dibuja: ya está en el formulario', () => {
    const { container } = dibujar([LISTA], false)
    expect(container.querySelector('ul')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Revisar y guardar' })).toBeNull()
  })

  it('una fallida sí, con «Seguir a mano»', () => {
    dibujar([FALLIDA], false)
    expect(screen.getByRole('list', { name: 'Resultado por línea' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Seguir a mano' })).toBeTruthy()
  })
})

describe('ListaDeLineas con «Revisar y guardar»', () => {
  it('ofrece revisar cada traída', () => {
    dibujar([LISTA, FALLIDA], true)
    expect(screen.getByRole('button', { name: 'Revisar y guardar' })).toBeTruthy()
    expect(screen.getByText('Toyota Corolla')).toBeTruthy()
  })
})
