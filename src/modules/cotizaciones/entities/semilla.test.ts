import { describe, expect, it } from 'vitest'
import {
  CONTEXTO,
  juegoDisenos,
  juegoFormulas,
  formulaDe,
  sembrada,
  SEMILLAS,
  tiposDeCambio,
  type Clave,
} from './semilla-lectura'
import { validarDiseno } from './validar-diseno'

// La semilla del cotizador: `supabase/semillas/cotizador-*.sql`, la configuración de la demo que genera `pnpm semilla:cotizador`.
// Acá, que cada fórmula sembrada sea la del juego (`casos-de-formula.json`; la de subasta_usa, salvo el formato del total), que los diseños
// de planilla_usa y oficina sean los del juego (`casos-de-diseno.json`; el de subasta_usa es el que la demo rehízo) y que todo diseño pase el
// validador con los niveles y los tonos que la base tiene. Las cifras de las capturas y del Excel contra el motor están en `semilla-cifras.test.ts`; la misma
// prueba, contra la base, es `supabase/tests/semilla-cotizador.sql`.

// La fórmula sembrada de subasta_usa sin lo que la demo le cambió: el total con formato USD.
function subastaSinElFormatoDelTotal() {
  const { definicion } = sembrada('subasta_usa')
  const total = definicion.nodos.find((n) => n.id === 'total') as
    Record<string, unknown> | undefined
  expect(total?.['formato']).toBe('usd')
  const { formato: _formato, ...sinFormato } = total ?? {}
  return { ...definicion, nodos: definicion.nodos.map((n) => (n.id === 'total' ? sinFormato : n)) }
}

describe('los tipos de cambio sembrados', () => {
  it('son los de las capturas: oficial 11,68, paralelo 12,20, unificado 12,20 y aduana 11,68 (el único por defecto); paralelo y aduana en la barra', () => {
    expect(tiposDeCambio()).toEqual({
      oficial: { valor: 11.68, defecto: false, barra: false },
      paralelo: { valor: 12.2, defecto: false, barra: true },
      unificado: { valor: 12.2, defecto: false, barra: false },
      aduana: { valor: 11.68, defecto: true, barra: true },
    })
  })

  it('cada tipo de cambio que nombra una fórmula sembrada existe', () => {
    const claves = Object.keys(tiposDeCambio())
    for (const origen of Object.keys(SEMILLAS) as Clave[]) {
      for (const n of sembrada(origen).definicion.nodos) {
        if (n.tipo === 'tipo_cambio') expect(claves, `${origen}: ${n.id}`).toContain(n.clave)
      }
    }
  })
})

describe('cada fórmula sembrada es la del juego', () => {
  it.each(Object.keys(SEMILLAS) as Clave[])(
    '%s: su fórmula, sus constantes y sus tablas, tal cual',
    (clave) => {
      const s = sembrada(clave)
      const caso = juegoFormulas.find((c) => c.nombre === `semilla: ${clave}`)
      expect(caso, `falta el caso «semilla: ${clave}» en casos-de-formula.json`).toBeDefined()
      expect(clave === 'subasta_usa' ? subastaSinElFormatoDelTotal() : s.definicion).toEqual(
        caso?.definicion,
      )
      expect(s.params).toEqual(caso?.params)
    },
  )

  it.each(Object.keys(SEMILLAS) as Clave[])(
    '%s: su diseño valida con los niveles y los tonos de la base',
    (clave) => {
      const v = validarDiseno(formulaDe(clave).definicion, sembrada(clave).diseno, CONTEXTO)
      expect(v.ok ? 'válido' : v.error).toBe('válido')
    },
  )

  it.each(['planilla_usa', 'oficina'] as const)('%s: su diseño es el del juego', (clave) => {
    const caso = juegoDisenos.casos.find((c) => c.nombre.startsWith(`semilla ${clave}: `))
    expect(caso, `falta el diseño «semilla ${clave}: …» en casos-de-diseno.json`).toBeDefined()
    expect(caso?.valida).toBe(true)
    expect(sembrada(clave).diseno).toEqual(caso?.diseno)
  })

  it('subasta_usa es la fórmula de las capturas salvo los tonos de los grupos, el GA (5 %, captura 02) y el formato del total', () => {
    const capturas = juegoDisenos.formulas['capturas']
    const s = sembrada('subasta_usa')
    const { grupos: gs, ...restoDef } = subastaSinElFormatoDelTotal()
    const { grupos: gc, ...restoCap } = capturas?.definicion as typeof s.definicion
    expect(restoDef).toEqual(restoCap)
    expect(gs?.map((g) => g.tono)).toEqual(['verde', 'amarillo', 'naranja'])
    expect(gc?.map((g) => g.tono)).toEqual(['compra', 'logistica', 'aduana'])
    expect({ ...s.params, ga_pct: undefined }).toEqual({ ...capturas?.params, ga_pct: undefined })
    expect(s.params['ga_pct']).toBe(0.05)
    expect(capturas?.params['ga_pct']).toBe(0.1)
  })

  it('planilla_usa es el Excel entero salvo los tonos de los grupos', () => {
    const excel = juegoFormulas.find((c) => c.nombre.startsWith('excel: las cuatro cotizaciones'))
    const s = sembrada('planilla_usa')
    const { grupos: gs, ...restoDef } = s.definicion
    const { grupos: ge, ...restoExcel } = excel?.definicion as typeof s.definicion
    expect(restoDef).toEqual(restoExcel)
    expect(gs?.map((g) => g.tono)).toEqual(['verde', 'amarillo', 'naranja'])
    expect(ge?.map((g) => g.tono)).toEqual(['compra', 'logistica', 'aduana'])
    expect(s.params).toEqual(excel?.params)
  })

  it('«Avanzado» es de quien tiene el nivel «costos» en planilla_usa; en subasta_usa (la demo le quitó el nivel) y en oficina no hay niveles', () => {
    for (const clave of ['subasta_usa', 'planilla_usa', 'oficina'] as const) {
      const secciones = sembrada(clave).diseno.secciones as {
        id: string
        nivel_ver?: string
        nivel_editar?: string
      }[]
      const restringidas = secciones.filter(
        (x) => x.nivel_ver !== undefined || x.nivel_editar !== undefined,
      )
      if (clave !== 'planilla_usa') {
        expect(restringidas).toEqual([])
      } else {
        expect(restringidas.map((x) => [x.id, x.nivel_ver, x.nivel_editar])).toEqual([
          ['cif', 'costos', 'costos'],
          ['impuestos', 'costos', 'costos'],
          ['poliza', 'costos', 'costos'],
        ])
      }
    }
  })

  it('subasta_usa trae los modos Paralelo, Unificado y Aduana; planilla_usa y oficina, ninguno', () => {
    expect(sembrada('subasta_usa').diseno.cabecera.modos.map((m) => m.clave)).toEqual([
      'paralelo',
      'unificado',
      'aduana',
    ])
    expect(sembrada('planilla_usa').diseno.cabecera.modos).toEqual([])
    expect(sembrada('oficina').diseno.cabecera.modos).toEqual([])
  })
})
