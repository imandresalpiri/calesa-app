import type { Direccion } from '@/shared/lib/rejilla/rejilla'
import type {
  AcomodoDelAlta,
  AnchoDelCampo,
  PiezaDelAcomodo,
} from '../../../entities/acomodo-del-alta'
import {
  cambiarAnchoDeCampo,
  cambiarAnchoDeCampoUnPaso,
  moverCampo,
  moverCampoConTeclas,
  type DestinoDelCampo,
} from '../../../entities/edicion-de-los-campos'
import type { Edicion, NombresDelAcomodo } from '../../../entities/edicion-del-acomodo'

type Contexto = {
  trabajo: AcomodoDelAlta
  nombres: NombresDelAcomodo
  aplicar: (edicion: Edicion) => void
  // Aplica y, si cambió, deja el foco en la pieza (con el teclado).
  conFoco: (edicion: Edicion, pieza: PiezaDelAcomodo) => void
}

// Lo que el editor del acomodo hace con los controles: moverlos (arrastrando, con «Tarjeta» del inspector o con Alt+flechas) y cambiar su ancho.
export function camposDelEditor({ trabajo, nombres, aplicar, conFoco }: Contexto) {
  return {
    moverCampo: (clave: string, destino: DestinoDelCampo) => {
      aplicar(moverCampo(trabajo, clave, destino, nombres))
    },
    moverCampoConTeclas: (clave: string, direccion: Direccion) => {
      conFoco(moverCampoConTeclas(trabajo, clave, direccion, nombres), { tipo: 'campo', clave })
    },
    cambiarAnchoDeCampo: (clave: string, ancho: AnchoDelCampo) => {
      aplicar(cambiarAnchoDeCampo(trabajo, clave, ancho, nombres))
    },
    cambiarAnchoDeCampoUnPaso: (clave: string, paso: -1 | 1) => {
      aplicar(cambiarAnchoDeCampoUnPaso(trabajo, clave, paso, nombres))
    },
  }
}
