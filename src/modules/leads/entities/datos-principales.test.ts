import { describe, expect, it } from 'vitest'
import type { CampoDeLead } from './campo'
import {
  DATOS_FIJOS,
  MOTIVO_DEL_TOPE,
  TOPE_DE_DATOS_PRINCIPALES,
  datosPrincipalesDeLaFicha,
  mismosPrincipales,
  moverPrincipal,
  opcionesDePrincipales,
  principalesVigentes,
  quitarPrincipal,
  sumarPrincipal,
} from './datos-principales'

type Campo = Pick<CampoDeLead, 'clave' | 'etiqueta' | 'activo' | 'tipo' | 'soloCartera'>

const campo = (clave: string, etiqueta: string, extra: Partial<Campo> = {}): Campo => ({
  clave,
  etiqueta,
  activo: true,
  tipo: 'texto',
  soloCartera: false,
  ...extra,
})

const EDAD = campo('edad', 'Edad', { tipo: 'numero' })
const CIUDAD = campo('ciudad', 'Ciudad')
const PAIS = campo('pais', 'País')
const NOTAS = campo('notas', 'Notas', { tipo: 'texto_largo' })
const DOCUMENTO = campo('documento', 'Documento', { soloCartera: true })
const APAGADO = campo('apagado', 'Apagado', { activo: false })

const CAMPOS: Campo[] = [EDAD, CIUDAD, PAIS, NOTAS, DOCUMENTO, APAGADO]

describe('opcionesDePrincipales', () => {
  it('los cuatro fijos primero y los campos activos en el orden del layout', () => {
    expect(opcionesDePrincipales(CAMPOS)).toEqual([
      { clave: 'tipo', etiqueta: 'Tipo' },
      { clave: 'origen', etiqueta: 'Origen del lead' },
      { clave: 'pais', etiqueta: 'País' },
      { clave: 'telefono', etiqueta: 'Teléfono principal' },
      { clave: 'edad', etiqueta: 'Edad' },
      { clave: 'ciudad', etiqueta: 'Ciudad' },
      { clave: 'documento', etiqueta: 'Documento' },
    ])
  })
  it('ni las notas (van siempre primero) ni el campo País aparte (lo muestra el fijo), ni uno apagado', () => {
    const claves = opcionesDePrincipales(CAMPOS).map((opcion) => opcion.clave)
    expect(claves.filter((clave) => clave === 'pais')).toHaveLength(1)
    expect(claves).not.toContain('notas')
    expect(claves).not.toContain('apagado')
  })
  it('un campo País renombrado sigue sin ofrecerse aparte: se encuentra por su clave', () => {
    const claves = opcionesDePrincipales([campo('pais', 'Nacionalidad'), EDAD]).map(
      (opcion) => opcion.clave,
    )
    expect(claves).toEqual(['tipo', 'origen', 'pais', 'telefono', 'edad'])
  })
  it('sin campos, sólo los fijos', () => {
    expect(opcionesDePrincipales([]).map((opcion) => opcion.clave)).toEqual(
      DATOS_FIJOS.map((dato) => dato.clave),
    )
  })
})

describe('principalesVigentes', () => {
  const opciones = opcionesDePrincipales(CAMPOS)
  it('conserva el orden elegido', () => {
    expect(principalesVigentes(['ciudad', 'pais', 'tipo'], opciones)).toEqual([
      'ciudad',
      'pais',
      'tipo',
    ])
  })
  it('se salta lo que ya no está (borrado o apagado) y no rellena el hueco', () => {
    expect(principalesVigentes(['borrado', 'edad', 'apagado'], opciones)).toEqual(['edad'])
  })
  it('las notas guardadas no son principales', () => {
    expect(principalesVigentes(['notas', 'tipo'], opciones)).toEqual(['tipo'])
  })
  it('sin repetir y hasta el tope', () => {
    expect(principalesVigentes(['tipo', 'tipo', 'origen'], opciones)).toEqual(['tipo', 'origen'])
    expect(
      principalesVigentes(['tipo', 'origen', 'pais', 'telefono', 'edad'], opciones),
    ).toHaveLength(TOPE_DE_DATOS_PRINCIPALES)
  })
  it('ninguno es ninguno', () => {
    expect(principalesVigentes([], opciones)).toEqual([])
  })
})

