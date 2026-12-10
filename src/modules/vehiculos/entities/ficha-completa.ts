// Los grupos de la ficha completa de un vehículo (docs/GLOSARIO.md › «Ficha completa (del vehículo)»): primero los datos comunes («Datos
// principales», sin el título, y «Precio») y después los grupos del layout del origen, en su orden. Lo que no tiene grupo va en «Otros datos», o en un
// único «Datos» si el origen no tiene ningún grupo con nombre. Dentro de cada grupo, lo lleno en su orden y lo vacío al final. Sin I/O.
import { agruparCampos, valorMostrado, type CampoMostrable } from '@/shared/lib/campos'
import type { ValorMostrado } from '@/shared/lib/campos'
import type { CategoriaDeVehiculo } from './campo'
import { camposComunes, valorComun, type BloqueComun } from './comunes'
import type { Vehiculo } from './vehiculo'

// Un campo del layout como llega de `origenes`, que este módulo no importa.
export type CampoDeLaFicha = CampoMostrable & {
  clave: string
  etiqueta: string
  grupo: string | null
  ordenDelGrupo: number | null
  activo: boolean
}

// Un sí o no se dibuja como insignia: por eso viaja aparte del texto.
export type ValorDeLaFicha = ValorMostrado | { tipo: 'si_no'; valor: boolean }

export type DatoDeLaFicha = {
  clave: string
  etiqueta: string
  valor: ValorDeLaFicha
  // Ocupa la fila entera de la rejilla.
  aLoAncho: boolean
  // Se muestra cortado, con «Ver todo».
  cortado: boolean
}

export type GrupoDeLaFicha = {
  // Única en la ficha: un grupo del layout puede llamarse como uno de los comunes.
  id: string
  titulo: string
  datos: DatoDeLaFicha[]
}

export const LARGO_A_LO_ANCHO = 80
export const LARGO_PARA_CORTAR = 360
export const LINEAS_ANTES_DE_CORTAR = 6

type Contexto = {
  tipoDeOrigen: 'subasta' | 'manual'
  campos: readonly CampoDeLaFicha[]
  categorias: readonly CategoriaDeVehiculo[]
  locale?: string
  zona?: string
}

const TITULO_DE_COMUNES: Record<BloqueComun, string> = {
  principales: 'Datos principales',
  precio: 'Precio',
}

function dato(
  clave: string,
  etiqueta: string,
  valor: ValorDeLaFicha,
  textoLargo = false,
): DatoDeLaFicha {
  const texto = valor.tipo === 'texto' ? valor.texto : null
  return {
    clave,
    etiqueta,
    valor,
    aLoAncho: texto !== null && (textoLargo || texto.length > LARGO_A_LO_ANCHO),
    cortado:
      texto !== null &&
      (texto.length > LARGO_PARA_CORTAR || texto.split('\n').length > LINEAS_ANTES_DE_CORTAR),
  }
}

// Lo lleno primero y lo vacío al final, sin cambiar el orden entre los de cada lado.
function vaciosAlFinal(datos: DatoDeLaFicha[]): DatoDeLaFicha[] {
  return [
    ...datos.filter((uno) => uno.valor.tipo !== 'vacio'),
    ...datos.filter((uno) => uno.valor.tipo === 'vacio'),
  ]
}

function grupoComun(bloque: BloqueComun, vehiculo: Vehiculo, contexto: Contexto): GrupoDeLaFicha {
  const datos = camposComunes(contexto.tipoDeOrigen)
    .filter((campo) => campo.bloque === bloque && campo.clave !== 'titulo')
    .map((campo) => {
      const crudo = vehiculo[campo.clave]
      const valor: ValorDeLaFicha =
        campo.tipo === 'si_no' && typeof crudo === 'boolean'
          ? { tipo: 'si_no', valor: crudo }
          : valorComun(campo, vehiculo, {
              categorias: contexto.categorias,
              ...(contexto.locale === undefined ? {} : { locale: contexto.locale }),
            })
      return dato(campo.clave, campo.etiqueta, valor)
    })
  return { id: `comun:${bloque}`, titulo: TITULO_DE_COMUNES[bloque], datos: vaciosAlFinal(datos) }
}

function gruposDelLayout(vehiculo: Vehiculo, contexto: Contexto): GrupoDeLaFicha[] {
  const grupos = agruparCampos(contexto.campos)
  const sinNombre = grupos.some((grupo) => grupo.nombre !== null) ? 'Otros datos' : 'Datos'
  const formato = {
    ...(contexto.locale === undefined ? {} : { locale: contexto.locale }),
    ...(contexto.zona === undefined ? {} : { zona: contexto.zona }),
  }
  return grupos.map((grupo) => ({
    id: `layout:${grupo.nombre ?? ''}`,
    titulo: grupo.nombre ?? sinNombre,
    datos: vaciosAlFinal(
      grupo.campos.map((campo) => {
        const crudo = vehiculo.atributos[campo.clave]
        const valor: ValorDeLaFicha =
          campo.tipo === 'booleano' && typeof crudo === 'boolean'
            ? { tipo: 'si_no', valor: crudo }
            : valorMostrado(campo, crudo, formato)
        return dato(campo.clave, campo.etiqueta, valor, campo.tipo === 'texto_largo')
      }),
    ),
  }))
}

/** Todos los datos del vehículo, agrupados y en el orden en que los muestra la ficha completa. */
export function gruposDeLaFichaCompleta(vehiculo: Vehiculo, contexto: Contexto): GrupoDeLaFicha[] {
  return [
    grupoComun('principales', vehiculo, contexto),
    grupoComun('precio', vehiculo, contexto),
    ...gruposDelLayout(vehiculo, contexto),
  ]
}
