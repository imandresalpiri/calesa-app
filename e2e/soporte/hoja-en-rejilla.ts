// La hoja de tres sumandos en la rejilla libre (docs/GLOSARIO.md › «Posición (en la rejilla)»): «Base» a lo ancho con «Precio» y «Flete» de 6 columnas,
// cada una en su fila, y debajo «Extras» y «Resumen», una al lado de la otra. Lo usan el e2e del editor (que deja el hueco moviendo «Precio») y el de la hoja
// (que lo dibuja): los dos parten del mismo diseño, y el de la hoja lo recibe con «Precio» ya en la columna 7.
import { publicarFormulaDeTresSumandos } from './diseno-editor'

type Posicion = { columna: number; fila: number }

export const PRECIO_A_LA_IZQUIERDA: Posicion = { columna: 1, fila: 1 }
// Donde lo deja el editor: la mitad derecha de su fila, con la izquierda libre.
export const PRECIO_CON_EL_HUECO: Posicion = { columna: 7, fila: 1 }

const celda = (nodo: string, ancho: number, posicion: Posicion, alineacion?: 'abajo') => ({
  tipo: 'celda',
  nodo,
  ancho,
  posicion,
  ...(alineacion === undefined ? {} : { alineacion }),
})

export function disenoEnLaRejilla(precio: Posicion) {
  return {
    cabecera: { modos: [], ver_total_bs: false },
    secciones: [
      {
        id: 'base',
        titulo: 'Base',
        presentacion: 'principal',
        posicion: { columna: 1, fila: 1 },
        ancho: 12,
        items: [celda('precio', 6, precio), celda('flete', 6, { columna: 1, fila: 2 })],
      },
      {
        id: 'extras',
        titulo: 'Extras',
        presentacion: 'principal',
        posicion: { columna: 1, fila: 2 },
        items: [celda('aduana', 12, { columna: 1, fila: 1 })],
      },
      {
        id: 'resumen',
        titulo: 'Resumen',
        presentacion: 'principal',
        posicion: { columna: 7, fila: 2 },
        items: [celda('total', 12, { columna: 1, fila: 1 })],
      },
    ],
    tarjeta_total: { nodo: 'total', secundarios: [] },
  }
}

// Publica la versión 1 del origen con la fórmula de tres sumandos en la rejilla, con «Precio» donde se diga.
export function publicarLaHojaEnLaRejilla(origenId: string, precio: Posicion): void {
  publicarFormulaDeTresSumandos(origenId, disenoEnLaRejilla(precio))
}

// Tres secciones de 4 columnas en la misma fila (docs/GLOSARIO.md › «Alineación (de la sección)»): «Base», la más alta, con «Precio» en la fila 1 y «Flete»
// en la 3 (en el lienzo, lo que sobra en «Extras» pasa de una fila: el arrastre sin el corrimiento caería en otra); «Extras» con «Aduana» en media sección
// (se puede llevar a la columna 7) y «Resumen» con «Total». `abajo` nombra la sección que va con las piezas abajo (ninguna, si no se dice). Lo usan el e2e del editor
// (que la pone abajo desde el inspector) y el de la hoja (que la recibe así).
export function disenoDeTresEnFila(abajo?: 'base' | 'extras' | 'resumen') {
  const seccion = (id: string, titulo: string, columna: number, items: unknown[]) => ({
    id,
    titulo,
    presentacion: 'principal',
    posicion: { columna, fila: 1 },
    ancho: 4,
    ...(id === abajo ? { alineacion: 'abajo' } : {}),
    items,
  })
  return {
    cabecera: { modos: [], ver_total_bs: false },
    secciones: [
      seccion('base', 'Base', 1, [
        celda('precio', 12, { columna: 1, fila: 1 }),
        celda('flete', 12, { columna: 1, fila: 3 }),
      ]),
      seccion('extras', 'Extras', 5, [celda('aduana', 6, { columna: 1, fila: 1 })]),
      seccion('resumen', 'Resumen', 9, [celda('total', 12, { columna: 1, fila: 1 })]),
    ],
    tarjeta_total: { nodo: 'total', secundarios: [] },
  }
}

// Dos secciones de 6 columnas en la misma fila: «Base», la más alta («Precio» en la fila 1 y «Total» en la 5), y «Extras» con «Flete» en la
// fila 1 y «Aduana» en la 2 (de 6 columnas: en el celular apilan en el flujo). `flete` la pone abajo: con «Aduana», que sigue a la sección, una de cada lado.
// Lo usan el e2e del editor (que la pone abajo desde el inspector) y el de la hoja (que la recibe así).
export function disenoDeDosGrupos(flete?: 'abajo') {
  const seccion = (id: string, titulo: string, columna: number, items: unknown[]) => ({
    id,
    titulo,
    presentacion: 'principal',
    posicion: { columna, fila: 1 },
    ancho: 6,
    items,
  })
  return {
    cabecera: { modos: [], ver_total_bs: false },
    secciones: [
      seccion('base', 'Base', 1, [
        celda('precio', 12, { columna: 1, fila: 1 }),
        celda('total', 12, { columna: 1, fila: 5 }),
      ]),
      seccion('extras', 'Extras', 7, [
        celda('flete', 6, { columna: 1, fila: 1 }, flete),
        celda('aduana', 6, { columna: 1, fila: 2 }),
      ]),
    ],
    tarjeta_total: { nodo: 'total', secundarios: [] },
  }
}
