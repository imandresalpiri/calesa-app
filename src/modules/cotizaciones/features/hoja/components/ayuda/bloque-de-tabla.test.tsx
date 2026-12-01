import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CLASE_LIVE } from '@/shared/ui/guion-live'
import type { ContextoDeHoja } from '../../../../entities/binding'
import { ENTRADAS_VACIAS, indiceDeHoja } from '../../../../entities/entradas'
import type { TablaDeAyuda } from '../../../../entities/tabla-de-ayuda'
import type { PropsDeLaEdicionDeLaTabla } from '../huecos'
import { BloqueDeTabla, type BloqueDeTablaEnLaHoja } from './bloque-de-tabla'
import { ContextoDeLaEdicionDeLaTabla } from './hueco-de-la-edicion'

const { leerTablaDeAyuda, refresh } = vi.hoisted(() => ({
  leerTablaDeAyuda: vi.fn(),
  refresh: vi.fn(),
}))
vi.mock('../../../../composicion.client', () => ({ leerTablaDeAyuda }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }))

const ORIGEN = '00000000-0000-4000-8000-0000000000bb'
const TABLA_ID = '00000000-0000-4000-8000-0000000000aa'
const TABLA: TablaDeAyuda = {
  clave: 'impuestos',
  nombre: 'Impuestos por tipo',
  columnas: [{ clave: 'iva', etiqueta: 'IVA', tipo: 'numero' }],
  filas: [{ iva: 0.12 }],
  hayMas: false,
}
const CONTEXTO: ContextoDeHoja = {
  indice: indiceDeHoja([]),
  entradas: ENTRADAS_VACIAS,
  respuesta: null,
  origenId: ORIGEN,
}
const bloque = (id: string | null, indiceEnElLive: number | null): BloqueDeTablaEnLaHoja => ({
  tipo: 'tabla',
  tabla: 'impuestos',
  columnas: null,
  resaltar: false,
  casa: null,
  id,
  indiceEnElLive,
})

// El hueco de prueba: dice qué recibió y publica con las fórmulas que se le piden.
function EdicionDePrueba({ tabla, rotulo, alPublicada }: PropsDeLaEdicionDeLaTabla) {
  return (
    <div>
      <p>
        Editando {tabla.nombre} desde {rotulo}
      </p>
      <button
        type="button"
        onClick={() => {
          alPublicada({ version: 2, formulas: [{ origenId: ORIGEN }] })
        }}
      >
        Publicar con este origen
      </button>
      <button
        type="button"
        onClick={() => {
          alPublicada({ version: 2, formulas: [] })
        }}
      >
        Publicar sin este origen
      </button>
    </div>
  )
}

let vuelta = 0
const montar = (
  id: string | null,
  { conHueco, indiceEnElLive = null }: { conHueco: boolean; indiceEnElLive?: number | null },
) => {
  const lectura = {
    tipo: 'abierta' as const,
    origenId: ORIGEN,
    abierta: `a.${String(vuelta)}`,
    vehiculoId: null,
  }
  const contenido = (
    <BloqueDeTabla
      bloque={bloque(id, indiceEnElLive)}
      nodo="iva"
      lectura={lectura}
      dinero={null}
      contexto={CONTEXTO}
      rotulo="IVA %"
      alElegir={undefined}
    />
  )
  render(
    conHueco ? (
      <ContextoDeLaEdicionDeLaTabla value={EdicionDePrueba}>
        {contenido}
      </ContextoDeLaEdicionDeLaTabla>
    ) : (
      contenido
    ),
  )
}

beforeEach(() => {
  vuelta += 1
  leerTablaDeAyuda.mockReset()
  leerTablaDeAyuda.mockResolvedValue({ ok: true, data: TABLA })
  refresh.mockReset()
})
afterEach(() => {
  cleanup()
  document.documentElement.classList.remove(CLASE_LIVE)
})

