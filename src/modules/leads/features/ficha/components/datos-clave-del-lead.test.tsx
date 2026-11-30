import { cleanup, render, screen } from '@testing-library/react'
import { NuqsTestingAdapter } from 'nuqs/adapters/testing'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { CampoDeLead } from '../../../entities/campo'
import type { LeadDeFicha } from '../../../entities/ficha'
import { DatosClaveDelLead } from './datos-clave-del-lead'

// La tabla de países no llega en jsdom: el país del teléfono se prueba en `datos-clave-del-lead.test.ts` y en el e2e.
vi.mock('../../telefono/hooks/use-paises', () => ({ usePaises: () => null }))

afterEach(cleanup)

const ficha = {
  id: 'l-1',
  nombre: 'Ana Prieto',
  creadoEn: '2026-11-10T14:00:00Z',
  telefono: '59170000004',
  telefonoCc: '591',
  telefonos: [],
  atributos: { pais: 'Perú', notas: 'Quiere un sedán\nrojo', edad: 31 },
  enCartera: true,
  datosPrincipales: ['tipo', 'origen', 'pais', 'telefono'],
} as unknown as LeadDeFicha

const campo = (clave: string, etiqueta: string, extra: Partial<CampoDeLead> = {}) =>
  ({
    clave,
    etiqueta,
    tipo: 'texto',
    grupo: null,
    activo: true,
    soloCartera: false,
    ...extra,
  }) as unknown as CampoDeLead

const CAMPOS = [
  campo('pais', 'País', { grupo: 'Ubicación' }),
  campo('notas', 'Notas', { tipo: 'texto_largo' }),
  campo('edad', 'Edad', { tipo: 'numero' }),
  campo('documento', 'Documento', { soloCartera: true }),
]

function montar(props: Partial<Parameters<typeof DatosClaveDelLead>[0]> = {}) {
  return render(
    <NuqsTestingAdapter>
      <DatosClaveDelLead
        ficha={ficha}
        campos={CAMPOS}
        origen={{ nombre: 'Facebook', activo: true, icono: null }}
        tipo={null}
        edicion="lead"
        dueno={null}
        {...props}
      />
    </NuqsTestingAdapter>,
  )
}

const etiquetas = (container: HTMLElement) =>
  [...container.querySelectorAll('dt')].map((dt) => dt.textContent)

const conPrincipales = (datosPrincipales: string[], resto: Partial<LeadDeFicha> = {}) =>
  ({ ...ficha, datosPrincipales, ...resto }) as LeadDeFicha

describe('DatosClaveDelLead: el orden', () => {
  it('se lee «Facebook (inactivo)» de corrido: el espacio es texto y no sólo el hueco entre cajas', () => {
    const { container } = montar({
      origen: { nombre: 'Facebook', activo: false, icono: 'compartir' },
    })
    expect(container.textContent).toContain('Facebook (inactivo)')
  })

  it('las notas primero, a lo ancho y hasta seis líneas; después los cuatro de fábrica; los grupos no van a la vista', () => {
    const { container } = montar()
    expect(screen.getByRole('heading', { level: 2, name: 'Datos' })).toBeTruthy()
    expect(etiquetas(container)).toEqual([
      'Notas',
      'Tipo',
      'Origen del lead',
      'País',
      'Teléfono principal',
    ])
    expect(container.textContent).toContain('Perú')
    const notas = screen.getByText(/Quiere un sedán/).closest('[data-dato="notas"]')
    expect(notas?.className).toContain('col-span-full')
    expect(notas?.querySelector('dd')?.className).toContain('line-clamp-6')
    expect(screen.queryByRole('heading', { level: 3 })).toBeNull()
    expect(container.textContent).not.toContain('Completo solo para su cartera.')
  })

  it('sin datos principales, sólo las notas y «Ver más»', () => {
    const { container } = montar({ ficha: conPrincipales([]) })
    expect(etiquetas(container)).toEqual(['Notas'])
    expect(screen.getByRole('button', { name: 'Ver más' })).toBeTruthy()
  })

  it('los elegidos van en su orden, también un campo del layout con su valor', () => {
    const { container } = montar({ ficha: conPrincipales(['edad', 'pais', 'telefono']) })
    expect(etiquetas(container)).toEqual(['Notas', 'Edad', 'País', 'Teléfono principal'])
    expect(container.textContent).toContain('31')
  })

  it('un campo borrado o apagado no se dibuja ni se reemplaza', () => {
    const { container } = montar({
      ficha: conPrincipales(['borrado', 'tipo']),
      campos: [...CAMPOS, campo('apagado', 'Apagado', { activo: false })],
    })
    expect(etiquetas(container)).toEqual(['Notas', 'Tipo'])
  })
})

describe('DatosClaveDelLead: los botones, las notas y lo privado', () => {
  it('«Ver más» y el ⓘ abren un diálogo; el ⓘ se llama «Información del lead»', () => {
    montar()
    expect(screen.getByRole('button', { name: 'Ver más' }).getAttribute('aria-haspopup')).toBe(
      'dialog',
    )
    const info = screen.getByRole('button', { name: 'Información del lead' })
    expect(info.getAttribute('aria-haspopup')).toBe('dialog')
    expect(info.getAttribute('title')).toBe('Información del lead')
  })

  it('sin campo «Notas» no se dibuja; vacías dicen «Sin notas» y ofrecen «Agregar notas» sólo a quien edita el lead', () => {
    const { container, unmount } = montar({ campos: [CAMPOS[0] as CampoDeLead] })
    expect(container.textContent).not.toContain('Notas')
    unmount()
    const sinNotas = conPrincipales([], { atributos: { pais: 'Perú' } })
    const vacia = montar({ ficha: sinNotas })
    expect(screen.getByText('Sin notas')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Agregar notas' })).toBeTruthy()
    vacia.unmount()
    montar({ ficha: sinNotas, edicion: 'telefonos' })
    expect(screen.getByText('Sin notas')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Agregar notas' })).toBeNull()
  })

  it('fuera de la cartera: los privados dicen «Solo la cartera» y el teléfono lleva su aviso', () => {
    const { container } = montar({
      campos: [
        campo('pais', 'País', { soloCartera: true }),
        campo('notas', 'Notas', { tipo: 'texto_largo', soloCartera: true }),
        campo('documento', 'Documento', { soloCartera: true }),
      ],
      ficha: conPrincipales(['pais', 'telefono', 'documento'], {
        telefono: '591•••••04',
        atributos: {},
        enCartera: false,
      }),
      edicion: null,
    })
    expect(screen.getAllByText('Solo la cartera')).toHaveLength(3)
    expect(container.textContent).toContain('Completo solo para su cartera.')
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('un campo elegido y vacío dice «—»', () => {
    const { container } = montar({ ficha: conPrincipales(['edad'], { atributos: {} }) })
    const edad = [...container.querySelectorAll('dt')].find((dt) => dt.textContent === 'Edad')
    expect(edad?.nextElementSibling?.textContent).toBe('—')
  })
})
