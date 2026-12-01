import type { DestinoFueraDelNavegador } from '../destinos-de-busqueda'
import type { GrupoDelNavegador } from '../secciones'

// La búsqueda de Configuración: sobre lo que el menú ya recibe (secciones y sub-secciones que la persona puede abrir, con las `palabras` que
// declara el registro, los orígenes que el menú suma y los destinos de búsqueda: un modal con su `?panel=`), sin pedir nada más. Una sub-sección apagada (sin permiso) no se ofrece. Se compara sin acentos ni mayúsculas y cada palabra escrita tiene que ser el comienzo de una palabra del título (con el de
// su sección) o de sus palabras: «logo» no encuentra «Catálogos».
export type ResultadoDeBusqueda = {
  clave: string
  // «Empresa › Datos de la empresa»; una sección, sólo su título.
  camino: string
  ruta: string
}

// Lo que se dibuja como mucho: el registro es corto, pero una lista sin tope no se escribe.
export const TOPE_DE_RESULTADOS = 12

export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim()
}

type Candidata = ResultadoDeBusqueda & {
  esSub: boolean
  // Las palabras (ya normalizadas) de su título, del título con el de su sección y de sus palabras clave.
  propio: string[]
  titulos: string[]
  palabras: string[]
}

const separar = (texto: string) => normalizar(texto).split(' ').filter(Boolean)

function candidatas(grupos: readonly GrupoDelNavegador[]): Candidata[] {
  return grupos.flatMap((grupo) =>
    grupo.secciones.flatMap((seccion): Candidata[] => {
      const propia: Candidata = {
        clave: seccion.clave,
        camino: seccion.titulo,
        ruta: seccion.ruta,
        esSub: false,
        propio: separar(seccion.titulo),
        titulos: separar(seccion.titulo),
        palabras: separar((seccion.palabras ?? []).join(' ')),
      }
      const subs = seccion.subsecciones.flatMap((sub): Candidata[] => {
        if (sub.motivo !== undefined) {
          return []
        }
        return [
          {
            clave: `${seccion.clave}-${sub.clave}`,
            camino: `${seccion.titulo} › ${sub.titulo}`,
            ruta: sub.ruta,
            esSub: true,
            propio: separar(sub.titulo),
            titulos: separar(`${seccion.titulo} ${sub.titulo}`),
            palabras: separar((sub.palabras ?? []).join(' ')),
          },
        ]
      })
      // Los destinos de búsqueda de la sección (un modal con su `?panel=`): se encuentran como una sub-sección, pero el menú no los dibuja.
      const destinos = (seccion.destinos ?? []).map((destino): Candidata => ({
        clave: `${seccion.clave}-${destino.clave}`,
        camino: `${seccion.titulo} › ${destino.titulo}`,
        ruta: destino.ruta,
        esSub: true,
        propio: separar(destino.titulo),
        titulos: separar(`${seccion.titulo} ${destino.titulo}`),
        palabras: separar(destino.palabras.join(' ')),
      }))
      return [propia, ...subs, ...destinos]
    }),
  )
}

// Los destinos de otra área (Logística › Puertos): se encuentran como una sub-sección, con el área por delante en su camino.
function candidatasFuera(fuera: readonly DestinoFueraDelNavegador[]): Candidata[] {
  return fuera.map((destino) => ({
    clave: `${destino.lugar}-${destino.clave}`,
    camino: `${destino.lugar} › ${destino.titulo}`,
    ruta: destino.ruta,
    esSub: true,
    propio: separar(destino.titulo),
    titulos: separar(`${destino.lugar} ${destino.titulo}`),
    palabras: separar(destino.palabras.join(' ')),
  }))
}

const empieza = (palabras: readonly string[], p: string) =>
  palabras.some((una) => una.startsWith(p))

// 0: todo lo escrito está en su título y empieza igual; 1: está en su título; 2: está en el título con el de su sección; 3: hacen falta sus palabras.
// Con la misma nota en su título, el más corto dice más justo lo escrito («orígenes»: Orígenes antes que «Orígenes del lead»).
function puntaje(candidata: Candidata, escritas: readonly string[]): number | null {
  if (!escritas.every((p) => empieza(candidata.titulos, p) || empieza(candidata.palabras, p))) {
    return null
  }
  if (escritas.every((p) => empieza(candidata.propio, p))) {
    return candidata.propio[0]?.startsWith(escritas[0] ?? '') ? 0 : 1
  }
  return escritas.every((p) => empieza(candidata.titulos, p)) ? 2 : 3
}

const largoDelTitulo = ({ candidata, nota }: { candidata: Candidata; nota: number }) =>
  nota <= 1 ? candidata.propio.length : 0

// Cuántas de las palabras escritas son una palabra entera suya (en el título o en sus palabras): «fórmula» entera dice más que el comienzo de
// «Formulario». Pesa antes que el puntaje; mientras se escribe a medias, ninguna lo es y manda el puntaje.
const enteras = (candidata: Candidata, escritas: readonly string[]) =>
  escritas.filter((p) => candidata.titulos.includes(p) || candidata.palabras.includes(p)).length

export function buscarEnConfiguracion(
  grupos: readonly GrupoDelNavegador[],
  texto: string,
  // Lo que se encuentra y no es de Configuración (`destinosFueraDeConfiguracion()`): el menú no lo dibuja.
  fuera: readonly DestinoFueraDelNavegador[] = [],
): ResultadoDeBusqueda[] {
  const palabras = separar(texto)
  if (palabras.length === 0) {
    return []
  }
  const aciertos = [...candidatas(grupos), ...candidatasFuera(fuera)].flatMap(
    (candidata, orden) => {
      const nota = puntaje(candidata, palabras)
      return nota === null
        ? []
        : [{ candidata, nota, orden, enteras: enteras(candidata, palabras) }]
    },
  )
  // Dos que abren la misma pantalla (la sección y su sub-sección índice): se queda la sub-sección, que dice más, con el mejor puntaje de las dos
  // y el lugar de la primera.
  const porRuta = new Map<string, (typeof aciertos)[number]>()
  for (const acierto of aciertos) {
    const previo = porRuta.get(acierto.candidata.ruta)
    if (previo === undefined) {
      porRuta.set(acierto.candidata.ruta, acierto)
    } else {
      porRuta.set(acierto.candidata.ruta, {
        candidata: acierto.candidata.esSub ? acierto.candidata : previo.candidata,
        nota: Math.min(acierto.nota, previo.nota),
        orden: previo.orden,
        enteras: Math.max(acierto.enteras, previo.enteras),
      })
    }
  }
  return [...porRuta.values()]
    .sort(
      (a, b) =>
        b.enteras - a.enteras ||
        a.nota - b.nota ||
        largoDelTitulo(a) - largoDelTitulo(b) ||
        a.orden - b.orden,
    )
    .slice(0, TOPE_DE_RESULTADOS)
    .map(({ candidata }) => ({
      clave: candidata.clave,
      camino: candidata.camino,
      ruta: candidata.ruta,
    }))
}