describe('BloqueDeTabla: la edición desde la ayuda', () => {
  it('con el hueco y el id de la tabla viva, la edita ahí mismo con el rótulo de la celda', async () => {
    montar(TABLA_ID, { conHueco: true })
    expect(await screen.findByText('Editando Impuestos por tipo desde IVA %')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Editar en la configuración' })).toBeNull()
  })

  it('publicada con una versión nueva para este origen, la página se vuelve a pedir; si no, la tabla se lee otra vez', async () => {
    montar(TABLA_ID, { conHueco: true })
    fireEvent.click(await screen.findByRole('button', { name: 'Publicar con este origen' }))
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(leerTablaDeAyuda).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: 'Publicar sin este origen' }))
    await waitFor(() => {
      expect(leerTablaDeAyuda).toHaveBeenCalledTimes(2)
    })
    expect(refresh).toHaveBeenCalledTimes(1)
  })

  it('sin el hueco (una guardada), a quien configura sólo el camino a la configuración', async () => {
    montar(TABLA_ID, { conHueco: false })
    const enlace = await screen.findByRole('link', { name: 'Editar en la configuración' })
    expect(enlace).toHaveAttribute(
      'href',
      `/configuracion/origenes/${ORIGEN}/planilla?panel=tablas&tabla=${TABLA_ID}`,
    )
  })

  it('con el Modo Live se edita igual ahí mismo: los números se ven', async () => {
    document.documentElement.classList.add(CLASE_LIVE)
    montar(TABLA_ID, { conHueco: true })
    expect(await screen.findByText('Editando Impuestos por tipo desde IVA %')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Editar en la configuración' })).toBeNull()
  })

  it('sin el id (quien no configura), ni edición ni enlace', async () => {
    montar(null, { conHueco: true })
    expect(
      await screen.findByRole('region', { name: 'Tabla Impuestos por tipo' }),
    ).toBeInTheDocument()
    expect(screen.queryByText(/Editando/)).toBeNull()
    expect(screen.queryByRole('link')).toBeNull()
  })
})

// Con el Live encendido el servidor manda el lugar del bloque y nunca el id (docs/GLOSARIO.md › «Ayuda en el Live»).
describe('BloqueDeTabla en el Live', () => {
  it('pide la tabla con la celda y el lugar del bloque, y la titula con el nombre que devuelve la base (el título del Live)', async () => {
    leerTablaDeAyuda.mockResolvedValue({ ok: true, data: { ...TABLA, nombre: 'Impuestos' } })
    montar(null, { conHueco: true, indiceEnElLive: 2 })
    expect(await screen.findByRole('region', { name: 'Tabla Impuestos' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Impuestos' })).toBeInTheDocument()
    expect(leerTablaDeAyuda).toHaveBeenCalledWith(
      expect.objectContaining({ tabla: 'impuestos', enElLive: { nodo: 'iva', indice: 2 } }),
    )
  })

  it('si la base no deja ninguna columna, el bloque no dibuja nada: ni el título', async () => {
    leerTablaDeAyuda.mockResolvedValue({ ok: true, data: { ...TABLA, columnas: [], filas: [] } })
    montar(null, { conHueco: true, indiceEnElLive: 0 })
    expect(screen.getByLabelText('Cargando la tabla')).toBeInTheDocument()
    await waitFor(() => {
      expect(screen.queryByLabelText('Cargando la tabla')).toBeNull()
    })
    expect(screen.queryByRole('heading')).toBeNull()
    expect(screen.queryByText('Esta tabla no tiene filas.')).toBeNull()
  })

  it('fuera del Live, la misma tabla sin columnas se titula y dice que no tiene filas', async () => {
    leerTablaDeAyuda.mockResolvedValue({ ok: true, data: { ...TABLA, columnas: [], filas: [] } })
    montar(null, { conHueco: true })
    expect(await screen.findByText('Esta tabla no tiene filas.')).toBeInTheDocument()
    expect(leerTablaDeAyuda).toHaveBeenCalledWith(
      expect.not.objectContaining({ enElLive: expect.anything() as unknown }),
    )
  })
})
