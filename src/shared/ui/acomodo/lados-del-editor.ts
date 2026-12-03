import type { Alineacion } from '@/shared/lib/rejilla/grupos'
import type { AcomodoDelAlta } from '@/shared/lib/acomodo/forma'
import {
  cambiarAlineacionDeCampo,
  cambiarAlineacionDeLosCampos,
  cambiarAlineacionDeTarjeta,
} from '@/shared/lib/acomodo/edicion-de-la-alineacion'
import type { Edicion, NombresDelAcomodo } from '@/shared/lib/acomodo/edicion'

type Contexto = {
  trabajo: AcomodoDelAlta
  nombres: NombresDelAcomodo
  aplicar: (edicion: Edicion) => void
}

// De qué lado va cada pieza del acomodo, elegido en el inspector. Nulo: como el formulario (una tarjeta) o como su tarjeta (un control).
export function ladosDelEditor({ trabajo, nombres, aplicar }: Contexto) {
  return {
    cambiarAlineacionDeTarjeta: (id: string, valor: Alineacion | null) => {
      aplicar(cambiarAlineacionDeTarjeta(trabajo, id, valor, nombres))
    },
    cambiarAlineacionDeLosCampos: (id: string, valor: Alineacion) => {
      aplicar(cambiarAlineacionDeLosCampos(trabajo, id, valor, nombres))
    },
    cambiarAlineacionDeCampo: (clave: string, valor: Alineacion | null) => {
      aplicar(cambiarAlineacionDeCampo(trabajo, clave, valor, nombres))
    },
  }
}
