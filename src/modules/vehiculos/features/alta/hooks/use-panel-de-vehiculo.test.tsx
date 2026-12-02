import { act, renderHook, waitFor } from '@testing-library/react'
import { NuqsTestingAdapter, type UrlUpdateEvent } from 'nuqs/adapters/testing'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { probarLaVuelta } from '@/shared/ui/vuelta-del-foco.soporte'
import { usePanelDeVehiculo } from './use-panel-de-vehiculo'

const ID = '2f1c3a4b-5d6e-4f70-8a9b-0c1d2e3f4a5b'

// «Nuevo vehículo» (`?panel=nuevo`) y editar (`?editar=<id>`): tras recargar con el panel abierto, «atrás» devuelve el foco a quien lo abrió (4-49).
probarLaVuelta({
  hook: 'usePanelDeVehiculo',
  usar: usePanelDeVehiculo,
  clave: 'panel',
  cerrada: '',
  aperturas: [
    {
      nombre: 'abrirNuevo',
      abrir: (panel) => {
        panel.abrirNuevo()
      },
      abierta: '?panel=nuevo',
      abierto: (panel) => panel.nuevoAbierto,
    },
  ],
  cerrar: (panel) => {
    panel.cerrar()
  },
})

probarLaVuelta({
  hook: 'usePanelDeVehiculo',
  usar: usePanelDeVehiculo,
  clave: 'editar',
  cerrada: '',
  aperturas: [
    {
      nombre: 'editar',
      abrir: (panel) => {
        panel.editar(ID)
      },
      abierta: `?editar=${ID}`,
      abierto: (panel) => panel.enEdicion === ID,
    },
  ],
  cerrar: (panel) => {
    panel.cerrar()
  },
})

// «Vehículo creado» (`?panel=vehiculo-creado&para=<id>`): lo que sigue a «Crear vehículo», en la misma entrada del historial que el alta.
describe('usePanelDeVehiculo: «Vehículo creado»', () => {
  function montar(url: string) {
    const cambios: UrlUpdateEvent[] = []
    const montado = renderHook(() => usePanelDeVehiculo(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <NuqsTestingAdapter searchParams={url} onUrlUpdate={(c) => cambios.push(c)} hasMemory>
          {children}
        </NuqsTestingAdapter>
      ),
    })
    return { montado, cambios }
  }

  it('`creado` es el id de `para` sólo con su panel y un id', () => {
    expect(montar(`?panel=vehiculo-creado&para=${ID}`).montado.result.current.creado).toBe(ID)
    expect(montar(`?panel=imagenes&para=${ID}`).montado.result.current.creado).toBeNull()
    expect(montar('?panel=vehiculo-creado&para=x').montado.result.current.creado).toBeNull()
  })

  it('abrirCreado reemplaza el alta por «Vehículo creado» en la primera página, yendo al servidor', async () => {
    const { montado, cambios } = montar('?origen=o&cursor=c&panel=nuevo')
    act(() => {
      montado.result.current.abrirCreado(ID)
    })
    await waitFor(() => expect(cambios).toHaveLength(1))
    expect(cambios[0]?.queryString).toBe(`?origen=o&panel=vehiculo-creado&para=${ID}`)
    expect(cambios[0]?.options.history).toBe('replace')
    expect(cambios[0]?.options.shallow).toBe(false)
  })

  it('abrirOtro vuelve al alta en la misma entrada; cerrar quita `panel` y `para`', async () => {
    const { montado, cambios } = montar(`?origen=o&panel=vehiculo-creado&para=${ID}`)
    act(() => {
      montado.result.current.abrirOtro()
    })
    await waitFor(() => expect(cambios).toHaveLength(1))
    expect(cambios[0]?.queryString).toBe('?origen=o&panel=nuevo')
    expect(cambios[0]?.options.history).toBe('replace')
    const otro = montar(`?origen=o&panel=vehiculo-creado&para=${ID}`)
    act(() => {
      otro.montado.result.current.cerrar()
    })
    await waitFor(() => expect(otro.cambios).toHaveLength(1))
    expect(otro.cambios[0]?.queryString).toBe('?origen=o')
  })
})
