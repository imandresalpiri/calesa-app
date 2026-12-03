import { describe, expect, it } from 'vitest'
import { corridoDeLaCabecera } from '../lista/use-cabecera-pegajosa'
import { rellenoDeArriba, seQuedaPegada } from './use-barra-pegajosa'

describe('la barra pegajosa', () => {
  it('se pega hasta un tercio del alto de la ventana', () => {
    expect(seQuedaPegada(200, 600)).toBe(true)
    expect(seQuedaPegada(201, 600)).toBe(false)
  })

  it('lo que se lleva a la vista queda debajo de la barra superior, el aviso, la barra pegada y una fila', () => {
    expect(rellenoDeArriba(96)).toBe(
      'calc(var(--topbar) + var(--alto-del-aviso, 0px) + 96px + var(--fila, 0px))',
    )
  })
})

describe('la cabecera corrida de una tabla que se desplaza de costado', () => {
  const tabla = {
    linea: 120,
    altoDeLaTabla: 1000,
    altoDeLaCabecera: 40,
    altoDeLaUltimaFila: 50,
  }

  it('no se mueve mientras la tabla no pasó la línea', () => {
    expect(corridoDeLaCabecera({ ...tabla, arribaDeLaTabla: 400 })).toBe(0)
    expect(corridoDeLaCabecera({ ...tabla, arribaDeLaTabla: 120 })).toBe(0)
  })

  it('baja lo justo para quedar en la línea', () => {
    expect(corridoDeLaCabecera({ ...tabla, arribaDeLaTabla: -180 })).toBe(300)
  })

  it('se va con la tabla al llegar a la última fila', () => {
    expect(corridoDeLaCabecera({ ...tabla, arribaDeLaTabla: -5000 })).toBe(910)
  })

  it('una tabla de sólo cabecera no se corre', () => {
    expect(corridoDeLaCabecera({ ...tabla, altoDeLaTabla: 40, arribaDeLaTabla: -100 })).toBe(0)
  })
})
