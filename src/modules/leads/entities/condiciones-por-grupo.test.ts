import { describe, expect, it } from 'vitest'
import { condicionesDeLaPagina, filtrosDeCandidatos, usaCandidatos } from './candidatos'
import { condicionesDelTramo, gruposDeCondiciones } from './condiciones-por-grupo'
import type { CondicionSimpleDeLead } from './filtros'
import { fuenteDelListado } from './fuente-del-listado'

const BUSQUEDA: CondicionSimpleDeLead = {
  tipo: 'busqueda',
  texto: 'ana',
  numero: null,
  soloNumero: false,
  idsDelNumero: [],
}
const CARTERA: CondicionSimpleDeLead = { tipo: 'en_cartera', desdeLaCartera: true }
const PRIVADO: CondicionSimpleDeLead = {
  tipo: 'atributo_texto',
  clave: 'ci',
  texto: '123',
  columna: 'atributos',
}
const OCULTOS: CondicionSimpleDeLead = { tipo: 'tachado', valor: false }
const SOLO_TACHADOS: CondicionSimpleDeLead = { tipo: 'tachado', valor: true }
const FAVORITO: CondicionSimpleDeLead = { tipo: 'favorito', valor: true }

describe('gruposDeCondiciones', () => {
  it('la búsqueda, «Míos» y los tachados ocultos quitan siempre; lo demás ordena', () => {
    expect(gruposDeCondiciones([BUSQUEDA, CARTERA, PRIVADO, FAVORITO, OCULTOS], true)).toEqual({
      alcance: [BUSQUEDA, CARTERA, OCULTOS],
      filtros: [PRIVADO, FAVORITO],
    })
  })

  it('la cartera que suma un campo privado con «todos» es parte del filtro; «Solo los tachados», también', () => {
    expect(gruposDeCondiciones([CARTERA, PRIVADO, SOLO_TACHADOS], false)).toEqual({
      alcance: [],
      filtros: [CARTERA, PRIVADO, SOLO_TACHADOS],
    })
  })
})

describe('condicionesDelTramo', () => {
  it('los que cumplen son las condiciones de siempre, en su orden', () => {
    const condiciones = [BUSQUEDA, CARTERA, PRIVADO, OCULTOS]
    expect(condicionesDelTramo(condiciones, true, 'cumplen')).toEqual(condiciones)
  })

  it('el resto es el alcance y no cumplir alguno', () => {
    expect(condicionesDelTramo([BUSQUEDA, CARTERA, PRIVADO, OCULTOS], true, 'resto')).toEqual([
      BUSQUEDA,
      CARTERA,
      OCULTOS,
      { tipo: 'no_cumple', condiciones: [PRIVADO] },
    ])
  })

  it('el resto no pide candidatos por sus filtros: los aplica la página, también con búsqueda', () => {
    const sinBusqueda = condicionesDelTramo([CARTERA, PRIVADO], false, 'resto')
    expect(usaCandidatos(sinBusqueda)).toBe(false)
    expect(fuenteDelListado(sinBusqueda)).toBe('leads_vista')
    const conBusqueda = condicionesDelTramo([BUSQUEDA, CARTERA, PRIVADO], false, 'resto')
    expect(filtrosDeCandidatos(conBusqueda, null, 'siguiente')).toEqual({
      sentido: 'siguiente',
      texto: 'ana',
    })
    expect(condicionesDeLaPagina(conBusqueda)).toEqual([
      { tipo: 'no_cumple', condiciones: [CARTERA, PRIVADO] },
    ])
  })
})