describe('datosPrincipalesDeLaFicha', () => {
  const ficha = (claves: string[], atributos: Record<string, unknown> = {}, enCartera = true) =>
    datosPrincipalesDeLaFicha({ claves, campos: CAMPOS, atributos, enCartera })

  it('lo elegido sale en su orden: los fijos con su etiqueta y los campos con su valor', () => {
    expect(ficha(['edad', 'telefono', 'pais'], { edad: 31 })).toEqual([
      { tipo: 'campo', clave: 'edad', dato: { tipo: 'valor', campo: EDAD, valor: 31 } },
      { tipo: 'fijo', clave: 'telefono', etiqueta: 'Teléfono principal' },
      { tipo: 'fijo', clave: 'pais', etiqueta: 'País' },
    ])
  })
  it('un campo borrado y uno apagado no se dibujan ni se reemplazan', () => {
    expect(ficha(['borrado', 'apagado', 'ciudad'], { ciudad: 'Sucre' })).toEqual([
      { tipo: 'campo', clave: 'ciudad', dato: { tipo: 'valor', campo: CIUDAD, valor: 'Sucre' } },
    ])
  })
  it('un privado fuera de la cartera queda privado (no se sabe si tiene algo)', () => {
    expect(ficha(['documento'], {}, false)).toEqual([
      { tipo: 'campo', clave: 'documento', dato: { tipo: 'privado', campo: DOCUMENTO } },
    ])
  })
  it('el mismo privado en la cartera, vacío, dice que está vacío', () => {
    expect(ficha(['documento'], {}, true)).toEqual([
      { tipo: 'campo', clave: 'documento', dato: { tipo: 'vacio', campo: DOCUMENTO } },
    ])
  })
  it('las notas guardadas como principal no salen (ya van primero)', () => {
    expect(ficha(['notas'], { notas: 'Hola' })).toEqual([])
  })
  it('ninguno elegido: nada debajo de las notas', () => {
    expect(ficha([])).toEqual([])
  })
  it('de cinco, se muestran cuatro', () => {
    expect(ficha(['edad', 'ciudad', 'pais', 'telefono', 'documento'])).toHaveLength(4)
  })
  it('el tipo y el origen van en la cabecera: no salen, y su lugar entre los cuatro no se rellena', () => {
    expect(ficha(['tipo', 'origen', 'pais', 'telefono', 'edad']).map((dato) => dato.clave)).toEqual(
      ['pais', 'telefono'],
    )
  })
  it('el fijo «País» es el fijo aunque exista el campo País', () => {
    expect(ficha(['pais'], { pais: 'Bolivia' })).toEqual([
      { tipo: 'fijo', clave: 'pais', etiqueta: 'País' },
    ])
  })
})

describe('elegir en Configuración', () => {
  it('sumar va al final; con cuatro, o si ya estaba, no hace nada', () => {
    expect(sumarPrincipal(['tipo'], 'pais')).toEqual(['tipo', 'pais'])
    const cuatro = ['tipo', 'origen', 'pais', 'telefono']
    expect(sumarPrincipal(cuatro, 'edad')).toBe(cuatro)
    expect(sumarPrincipal(['tipo'], 'tipo')).toEqual(['tipo'])
  })
  it('quitar saca sólo esa', () => {
    expect(quitarPrincipal(['tipo', 'pais'], 'tipo')).toEqual(['pais'])
    const una = ['tipo']
    expect(quitarPrincipal(una, 'edad')).toBe(una)
  })
  it('mover cambia de lugar con la vecina; en los extremos no hace nada', () => {
    const tres = ['tipo', 'pais', 'edad']
    expect(moverPrincipal(tres, 'pais', -1)).toEqual(['pais', 'tipo', 'edad'])
    expect(moverPrincipal(tres, 'pais', 1)).toEqual(['tipo', 'edad', 'pais'])
    expect(moverPrincipal(tres, 'tipo', -1)).toBe(tres)
    expect(moverPrincipal(tres, 'edad', 1)).toBe(tres)
    expect(moverPrincipal(tres, 'otra', 1)).toBe(tres)
  })
  it('mismosPrincipales compara en orden', () => {
    expect(mismosPrincipales(['a', 'b'], ['a', 'b'])).toBe(true)
    expect(mismosPrincipales(['a', 'b'], ['b', 'a'])).toBe(false)
    expect(mismosPrincipales([], ['a'])).toBe(false)
  })
  it('el motivo del tope dice «Hasta 4»', () => {
    expect(MOTIVO_DEL_TOPE.startsWith('Hasta 4')).toBe(true)
  })
})
