import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ResultadoDeEncima } from '../../../../entities/resultado-de-encima'
import type { EncimaParaCompartir } from '../../../../entities/tarjeta/compartir/encima-para-compartir'

const { cotizar, abrirLaQueYaHay, estado, opciones } = vi.hoisted(() => ({
  cotizar: vi.fn(),
  abrirLaQueYaHay: vi.fn(),
  estado: { enviando: false, resultado: null as unknown },
  opciones: { ultimas: null as unknown },
}))
vi.mock('../../../encima/hooks/use-cotizar-encima', () => ({
  useCotizarEncima: (o: unknown) => {
    opciones.ultimas = o
    return {
      enviando: estado.enviando,
      resultado: estado.resultado as ResultadoDeEncima | null,
      cotizar,
      recargar: vi.fn(),
      abrir: abrirLaQueYaHay,
    }
  },
}))

import { ContextoDeLosCambios } from '../../../hoja/components/menu-de-la-guardada/contexto'
import { useBotonDeCotizarEncima } from './boton-de-cotizar-encima'

const ESTA = '00000000-0000-4000-8000-0000000000a1'
const HERMANA = '00000000-0000-4000-8000-0000000000a2'
const NUEVA = '00000000-0000-4000-8000-0000000000b1'
const MAS = 'Crear nueva cotización encima de esta'
const CREAR: EncimaParaCompartir = { tipo: 'crear', enPar: null }

function Pie(props: { encima: EncimaParaCompartir | null; live?: boolean; enLinea?: boolean }) {
  const mas = useBotonDeCotizarEncima({
    encima: props.encima,
    cotizacionId: ESTA,
    live: props.live ?? false,
    enLinea: props.enLinea ?? true,
    idDelRenglon: 'renglon',
  })
  return (
    <>
      {mas?.boton}
      <p id="renglon">{mas?.error ?? mas?.motivo}</p>
    </>
  )
}

const pintar = (props: Parameters<typeof Pie>[0], hayCambios = false) =>
  render(
    <ContextoDeLosCambios value={hayCambios}>
      <Pie {...props} />
    </ContextoDeLosCambios>,
  )
const mas = () => screen.getByRole('button', { name: MAS })
const renglon = () => document.getElementById('renglon')?.textContent

afterEach(() => {
  cleanup()
  cotizar.mockReset()
  abrirLaQueYaHay.mockReset()
  estado.enviando = false
  estado.resultado = null
})

describe('useBotonDeCotizarEncima', () => {
  it('encendido: el nombre y el título exactos; tocarlo cotiza encima de ésta y, con una hermana, del par', () => {
    pintar({ encima: CREAR })
    expect(mas().getAttribute('title')).toBe(MAS)
    expect(mas().getAttribute('aria-disabled')).toBeNull()
    expect(mas().getAttribute('aria-describedby')).toBeNull()
    fireEvent.click(mas())
    expect(cotizar).toHaveBeenCalledTimes(1)
    expect(opciones.ultimas).toEqual({ anterior: ESTA, enPar: null, abrirLaQueYaHay: true })
    cleanup()
    const enPar = { anteriores: [HERMANA, ESTA] as [string, string], cual: 1 as const }
    pintar({ encima: { tipo: 'crear', enPar } })
    expect(opciones.ultimas).toEqual({ anterior: ESTA, enPar, abrirLaQueYaHay: true })
  })

  it('apagado con su motivo en el título y en el renglón; tocarlo no hace nada', () => {
    pintar({ encima: { tipo: 'sin_permiso' } })
    expect(mas().getAttribute('aria-disabled')).toBe('true')
    expect(mas().getAttribute('title')).toBe(
      'Crear nueva cotización encima de esta. No puedes cotizar encima de esta cotización.',
    )
    expect(mas().getAttribute('aria-describedby')).toBe('renglon')
    expect(renglon()).toBe('No puedes cotizar encima de esta cotización.')
    expect(mas().classList.contains('opacity-50')).toBe(true)
    fireEvent.click(mas())
    expect(cotizar).not.toHaveBeenCalled()
  })

  it('con cambios sin guardar en la guardada espera, también para abrir la que ya hay', () => {
    pintar({ encima: { tipo: 'abrir', id: NUEVA } }, true)
    expect(renglon()).toBe(
      'Guarda o descarta tus cambios antes de cotizar encima: la versión nueva lleva lo guardado.',
    )
    fireEvent.click(mas())
    expect(abrirLaQueYaHay).not.toHaveBeenCalled()
  })

  it('con una versión nueva que se ve, la abre sin preguntar a la base', () => {
    pintar({ encima: { tipo: 'abrir', id: NUEVA } })
    fireEvent.click(mas())
    expect(abrirLaQueYaHay).toHaveBeenCalledWith(NUEVA)
    expect(cotizar).not.toHaveBeenCalled()
  })

  it('mientras trabaja: ocupado, apagado y con el ícono que gira', () => {
    estado.enviando = true
    pintar({ encima: CREAR })
    expect(mas().getAttribute('aria-busy')).toBe('true')
    expect(mas().getAttribute('aria-disabled')).toBe('true')
    expect(mas().querySelector('.motion-safe\\:animate-spin')).not.toBeNull()
    expect(mas().classList.contains('opacity-50')).toBe(false)
  })

  it('lo que dijo la base va en el renglón, con «Reintentar» si volver a tocar puede salir', () => {
    estado.resultado = { tipo: 'perdida' }
    pintar({ encima: CREAR })
    expect(renglon()).toContain(
      'No se pudo cotizar encima. Revisa tu conexión y vuelve a intentar.',
    )
    expect(mas().getAttribute('aria-describedby')).toBe('renglon')
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(cotizar).toHaveBeenCalledTimes(1)
    cleanup()
    estado.resultado = { tipo: 'sin_acceso' }
    pintar({ encima: CREAR })
    expect(renglon()).toBe('Esta cotización ya no está disponible.')
    expect(screen.queryByRole('button', { name: 'Reintentar' })).toBeNull()
  })

  it('no se dibuja con el Modo Live ni sin cotización', () => {
    pintar({ encima: CREAR, live: true })
    expect(screen.queryByRole('button', { name: MAS })).toBeNull()
    cleanup()
    pintar({ encima: null })
    expect(screen.queryByRole('button', { name: MAS })).toBeNull()
  })
})
