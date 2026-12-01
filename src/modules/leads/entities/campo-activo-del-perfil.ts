// Lo que `/perfil` › Preferencias dice del campo que abre activo (docs/GLOSARIO.md): los textos de la fila y del selector. Liviano a
// propósito (sólo tipos de afuera): lo dibuja el selector antes de que llegue su código. Cómo se arma, `campoActivoDelPerfil()`.
import type { OpcionDelCampoActivo } from './campo-activo-del-alta'

export type CampoActivoDelPerfil = {
  // Lo que eligió la persona, si sigue en el alta; nulo = manda lo de la empresa.
  elegido: OpcionDelCampoActivo | null
  // Lo de la empresa tal como abre hoy: lo guardado si sigue en el alta; si no, el teléfono principal.
  deLaEmpresa: OpcionDelCampoActivo
}

// El valor de la opción que borra la elección propia.
export const LO_DE_LA_EMPRESA = ''

// Esa opción nombra lo de la empresa.
export function textoDeLoDeLaEmpresa(perfil: CampoActivoDelPerfil): string {
  return `Lo de la empresa (${perfil.deLaEmpresa.etiqueta})`
}

// La fila «Nuevo lead abre en» de la tarjeta Preferencias.
export function textoDelCampoActivoDelPerfil(perfil: CampoActivoDelPerfil): string {
  return perfil.elegido?.etiqueta ?? textoDeLoDeLaEmpresa(perfil)
}

// Las opciones antes de leer las de hoy: lo de la empresa y lo propio, con lo que ya sabe la página.
export function opcionesConocidas(perfil: CampoActivoDelPerfil): OpcionDelCampoActivo[] {
  return [
    { valor: LO_DE_LA_EMPRESA, etiqueta: textoDeLoDeLaEmpresa(perfil) },
    ...(perfil.elegido ? [perfil.elegido] : []),
  ]
}
