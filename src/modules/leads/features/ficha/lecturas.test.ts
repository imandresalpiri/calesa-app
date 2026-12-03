import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('server-only', () => ({}))

const leerFicha = vi.fn()
const leerFichaPorTrabajo = vi.fn()
const leerLayoutDeLeads = vi.fn()
const leerCatalogosDeLead = vi.fn()
const leerEtiquetas = vi.fn()
const leerCartera = vi.fn()

vi.mock('../../composicion', () => ({
  leerFicha,
  leerFichaPorTrabajo,
  leerLayoutDeLeads,
  leerCatalogosDeLead,
  leerEtiquetas,
  leerCartera,
}))

const { leerFichaDeLead, leerFichaDelClientePorTrabajo } = await import('./lecturas')

const ID = '4a1f5b0e-6f0a-4f6e-9a55-1b6e2a1f0c11'
const ok = <T>(data: T) => ({ ok: true as const, data })
const error = { ok: false as const, error: { codigo: 'inesperado' as const, mensaje: 'Falló.' } }

describe('leerFichaDeLead', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    leerLayoutDeLeads.mockResolvedValue(ok([]))
    leerCatalogosDeLead.mockResolvedValue(ok({ origenes: [], tipos: [] }))
    leerEtiquetas.mockResolvedValue(ok([]))
    leerCartera.mockResolvedValue(ok([]))
  })

  it('abrir la ficha son exactamente cinco lecturas, en paralelo', async () => {
    leerFicha.mockResolvedValue(ok({ id: ID }))
    await leerFichaDeLead(ID)
    expect(leerFicha).toHaveBeenCalledTimes(1)
    expect(leerFicha).toHaveBeenCalledWith(ID)
    expect(leerLayoutDeLeads).toHaveBeenCalledTimes(1)
    // Los orígenes y los tipos de lead, en UN solo pedido: nombrarlos no suma lecturas a la ficha.
    expect(leerCatalogosDeLead).toHaveBeenCalledTimes(1)
    expect(leerEtiquetas).toHaveBeenCalledTimes(1)
    expect(leerCartera).toHaveBeenCalledWith(ID)
  })

  it('devuelve la ficha con los campos activos, el origen y el tipo de este lead, las etiquetas de quien mira y quién lo tiene', async () => {
    const ficha = { id: ID, origenId: 'o', tipoLeadId: 't' }
    leerFicha.mockResolvedValue(ok(ficha))
    leerLayoutDeLeads.mockResolvedValue(
      ok([
        { clave: 'ciudad', activo: true },
        { clave: 'cedula', activo: false },
      ]),
    )
    leerCatalogosDeLead.mockResolvedValue(
      ok({
        origenes: [
          { id: 'o', nombre: 'Facebook', activo: false },
          { id: 'otro', nombre: 'Web', activo: true },
        ],
        tipos: [
          { id: 't', nombre: 'Prospecto' },
          { id: 'otro', nombre: 'Cliente' },
        ],
      }),
    )
    leerEtiquetas.mockResolvedValue(ok([{ id: 'e' }]))
    leerCartera.mockResolvedValue(ok([{ usuarioId: 'u' }]))
    const resultado = await leerFichaDeLead(ID)
    // Nada de los catálogos enteros ni del layout apagado: «Datos» recibe lo que dibuja, y el panel de edición lee el resto al abrirse.
    expect(resultado).toEqual(
      ok({
        ficha,
        campos: [{ clave: 'ciudad', activo: true }],
        origen: { nombre: 'Facebook', activo: false, icono: null },
        tipo: { id: 't', nombre: 'Prospecto' },
        etiquetas: [{ id: 'e' }],
        cartera: [{ usuarioId: 'u' }],
      }),
    )
  })

  it('un lead que no se ve es null, sin distinguir por qué', async () => {
    leerFicha.mockResolvedValue(ok(null))
    expect(await leerFichaDeLead(ID)).toEqual(ok(null))
  })

  it('el error de cualquiera de las lecturas sube como error', async () => {
    leerFicha.mockResolvedValue(error)
    expect((await leerFichaDeLead(ID)).ok).toBe(false)
    leerFicha.mockResolvedValue(ok({ id: ID }))
    leerLayoutDeLeads.mockResolvedValue(error)
    expect((await leerFichaDeLead(ID)).ok).toBe(false)
    leerLayoutDeLeads.mockResolvedValue(ok([]))
    leerCatalogosDeLead.mockResolvedValue(error)
    expect((await leerFichaDeLead(ID)).ok).toBe(false)
    leerCatalogosDeLead.mockResolvedValue(ok({ origenes: [], tipos: [] }))
    leerEtiquetas.mockResolvedValue(error)
    expect((await leerFichaDeLead(ID)).ok).toBe(false)
  })
})

describe('leerFichaDelClientePorTrabajo', () => {
  const cliente = { estado: 'lead', id: ID, origenId: 'o', tipoLeadId: 't' }
  beforeEach(() => {
    vi.resetAllMocks()
    leerLayoutDeLeads.mockResolvedValue(
      ok([
        { clave: 'ciudad', activo: true },
        { clave: 'cedula', activo: false },
      ]),
    )
    leerCatalogosDeLead.mockResolvedValue(
      ok({ origenes: [{ id: 'o', nombre: 'Web', activo: true }], tipos: [{ id: 't' }] }),
    )
  })

  it('son tres lecturas: ni la ficha normal, ni las etiquetas, ni la cartera', async () => {
    leerFichaPorTrabajo.mockResolvedValue(ok(cliente))
    expect(await leerFichaDelClientePorTrabajo(ID)).toEqual(
      ok({
        cliente,
        campos: [{ clave: 'ciudad', activo: true }],
        origen: { nombre: 'Web', activo: true, icono: null },
        tipo: { id: 't' },
      }),
    )
    expect(leerFichaPorTrabajo).toHaveBeenCalledWith(ID)
    for (const otra of [leerFicha, leerEtiquetas, leerCartera]) {
      expect(otra).not.toHaveBeenCalled()
    }
  })

  it('sin razón y no disponible son null, sin distinguir', async () => {
    leerFichaPorTrabajo.mockResolvedValue(ok(null))
    expect(await leerFichaDelClientePorTrabajo(ID)).toEqual(ok(null))
    leerFichaPorTrabajo.mockResolvedValue(ok({ estado: 'no_disponible' }))
    expect(await leerFichaDelClientePorTrabajo(ID)).toEqual(ok(null))
  })

  it('el error de cualquiera de las lecturas sube como error', async () => {
    leerFichaPorTrabajo.mockResolvedValue(error)
    expect((await leerFichaDelClientePorTrabajo(ID)).ok).toBe(false)
    leerFichaPorTrabajo.mockResolvedValue(ok(cliente))
    leerCatalogosDeLead.mockResolvedValue(error)
    expect((await leerFichaDelClientePorTrabajo(ID)).ok).toBe(false)
  })
})
