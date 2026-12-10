// Qué se ve arriba del menú lateral (docs/GLOSARIO.md › «Logo del menú lateral»): logo y nombre, sólo el logo o sólo el nombre. Lo elige la empresa
// (`ajustes_empresa.menu_mostrar`); lo dibujan el marco (`src/app`) y la muestra de la tarjeta «Menú lateral» (`empresa`), por eso vive aquí. Los mismos
// valores que el `check` de la columna. Puro.

export const MOSTRAR_EN_EL_MENU = ['logo_y_nombre', 'solo_logo', 'solo_nombre'] as const
export type MostrarEnElMenu = (typeof MOSTRAR_EN_EL_MENU)[number]

// El de fábrica: lo de siempre, el logo con el nombre al lado.
export const MOSTRAR_DE_FABRICA: MostrarEnElMenu = 'logo_y_nombre'

// Cómo se nombra cada uno en el selector y en la tarjeta.
export const NOMBRE_DE_MOSTRAR: Record<MostrarEnElMenu, string> = {
  logo_y_nombre: 'Logo y nombre',
  solo_logo: 'Sólo el logo',
  solo_nombre: 'Sólo el nombre',
}

export function esMostrarEnElMenu(valor: unknown): valor is MostrarEnElMenu {
  return MOSTRAR_EN_EL_MENU.some((mostrar) => mostrar === valor)
}

// La inicial del nombre, la que va en el cuadrado con el menú plegado: el primer grafema (una letra con tilde o un emoji enteros), en mayúscula.
export function inicialDelNombre(nombre: string): string {
  const limpio = nombre.trim()
  const [primero] = new Intl.Segmenter('es', { granularity: 'grapheme' }).segment(limpio)
  return primero ? primero.segment.toLocaleUpperCase('es') : ''
}

// El logo, tal como está: con archivo que se pudo cargar, sin ninguno (la empresa no subió logo) o con un archivo que no cargó.
export type EstadoDelLogo = 'listo' | 'ninguno' | 'caido'

export type ComoSeDibuja = {
  // `propio`: el archivo; `glifo`: el glifo neutro con el color de la marca; nulo: ningún logo (plegado, la inicial en su lugar).
  logo: 'propio' | 'glifo' | null
  // `lector`: el nombre queda en el DOM sólo para el lector de pantalla.
  nombre: 'visible' | 'lector'
  // El logo, más ancho que el cuadrado: hasta el ancho del menú, con su proporción y el alto de siempre.
  ancho: boolean
}

// Cómo se dibuja el encabezado del menú desplegado. «Sólo el logo» sin ningún logo se dibuja como «Logo y nombre» (el glifo solo no dice de quién es) y un
// archivo que no cargó deja el nombre: nunca queda un encabezado sin identidad. Plegado se ve sólo `logo` o, si es nulo, la inicial.
export function comoSeDibuja(mostrar: MostrarEnElMenu, estado: EstadoDelLogo): ComoSeDibuja {
  if (mostrar === 'solo_nombre' || estado === 'caido') {
    return { logo: null, nombre: 'visible', ancho: false }
  }
  if (estado === 'ninguno') {
    return { logo: 'glifo', nombre: 'visible', ancho: false }
  }
  return mostrar === 'solo_logo'
    ? { logo: 'propio', nombre: 'lector', ancho: true }
    : { logo: 'propio', nombre: 'visible', ancho: false }
}
