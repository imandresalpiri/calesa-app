import { describe, expect, it } from 'vitest'
import {
  destinoDeMencion,
  esClaseDelPanel,
  rutaDeMencionEnElChat,
  rutaDelProyectoMencionado,
  textoNoVisible,
} from './destinos-de-mencion'
import { CLASES_DE_MENCION } from './menciones'

const C = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
const X = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'

describe('destinoDeMencion', () => {
  it('cada clase tiene su destino', () => {
    expect(Object.fromEntries(CLASES_DE_MENCION.map((c) => [c, destinoDeMencion(c)]))).toEqual({
      usuario: 'ninguno',
      vehiculo: 'drawer',
      lead: 'drawer',
      cotizacion: 'drawer',
      recordatorio: 'panel',
      evento: 'panel',
      tarea: 'panel',
      proyecto_repuestos: 'ruta',
    })
  })

  it('sólo evento, tarea y recordatorio abren el panel de la agenda', () => {
    expect(CLASES_DE_MENCION.filter(esClaseDelPanel)).toEqual(['recordatorio', 'evento', 'tarea'])
  })
})

describe('rutaDeMencionEnElChat', () => {
  it('el drawer va por ?mencion= y el panel por su clave, en la conversación', () => {
    expect(rutaDeMencionEnElChat(C, { clase: 'lead', id: X })).toBe(
      `/chat?c=${C}&mencion=lead:${X}`,
    )
    expect(rutaDeMencionEnElChat(C, { clase: 'evento', id: X })).toBe(`/chat?c=${C}&evento=${X}`)
    expect(rutaDeMencionEnElChat(C, { clase: 'recordatorio', id: X })).toBe(
      `/chat?c=${C}&recordatorio=${X}`,
    )
  })

  it('el proyecto va a su página y la persona a ningún lado', () => {
    expect(rutaDeMencionEnElChat(C, { clase: 'proyecto_repuestos', id: X })).toBe(`/repuestos/${X}`)
    expect(rutaDelProyectoMencionado(X)).toBe(`/repuestos/${X}`)
    expect(rutaDeMencionEnElChat(C, { clase: 'usuario', id: X })).toBeNull()
  })
})

describe('textoNoVisible', () => {
  it('las clases nuevas se dicen dentro de una frase, sin datos', () => {
    expect(textoNoVisible('recordatorio', 'sin_acceso')).toBe('un recordatorio que no puedes ver')
    expect(textoNoVisible('evento', 'sin_acceso')).toBe('un evento que no puedes ver')
    expect(textoNoVisible('tarea', 'eliminado')).toBe('una tarea que ya no existe')
    expect(textoNoVisible('proyecto_repuestos', 'eliminado')).toBe(
      'un proyecto de repuestos que ya no existe',
    )
  })

  it('las de siempre no cambian', () => {
    expect(textoNoVisible('lead', 'sin_acceso')).toBe('No tienes acceso a este lead')
    expect(textoNoVisible('cotizacion', 'sin_acceso')).toBe('No tienes acceso a esta cotización')
    expect(textoNoVisible('vehiculo', 'eliminado')).toBe('Eliminado')
    expect(textoNoVisible('usuario', 'sin_acceso')).toBe('Persona no disponible')
  })
})
