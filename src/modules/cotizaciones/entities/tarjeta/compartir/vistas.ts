// Las tres vistas de «Compartir la cotización», en el orden del interruptor (`role="group"`, `aria-label="Vista"`), y la tecla que mueve
// entre ellas: las flechas pasan a la vecina (al final vuelven al principio), Inicio y Fin van a la primera y a la última.
export const VISTAS = ['imagen', 'texto', 'pdf'] as const
export type VistaDeCompartir = (typeof VISTAS)[number]

export const NOMBRE_DE_LA_VISTA: Record<VistaDeCompartir, string> = {
  imagen: 'Ver la imagen',
  texto: 'Ver el texto',
  pdf: 'Ver el PDF',
}

const PASO: Readonly<Record<string, number>> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
}

// La vista a la que lleva `tecla` desde `actual`; nula si la tecla no mueve.
export function vistaVecina(actual: VistaDeCompartir, tecla: string): VistaDeCompartir | null {
  if (tecla === 'Home') return VISTAS[0]
  if (tecla === 'End') return VISTAS[VISTAS.length - 1] ?? null
  const paso = PASO[tecla]
  if (paso === undefined) return null
  const i = (VISTAS.indexOf(actual) + paso + VISTAS.length) % VISTAS.length
  return VISTAS[i] ?? null
}
