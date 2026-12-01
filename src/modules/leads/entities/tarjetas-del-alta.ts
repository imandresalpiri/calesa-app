// Las tarjetas de «Nuevo lead»: en qué orden se dibujan, qué campos lleva cada una y en qué columna va. Desde 64 rem son dos columnas
// (a la izquierda Contacto y Notas; a la derecha los grupos y Clasificación); debajo, una columna en este mismo orden. Un solo nivel:
// ninguna tarjeta dentro de otra, sin acordeón ni «Más datos». Nada de React.
import { agruparCampos } from '@/shared/lib/campos'
import type { CampoDeLead } from './campo'
import { campoDeNotas } from './datos-clave-del-lead'

export type TipoDeTarjetaDelAlta = 'contacto' | 'notas' | 'campos' | 'clasificacion'

export type TarjetaDelAlta = {
  // Única entre las tarjetas: la clave de React y la base del id de su título.
  clave: string
  tipo: TipoDeTarjetaDelAlta
  titulo: string
  // Lo que se lee debajo del título; null = nada.
  nota: string | null
  // Los campos del layout que dibuja (Contacto y Clasificación dibujan los fijos: van vacías).
  campos: CampoDeLead[]
  columna: 'izquierda' | 'derecha'
}

export const TITULO_DE_CONTACTO = 'Contacto'
export const TITULO_DE_NOTAS = 'Notas'
export const TITULO_DE_CLASIFICACION = 'Clasificación'
// Los campos activos sin grupo.
export const TITULO_SIN_GRUPO = 'Otros datos'
export const NOTA_DE_CONTACTO = 'Nombre y teléfono son obligatorios.'
export const NOTA_DE_OPCIONALES = 'Opcionales.'

const notaDe = (campos: readonly CampoDeLead[]) =>
  campos.some((campo) => campo.requerido) ? null : NOTA_DE_OPCIONALES

// Contacto (teléfono, nombre y extras) → Notas (el campo de notas, si está activo, fuera de su grupo) → un grupo activo por tarjeta,
// en el orden del catálogo, y los sin grupo en «Otros datos» → Clasificación (tipo y origen). Un grupo sin campos activos no sale.
export function tarjetasDelAlta(layout: readonly CampoDeLead[]): TarjetaDelAlta[] {
  const notas = campoDeNotas(layout)
  const tarjetas: TarjetaDelAlta[] = [
    {
      clave: 'contacto',
      tipo: 'contacto',
      titulo: TITULO_DE_CONTACTO,
      nota: NOTA_DE_CONTACTO,
      campos: [],
      columna: 'izquierda',
    },
  ]
  if (notas) {
    tarjetas.push({
      clave: 'notas',
      tipo: 'notas',
      titulo: TITULO_DE_NOTAS,
      nota: notaDe([notas]),
      campos: [notas],
      columna: 'izquierda',
    })
  }
  const grupos = agruparCampos(layout.filter((campo) => campo.clave !== notas?.clave))
  grupos.forEach((grupo, i) => {
    tarjetas.push({
      clave: `grupo-${String(i)}`,
      tipo: 'campos',
      titulo: grupo.nombre ?? TITULO_SIN_GRUPO,
      nota: notaDe(grupo.campos),
      campos: grupo.campos,
      columna: 'derecha',
    })
  })
  tarjetas.push({
    clave: 'clasificacion',
    tipo: 'clasificacion',
    titulo: TITULO_DE_CLASIFICACION,
    nota: null,
    campos: [],
    columna: 'derecha',
  })
  return tarjetas
}

// Los campos del layout en el orden en que se ven (el de las tarjetas): lo usan el primer error y las opciones del campo activo.
export function camposEnOrdenDeTarjetas(layout: readonly CampoDeLead[]): CampoDeLead[] {
  return tarjetasDelAlta(layout).flatMap((tarjeta) => tarjeta.campos)
}
