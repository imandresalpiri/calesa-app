// Las tres vistas de «Compartir la cotización», en el orden del interruptor (`role="group"`, `aria-label="Vista"`), la tecla que mueve
// entre ellas (las flechas pasan a la vecina y al final vuelven al principio; Inicio y Fin van a la primera y a la última) y en cuál se abre
// (docs/GLOSARIO.md › «Vista por defecto de compartir»). El tipo vive en shared: lo eligen también `equipo` (la preferencia) y `empresa`.
import {
  NOMBRE_CORTO_DE_LA_VISTA,
  VISTA_DE_COMPARTIR_DE_FABRICA,
  VISTAS_DE_COMPARTIR,
  type VistaDeCompartir,
} from '@/shared/lib/vista-de-compartir'

export const VISTAS = VISTAS_DE_COMPARTIR
export type { VistaDeCompartir }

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

// Lo que llega con los datos de la apertura: la de quien mira (nula = la de la empresa) y la de la empresa.
export type VistaPorDefecto = {
  deLaPersona: VistaDeCompartir | null
  deLaEmpresa: VistaDeCompartir
}

// En qué vista abre: la de la persona; si no eligió, la de la empresa (que siempre tiene una: de fábrica, la imagen). El PDF se pide a la red:
// sin `pdfPosible` (sin conexión) abre en la imagen y lo dice (`cayoAImagen`). La imagen y el texto se arman con lo que ya llegó.
export function vistaAlAbrir({
  deLaPersona,
  deLaEmpresa,
  pdfPosible,
}: VistaPorDefecto & { pdfPosible: boolean }): {
  vista: VistaDeCompartir
  cayoAImagen: boolean
} {
  const vista = deLaPersona ?? deLaEmpresa
  return vista === 'pdf' && !pdfPosible
    ? { vista: VISTA_DE_COMPARTIR_DE_FABRICA, cayoAImagen: true }
    : { vista, cayoAImagen: false }
}

// Lo que elige la tuerca: una de las tres vistas o «Lo de la empresa» (borra la preferencia).
export const LO_DE_LA_EMPRESA = 'empresa'
export type OpcionDeLaVistaPorDefecto = VistaDeCompartir | typeof LO_DE_LA_EMPRESA

// Las líneas de la tuerca («Abrir siempre en»), en el orden del interruptor y al final la de la empresa, que dice cuál es.
export function opcionesDeLaVistaPorDefecto(
  deLaEmpresa: VistaDeCompartir,
): { valor: OpcionDeLaVistaPorDefecto; etiqueta: string }[] {
  return [
    ...VISTAS.map((vista) => ({ valor: vista, etiqueta: NOMBRE_CORTO_DE_LA_VISTA[vista] })),
    {
      valor: LO_DE_LA_EMPRESA,
      etiqueta: `Lo de la empresa (${NOMBRE_CORTO_DE_LA_VISTA[deLaEmpresa]})`,
    },
  ]
}
