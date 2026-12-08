import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { LecturaAlMontar } from '@/shared/ui/use-lectura-al-montar'
import type { LogoParaElegir } from '../../../../../entities/plantilla/edicion/logo'

const ORIGEN = '11111111-1111-4111-8111-111111111111'
const ROSA = '0f8b2c4e-1a2b-4c3d-8e9f-0a1b2c3d4e5f'
const LOGOS: LogoParaElegir[] = [
  { id: 'principal', nombre: 'Principal', url: 'https://x/principal.png' },
  { id: 'oscuro', nombre: 'Para fondo oscuro', url: null },
  { id: ROSA, nombre: 'Rosa', url: 'https://x/rosa.png' },
]

const h = vi.hoisted(() => ({
  lectura: { estado: 'leyendo' } as LecturaAlMontar<LogoParaElegir[]>,
  reintentar: vi.fn(),
}))
vi.mock('../../../hooks/use-logos-para-elegir', () => ({
  useLogosParaElegir: () => ({ lectura: h.lectura, reintentar: h.reintentar }),
}))

const { CampoDelLogo } = await import('./campo-del-logo')

const dibujar = (variante?: string, alCambiar = vi.fn()) =>
  render(
    <CampoDelLogo
      logos={{ origenId: ORIGEN, propias: 3 }}
      variante={variante}
      alCambiar={alCambiar}
    />,
  )

beforeEach(() => {
  h.lectura = { estado: 'leyendo' }
  h.reintentar.mockClear()
})
afterEach(cleanup)

describe('<CampoDelLogo>', () => {
  it('mientras lee, una miniatura punteada por opción (las dos fijas y las propias de la página)', () => {
    h.lectura = { estado: 'leyendo' }
    const { container } = dibujar()
    expect(screen.getByText('Leyendo los logos…')).toBeTruthy()
    expect(container.querySelectorAll('[data-logos-leyendo] > [aria-hidden]')).toHaveLength(5)
  })

  it('si no se leen, lo dice con «Reintentar»', () => {
    h.lectura = { estado: 'fallo', error: { codigo: 'inesperado', mensaje: 'x' } }
    dibujar()
    expect(screen.getByText('No se pudieron leer los logos.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(h.reintentar).toHaveBeenCalled()
  })

  it('un grupo de radios «Cuál logo» con su nombre; la oscura sin archivo, apagada con su motivo', () => {
    h.lectura = { estado: 'leido', dato: LOGOS }
    dibujar()
    const grupo = screen.getByRole('radiogroup', { name: 'Cuál logo' })
    const radios = [...grupo.querySelectorAll<HTMLInputElement>('input[type="radio"]')]
    expect(radios.map((r) => r.value)).toEqual(['principal', 'oscuro', ROSA])
    expect(screen.getByRole('radio', { name: 'Principal' })).toHaveProperty('checked', true)
    const oscura = screen.getByRole('radio', { name: /Para fondo oscuro/ })
    expect(oscura).toHaveProperty('disabled', true)
    expect(oscura.getAttribute('aria-describedby')).toBeTruthy()
    expect(screen.getByText('Sin logo para fondo oscuro: súbelo en Empresa.')).toBeTruthy()
  })

  it('elegir una propia deja la celda con su variante; la Principal, sin ella', () => {
    h.lectura = { estado: 'leido', dato: LOGOS }
    const alCambiar = vi.fn()
    dibujar(undefined, alCambiar)
    fireEvent.click(screen.getByRole('radio', { name: 'Rosa' }))
    expect(alCambiar).toHaveBeenLastCalledWith({ tipo: 'logo', variante: ROSA })
    cleanup()
    dibujar(ROSA, alCambiar)
    fireEvent.click(screen.getByRole('radio', { name: 'Principal' }))
    expect(alCambiar).toHaveBeenLastCalledWith({ tipo: 'logo' })
  })

  it('la variante de la celda que ya no está: lo dice y ninguna va marcada', () => {
    h.lectura = { estado: 'leido', dato: LOGOS }
    dibujar('3f8b2c4e-1a2b-4c3d-8e9f-0a1b2c3d4e5f')
    expect(screen.getByText('El logo elegido ya no existe: va el principal.')).toBeTruthy()
    expect(screen.queryByRole('radio', { checked: true })).toBeNull()
  })
})
