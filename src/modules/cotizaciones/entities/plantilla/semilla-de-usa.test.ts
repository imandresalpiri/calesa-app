import { describe, expect, it } from 'vitest'
import type { PlantillaEnCuadricula } from '../cuadricula-de-la-tarjeta'
import {
  CONTEXTO,
  plantillaDeLaSemilla,
  plantillaV1DeLaSemilla,
  sembrada,
} from '../semilla-lectura'
import { convertirPlantilla } from './convertir-plantilla'
import type { Plantilla } from './forma-de-plantilla'
import type { ContextoDeNodos, DefinicionParaPlantilla } from './nodos-de-plantilla'
import { validarPlantilla } from './validar-plantilla'

// La tarjeta sembrada de USA: forma 2, con la leyenda de la transferencia como texto con datos («Comisión giro » y el porcentaje de cada
// cotización). La de planilla_usa es además la conversión de su forma 1 (el fixture `plantillas-v1-de-las-semillas.json`) salvo esa leyenda;
// la de subasta_usa es la que la demo rehízo sobre la cuadrícula. Todo del nivel «todos», como en `convertir-plantilla.test.ts`: con la
// visibilidad compilada de verdad lo prueba la base (`semilla-cotizador.sql` y T2 y T5 de `areas/tarjeta/plantilla-convertir.sql`).
const LEYENDA = 'c_n_transferencia_leyenda'

const conLaLeyenda = (p: PlantillaEnCuadricula, contenido: unknown) => ({
  ...p,
  celdas: p.celdas.map((c) => (c.id === LEYENDA ? { ...c, contenido } : c)),
})

function contextoDe(clave: 'subasta_usa' | 'planilla_usa'): ContextoDeNodos {
  const s = sembrada(clave)
  const definicion = s.definicion as DefinicionParaPlantilla
  return {
    definicion,
    diseno: s.diseno as ContextoDeNodos['diseno'],
    visibilidad: Object.fromEntries((definicion.nodos ?? []).map((n) => [n.id, { ver: 'todos' }])),
  }
}

describe.each(['subasta_usa', 'planilla_usa'] as const)('la tarjeta sembrada de %s', (clave) => {
  const contexto = contextoDe(clave)
  const tarjeta = plantillaDeLaSemilla(clave) as PlantillaEnCuadricula

  it('es forma 2, cabe en los 24 KiB y valida contra su fórmula', () => {
    expect(tarjeta.forma).toBe(2)
    const r = validarPlantilla(tarjeta, { ...contexto, tonos: CONTEXTO.tonos })
    expect(r.ok ? 'válida' : `${r.error.regla}@${r.error.donde}`).toBe('válida')
  })

  it('lleva «Comisión giro » y el porcentaje de la transferencia en la leyenda', () => {
    expect(tarjeta.celdas.find((c) => c.id === LEYENDA)?.contenido).toEqual({
      tipo: 'texto',
      partes: ['Comisión giro ', { tipo: 'dato', nodo: 'transferencia', mostrar: 'porcentaje' }],
    })
  })
})

describe('la tarjeta sembrada de planilla_usa', () => {
  it('es su forma 1 convertida, salvo la leyenda, que allí es la descripción de la transferencia', () => {
    const tarjeta = plantillaDeLaSemilla('planilla_usa') as PlantillaEnCuadricula
    const convertida = convertirPlantilla(
      plantillaV1DeLaSemilla('planilla_usa') as Plantilla,
      contextoDe('planilla_usa'),
      CONTEXTO.tonos,
    )
    const original = convertida.celdas.find((c) => c.id === LEYENDA)?.contenido
    expect(original).toEqual({ tipo: 'dato', nodo: 'transferencia', mostrar: 'descripcion' })
    expect(conLaLeyenda(tarjeta, original)).toEqual(convertida)
  })
})
