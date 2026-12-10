import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ListaDeLogos, VarianteDelLogo } from '../../../entities/logos'
import { MOTIVO_MENU_SIN_LOGO } from '../../../entities/motivos'
import { ModalDelMenuLateral } from './modal-del-menu-lateral'

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }))
vi.mock('../actions/guardar-menu-lateral', () => ({ guardarMenuLateral: vi.fn() }))
// Las direcciones públicas sin el entorno: la ruta tal cual.
vi.mock('@/shared/lib/almacen', () => ({
  urlPublica: (_bucket: string, ruta: string) => `/marca/${ruta}`,
  urlPublicaONull: (_bucket: string, ruta: string | null | undefined) =>
    ruta ? `/marca/${ruta}` : null,
}))

const VARIANTE = '0b6f6c1e-3a1d-4c55-9f43-2f6a4c1c9e10'

const fija = (id: 'principal' | 'oscuro', ruta: string | null): VarianteDelLogo => ({
  id,
  nombre: id === 'principal' ? 'Principal' : 'Para fondo oscuro',
  ruta,
  tipo: ruta ? 'png' : null,
  ancho: null,
  alto: null,
  actualizadoEn: null,
  uso: id,
})
const lista = (...variantes: VarianteDelLogo[]): ListaDeLogos => ({ tope: 12, variantes })

afterEach(cleanup)

function modal(logos: ListaDeLogos, logo: string | null = null) {
  render(
    <ModalDelMenuLateral
      abierto
      alCerrar={vi.fn()}
      nombre="Importadora Andina"
      logo={logo}
      mostrar="logo_y_nombre"
      logos={logos}
      actualizadoEn="2026-12-10T10:00:00+00:00"
    />,
  )
}

describe('ModalDelMenuLateral', () => {
  it('sin logos con archivo: «Logo» apagado con el motivo y sólo «Sólo el nombre» se elige', () => {
    modal(lista(fija('principal', null), fija('oscuro', null)))
    expect(screen.getByText(MOTIVO_MENU_SIN_LOGO)).toBeTruthy()
    expect(screen.queryAllByRole('radio', { name: /Principal|Para fondo oscuro/ })).toHaveLength(0)
    expect(screen.getByRole('radio', { name: 'Logo y nombre' })).toHaveProperty('disabled', true)
    expect(screen.getByRole('radio', { name: 'Sólo el logo' })).toHaveProperty('disabled', true)
    const soloElNombre = screen.getByRole('radio', { name: 'Sólo el nombre' })
    expect(soloElNombre).toHaveProperty('disabled', false)
    fireEvent.click(soloElNombre)
    expect(soloElNombre).toHaveProperty('checked', true)
  })

  it('con logos: los que tienen archivo, el guardado elegido; uno que ya no está, el Principal', () => {
    const conMonocromo = lista(fija('principal', 'logos/a.png'), fija('oscuro', null), {
      ...fija('principal', 'logos/m.png'),
      id: VARIANTE,
      nombre: 'Monocromo',
      uso: null,
    })
    modal(conMonocromo, VARIANTE)
    expect(screen.queryByText(MOTIVO_MENU_SIN_LOGO)).toBeNull()
    expect(screen.queryByRole('radio', { name: /Para fondo oscuro/ })).toBeNull()
    expect(screen.getByRole('radio', { name: /Monocromo/ })).toHaveProperty('checked', true)
    cleanup()
    modal(conMonocromo, '7c6f6c1e-3a1d-4c55-9f43-2f6a4c1c9e10')
    expect(screen.getByRole('radio', { name: /Principal/ })).toHaveProperty('checked', true)
  })
})
