// Las vistas del editor de la hoja (es el valor de `?vista=`): el celular (412 px), la laptop (1280), la pantalla grande (1920) y el celular con el texto al
// doble (`200`: 206 px con `zoom: 2`). Se edita en cualquiera. Sin `?vista=`, la que corresponde al ancho de la ventana (`vistaParaLaPantalla()`).
export const ANCHOS_DE_LA_VISTA_PREVIA = ['412', '1280', '1920', '200'] as const
export type AnchoDeLaVistaPrevia = (typeof ANCHOS_DE_LA_VISTA_PREVIA)[number]

export const NOMBRES_DE_LAS_VISTAS: Record<AnchoDeLaVistaPrevia, string> = {
  '412': 'Celular',
  '1280': 'Laptop',
  '1920': 'Grande',
  '200': 'Texto al 200 %',
}

// Desde qué ancho de ventana se edita (el de la pestaña Tarjeta): por debajo, la hoja a 412 en sólo lectura.
export const ANCHO_DEL_EDITOR_DE_LA_HOJA = '(min-width: 1024px)'
export const SOLO_EN_PANTALLA_ANCHA = 'Este editor se usa en una pantalla de al menos 1.024 px.'

// Lo que mide el hijo que se dibuja (en px, con la letra del navegador de siempre) y su zoom: «Texto al 200 %» es un celular de 412 con la letra al doble, o sea
// 206 px al doble. Las anchas crecen con la letra (`conLaLetra`, de `<MarcoEscalado>`): la hoja deja de apilar en 64 rem y tiene que hacerlo con cualquiera. Los
// celulares no: apilan siempre, y más anchos se leerían más chicos.
export type MedidaDeLaVista = { ancho: number; zoom: number; conLaLetra?: true }
export const MEDIDAS_DE_LAS_VISTAS: Record<AnchoDeLaVistaPrevia, MedidaDeLaVista> = {
  '412': { ancho: 412, zoom: 1 },
  '1280': { ancho: 1280, zoom: 1, conLaLetra: true },
  '1920': { ancho: 1920, zoom: 1, conLaLetra: true },
  '200': { ancho: 206, zoom: 2 },
}

// La vista sin `?vista=`: la grande con una ventana de 1920 px o más, la laptop desde 1024 (desde donde se edita) y, si no, el celular en sólo lectura. Sale
// de la ventana, nunca del ancho que deja el drawer: el lienzo se achica, no cambia de vista. Editar en «Celular» sólo se elige a propósito: apila.
export function vistaParaLaPantalla(anchoDeLaVentana: number): AnchoDeLaVistaPrevia {
  if (anchoDeLaVentana >= 1920) return '1920'
  return anchoDeLaVentana >= 1024 ? '1280' : '412'
}
