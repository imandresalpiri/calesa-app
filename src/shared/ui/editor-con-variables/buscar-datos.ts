// El buscador de datos del editor con variables: filtrar y agrupar las variables que se ofrecen, de a `DATOS_POR_PAGINA`. Puro.
import type { VariableDelEditor } from './tipos'

// Cuántos datos se dibujan de una vez; «Ver más» suma otro tanto. Con cientos de datos la lista nunca se dibuja entera.
export const DATOS_POR_PAGINA = 50

export type GrupoBuscado = { titulo: string; datos: VariableDelEditor[] }

// Sin mayúsculas ni tildes: «ano» encuentra «Año».
export function sinTildes(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

// Los datos cuyo nombre, clave o grupo llevan todas las palabras de lo escrito, agrupados por su grupo (los grupos en el orden en que
// aparecen; un dato sin grupo va en uno sin título) y cortados en `tope` datos. `hayMas`: quedan datos sin dibujar.
export function buscarDatos(
  datos: readonly VariableDelEditor[],
  consulta: string,
  tope: number = DATOS_POR_PAGINA,
): { grupos: GrupoBuscado[]; hayMas: boolean } {
  const palabras = sinTildes(consulta).split(/\s+/).filter(Boolean)
  const coincide = (dato: VariableDelEditor) => {
    if (palabras.length === 0) {
      return true
    }
    const pajar = sinTildes(`${dato.etiqueta} ${dato.clave} ${dato.grupo ?? ''}`)
    return palabras.every((palabra) => pajar.includes(palabra))
  }
  const porGrupo = new Map<string, VariableDelEditor[]>()
  let dibujados = 0
  let hayMas = false
  for (const dato of datos) {
    if (!coincide(dato)) {
      continue
    }
    if (dibujados >= tope) {
      hayMas = true
      break
    }
    const titulo = dato.grupo ?? ''
    const delGrupo = porGrupo.get(titulo)
    if (delGrupo) {
      delGrupo.push(dato)
    } else {
      porGrupo.set(titulo, [dato])
    }
    dibujados += 1
  }
  return {
    grupos: [...porGrupo].map(([titulo, delGrupo]) => ({ titulo, datos: delGrupo })),
    hayMas,
  }
}
