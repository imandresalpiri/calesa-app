import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { GuardarLaPlantilla } from '../hooks/use-guardar-la-plantilla'
import { AvisosDelEditor } from './avisos-del-editor'

const guardar = (extra: Partial<GuardarLaPlantilla> = {}): GuardarLaPlantilla =>
  ({
    enviar: vi.fn(),
    enCurso: false,
    entro: false,
    conflicto: null,
    aviso: null,
    porCampo: {},
    enLinea: true,
    esperandoConexion: false,
    recargando: false,
    olvidarCampo: vi.fn(),
    reintentar: vi.fn(),
    recargar: vi.fn(),
    ...extra,
  }) as GuardarLaPlantilla

// Ninguna celda con un logo elegido que ya no está.
const SIN_LOGO_ELEGIDO = { celdasSinSuLogo: [], alIrA: vi.fn() }

afterEach(cleanup)

describe('AvisosDelEditor', () => {
  it('el conflicto va con el mensaje de la base tal cual, el enlace a la misma URL y «Recargar»', () => {
    const recargar = vi.fn()
    render(
      <AvisosDelEditor
        deLaLectura={[]}
        paraPublicar={null}
        hrefVer="?seccion=tarjeta&origen=o"
        logoRoto={false}
        puedeCambiarElLogo={false}
        {...SIN_LOGO_ELEGIDO}
        guardar={guardar({
          conflicto: 'El borrador de esta plantilla cambió hace 2 min, mientras lo editabas.',
          recargar,
        })}
      />,
    )
    expect(
      screen.getByText('El borrador de esta plantilla cambió hace 2 min, mientras lo editabas.'),
    ).toBeTruthy()
    expect(
      screen.getByText(/No se guardó nada. Recargar trae su versión y descarta lo que escribiste./),
    ).toBeTruthy()
    expect(screen.getByRole('link').getAttribute('href')).toBe('?seccion=tarjeta&origen=o')
    screen.getByRole('button', { name: /Recargar/ }).click()
    expect(recargar).toHaveBeenCalled()
  })

  it('en este orden: lo de la lectura, lo que impediría publicar y lo de la action', () => {
    const { container } = render(
      <AvisosDelEditor
        deLaLectura={['Primero', 'Segundo']}
        paraPublicar="La tarjeta no puede mostrar «fees»: no es del nivel «todos»."
        hrefVer="?"
        logoRoto
        puedeCambiarElLogo={false}
        celdasSinSuLogo={['c_logo']}
        alIrA={vi.fn()}
        guardar={guardar({ aviso: 'No se pudo guardar.' })}
      />,
    )
    const textos = [...container.querySelectorAll('[role="status"], [role="alert"]')].map(
      (n) => n.textContent,
    )
    expect(textos).toEqual([
      'Primero',
      'Segundo',
      'Con esto no se podría publicar: La tarjeta no puede mostrar «fees»: no es del nivel «todos».',
      'El logo de la empresa no se pudo dibujar: súbelo de nuevo en Empresa. Para cambiar el logo, pídeselo a quien administra los roles.',
      'El logo elegido ya no existe: va el principal. Ir a la celda',
      'No se pudo guardar.',
    ])
  })

  it('sin conexión, dice que lo escrito sigue ahí y ofrece «Reintentar»', () => {
    render(
      <AvisosDelEditor
        deLaLectura={[]}
        paraPublicar={null}
        hrefVer="?"
        logoRoto={false}
        puedeCambiarElLogo={false}
        {...SIN_LOGO_ELEGIDO}
        guardar={guardar({ esperandoConexion: true })}
      />,
    )
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeTruthy()
  })
})

describe('AvisosDelEditor: los logos', () => {
  it('el logo que no se dibuja, con permiso: «Abrir Empresa» lleva a sus ajustes', () => {
    render(
      <AvisosDelEditor
        deLaLectura={[]}
        paraPublicar={null}
        hrefVer="?"
        logoRoto
        puedeCambiarElLogo
        {...SIN_LOGO_ELEGIDO}
        guardar={guardar()}
      />,
    )
    expect(screen.getByText(/El logo de la empresa no se pudo dibujar/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Abrir Empresa' }).getAttribute('href')).toBe(
      '/configuracion/empresa',
    )
    expect(screen.queryByText(/pídeselo/)).toBeNull()
  })

  it('el logo elegido que ya no existe: «Ir a la celda» elige la primera; sin celdas, no se dice', () => {
    const alIr = vi.fn()
    const { rerender } = render(
      <AvisosDelEditor
        deLaLectura={[]}
        paraPublicar={null}
        hrefVer="?"
        logoRoto={false}
        puedeCambiarElLogo={false}
        celdasSinSuLogo={['c_2', 'c_5']}
        alIrA={alIr}
        guardar={guardar()}
      />,
    )
    expect(screen.getByText('El logo elegido ya no existe: va el principal.')).toBeTruthy()
    screen.getByRole('button', { name: 'Ir a la celda' }).click()
    expect(alIr).toHaveBeenCalledWith('celdas.c_2')
    rerender(
      <AvisosDelEditor
        deLaLectura={[]}
        paraPublicar={null}
        hrefVer="?"
        logoRoto={false}
        puedeCambiarElLogo={false}
        celdasSinSuLogo={[]}
        alIrA={alIr}
        guardar={guardar()}
      />,
    )
    expect(screen.queryByText(/El logo elegido ya no existe/)).toBeNull()
  })
})
