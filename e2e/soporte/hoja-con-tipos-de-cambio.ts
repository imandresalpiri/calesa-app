// La hoja con tres tipos de cambio en su sección «Cambio» (docs/UX.md › «Cotización: hoja (estados propios)»), en las formas que importan para su ancho: con
// lugar libre al lado, con la fila llena (como la sembrada) y con una celda de una sola columna. Los tres son celdas de tipo de cambio y,
// para la rejilla, no tienen nada de especial.
import { literal, sql } from './sql'

const json = (valor: unknown) => `$e2e$${JSON.stringify(valor)}$e2e$::jsonb`

const definicion = {
  buckets: { origen: 'tc_oficial' },
  nodos: [
    { id: 'tc_oficial', tipo: 'tipo_cambio', etiqueta: 'TC oficial', clave: 'oficial' },
    { id: 'paralelo', tipo: 'tipo_cambio', etiqueta: 'TC paralelo', clave: 'paralelo' },
    { id: 'dolar_unificado', tipo: 'tipo_cambio', etiqueta: 'Dólar unificado', clave: 'unificado' },
    { id: 'precio', tipo: 'input', etiqueta: 'Precio', bucket: 'origen' },
    {
      id: 'total',
      tipo: 'calculo',
      op: 'suma',
      de: ['precio'],
      etiqueta: 'Total',
      salida: 'total',
    },
  ],
}

const celda = (
  nodo: string,
  ancho: string | number,
  posicion?: { columna: number; fila: number },
) => ({
  tipo: 'celda',
  nodo,
  ancho,
  ...(posicion === undefined ? {} : { posicion }),
})

const resto = (cambio: unknown[], conPosicion: boolean) => {
  const en = (columna: number, fila: number) => (conPosicion ? { columna, fila } : undefined)
  return {
    cabecera: { modos: [], ver_total_bs: false },
    secciones: [
      {
        id: 'cambio',
        titulo: 'Cambio',
        presentacion: 'principal',
        ...(conPosicion ? { posicion: { columna: 1, fila: 1 }, ancho: 12 } : {}),
        items: cambio,
      },
      {
        id: 'base',
        titulo: 'Base',
        presentacion: 'principal',
        ...(conPosicion ? { posicion: { columna: 1, fila: 2 }, ancho: 12 } : {}),
        items: [celda('precio', conPosicion ? 6 : 'completo', en(1, 1))],
      },
      {
        id: 'resumen',
        titulo: 'Resumen',
        presentacion: 'principal',
        ...(conPosicion ? { posicion: { columna: 1, fila: 3 }, ancho: 12 } : {}),
        items: [celda('total', conPosicion ? 12 : 'completo', en(1, 1))],
      },
    ],
    tarjeta_total: { nodo: 'total', secundarios: [] },
  }
}

// Con lugar libre: `tc_oficial` de 4 columnas en la 1 y `paralelo` de 4 en la 9 (el hueco de la 5 a la 8 entre las dos), y `dolar_unificado` en la fila 2.
const conLugarLibre = (anchoDeTcOficial: number) =>
  resto(
    [
      celda('tc_oficial', anchoDeTcOficial, { columna: 1, fila: 1 }),
      celda('paralelo', 4, { columna: 9, fila: 1 }),
      celda('dolar_unificado', 4, { columna: 1, fila: 2 }),
    ],
    true,
  )

// Una fila llena, como la de la semilla (un diseño de flujo que se convierte al leerlo): los tres tipos de cambio con ancho «tercio» llenan las 12 columnas.
const conLaFilaLlena = resto(
  [celda('tc_oficial', 'tercio'), celda('paralelo', 'tercio'), celda('dolar_unificado', 'tercio')],
  false,
)

// Una celda de una sola columna (`tc_oficial`, con tres libres al lado) junto a dos de 4: la que más pide de la rejilla.
const angosta = resto(
  [
    celda('tc_oficial', 1, { columna: 1, fila: 1 }),
    celda('paralelo', 4, { columna: 5, fila: 1 }),
    celda('dolar_unificado', 4, { columna: 9, fila: 1 }),
  ],
  true,
)

// La hoja de las capturas de T782: «Tipos de cambio» con la celda de una columna, y «Compra» debajo (`laptop-doce`: 12 columnas) o al lado
// (`laptop-al-lado`: 6 y 6; a 12 no cabe nada al lado).
const comoEnLaLaptop = (anchoDeLaSeccion: 6 | 12) => {
  const { secciones, ...lo } = angosta
  const alLado = anchoDeLaSeccion === 6
  return {
    ...lo,
    secciones: secciones.map((s) => {
      if (s.id === 'cambio') return { ...s, titulo: 'Tipos de cambio', ancho: anchoDeLaSeccion }
      if (s.id !== 'base') return s
      const posicion = alLado ? { columna: 7, fila: 1 } : { columna: 1, fila: 2 }
      return { ...s, id: 'compra', titulo: 'Compra', posicion, ancho: anchoDeLaSeccion }
    }),
  }
}

export type FormaDeLaHoja =
  'lugar-libre' | 'ensanchada' | 'fila-llena' | 'angosta' | 'laptop-doce' | 'laptop-al-lado'

const disenoDe = (forma: FormaDeLaHoja) => {
  if (forma === 'laptop-doce') return comoEnLaLaptop(12)
  if (forma === 'laptop-al-lado') return comoEnLaLaptop(6)
  if (forma === 'fila-llena') return conLaFilaLlena
  if (forma === 'angosta') return angosta
  return conLugarLibre(forma === 'ensanchada' ? 6 : 4)
}

// Publica la versión 1 del origen con esa fórmula y el diseño de esa forma.
export function publicarLaHojaConTiposDeCambio(origenId: string, forma: FormaDeLaHoja): void {
  sql(`
    do $f$
    declare v_def jsonb := ${json(definicion)}; v_par jsonb := '{}'::jsonb; v_dis jsonb := ${json(disenoDe(forma))};
    begin
      insert into public.formulas (origen_id, version, estado, definicion, params, diseno, visibilidad, nota, publicado_en)
      values (${literal(origenId)}::uuid, 1, 'publicada', v_def, v_par, v_dis, public._preparar_publicacion(v_def, v_par, v_dis, false), 'E2E T687', now());
    end $f$`)
}
