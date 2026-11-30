import { describe, expect, it } from 'vitest'
import type { ClavePermiso, Concesion, Permisos } from '@/shared/lib/permisos'
import { accionRapidaEfectiva, CLAVES_DE_NUEVO } from '@/shared/lib/claves-de-nuevo'
import { CATALOGO_DE_NUEVO, delGrupo, panelEnLaMismaPantalla } from './catalogo'
import { opcionesDeNuevo } from './opciones'

const con = (...claves: ClavePermiso[]): Permisos =>
  claves.map((clave): Concesion => ({ clave, origenId: null, alcance: 'todos' }))
const enUnOrigen = (clave: ClavePermiso): Permisos => [
  { clave, origenId: '00000000-0000-4000-8000-000000000001', alcance: 'todos' },
]

describe('opcionesDeNuevo', () => {
  it('sin permisos queda lo propio de la agenda', () => {
    expect(opcionesDeNuevo(con())).toEqual(['evento', 'tarea'])
  })

  it('cada opción exige su permiso y «Lead» va primero', () => {
    const todos = con(
      'leads.crear',
      'vehiculos.crear',
      'cotizaciones.crear',
      'repuestos.editar',
      'leads.editar',
    )
    expect(opcionesDeNuevo(todos)).toEqual([
      'lead',
      'vehiculo',
      'cotizacion',
      'proyecto',
      'seguimiento',
      'recordatorio',
      'evento',
      'tarea',
    ])
    expect(opcionesDeNuevo(con('leads.crear'))).toEqual(['lead', 'evento', 'tarea'])
    expect(opcionesDeNuevo(con('leads.editar'))).toEqual([
      'seguimiento',
      'recordatorio',
      'evento',
      'tarea',
    ])
    expect(opcionesDeNuevo(con('repuestos.editar'))).toContain('proyecto')
    expect(opcionesDeNuevo(con('cotizaciones.crear'))).toContain('cotizacion')
    expect(opcionesDeNuevo(con('vehiculos.ver', 'leads.ver', 'cotizaciones.ver'))).toEqual([
      'evento',
      'tarea',
    ])
  })

  it('vehículo vale con el permiso en un solo origen', () => {
    expect(opcionesDeNuevo(enUnOrigen('vehiculos.crear'))).toContain('vehiculo')
  })

  it('con sólo el alta desde cotizar, el vehículo se da de alta al cotizar (y pide poder cotizar)', () => {
    expect(opcionesDeNuevo(con('vehiculos.crear.desde_cotizar', 'cotizaciones.crear'))).toEqual([
      'vehiculo-al-cotizar',
      'cotizacion',
      'evento',
      'tarea',
    ])
    expect(opcionesDeNuevo(con('vehiculos.crear.desde_cotizar'))).toEqual(['evento', 'tarea'])
    expect(opcionesDeNuevo(con('vehiculos.crear', 'vehiculos.crear.desde_cotizar'))).not.toContain(
      'vehiculo-al-cotizar',
    )
  })

  it('todas las claves tienen su opción en el catálogo', () => {
    for (const clave of CLAVES_DE_NUEVO) {
      expect(CATALOGO_DE_NUEVO[clave].clave).toBe(clave)
    }
  })
})

describe('delGrupo', () => {
  it('la agenda ofrece sólo lo que se agenda, el evento primero; sin grupo, todo', () => {
    const todas = opcionesDeNuevo(con('leads.crear', 'cotizaciones.crear', 'leads.editar'))
    expect(delGrupo(todas, 'agenda')).toEqual(['evento', 'tarea', 'recordatorio'])
    expect(delGrupo(opcionesDeNuevo(con()), 'agenda')).toEqual(['evento', 'tarea'])
    expect(delGrupo(todas, null)).toEqual(todas)
  })
})

describe('panelEnLaMismaPantalla', () => {
  it('evento y tarea en la agenda sólo escriben su panel; desde otra pantalla, o lo demás, navegan', () => {
    expect(panelEnLaMismaPantalla(CATALOGO_DE_NUEVO.evento.destino, '/agenda')).toBe('nuevo-evento')
    expect(panelEnLaMismaPantalla(CATALOGO_DE_NUEVO.tarea.destino, '/agenda')).toBe('nueva-tarea')
    expect(panelEnLaMismaPantalla(CATALOGO_DE_NUEVO.evento.destino, '/leads')).toBeNull()
    expect(
      panelEnLaMismaPantalla(CATALOGO_DE_NUEVO.cotizacion.destino, '/cotizaciones/nuevo'),
    ).toBeNull()
    expect(panelEnLaMismaPantalla(CATALOGO_DE_NUEVO.lead.destino, '/agenda')).toBeNull()
  })
})

describe('accionRapidaEfectiva con lo que ofrece «Nuevo»', () => {
  const comercial = opcionesDeNuevo(con('leads.crear', 'cotizaciones.crear', 'leads.editar'))

  it('sin haber elegido, la primera que puede, en el orden de «Nuevo»', () => {
    expect(accionRapidaEfectiva(comercial, null)).toBe('lead')
    expect(accionRapidaEfectiva(opcionesDeNuevo(con('cotizaciones.crear')), null)).toBe(
      'cotizacion',
    )
  })

  it('la guardada, si todavía la puede', () => {
    expect(accionRapidaEfectiva(comercial, 'cotizacion')).toBe('cotizacion')
    expect(accionRapidaEfectiva(comercial, 'recordatorio')).toBe('recordatorio')
  })

  it('una guardada que ya no puede cae a la primera que puede', () => {
    const sinLeads = opcionesDeNuevo(con('cotizaciones.crear'))
    expect(accionRapidaEfectiva(sinLeads, 'lead')).toBe('cotizacion')
    expect(accionRapidaEfectiva(sinLeads, 'proyecto')).toBe('cotizacion')
  })

  it('sin ninguna opción, no hay acción (no hay botón)', () => {
    expect(accionRapidaEfectiva([], null)).toBeNull()
    expect(accionRapidaEfectiva([], 'lead')).toBeNull()
  })

  it('«Evento» y «Tarea» van siempre: quien no puede nada más tiene botón', () => {
    expect(accionRapidaEfectiva(opcionesDeNuevo(con()), null)).toBe('evento')
  })
})
