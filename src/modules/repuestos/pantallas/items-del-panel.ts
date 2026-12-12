// Pantalla del área `items` de `repuestos`: lo del panel de un ítem (`?item=<id>`, en la hoja del proyecto y en la Cadena) que dibuja el área: el marco del panel, la columna de lo del ítem (cabecera, estado, datos del pedido y transporte), la tarjeta «Imágenes» y la línea de
// «Vehículo · Cliente». Sólo `src/app` importa este archivo (`.claude/rules/modulos.md`).
export {
  ColumnaDelItemDiferida,
  ItemEnDosColumnasDiferido,
  TarjetaDeImagenesDiferida,
} from '../features/items/components/diferidos'
export { UbicacionDelItem } from '../features/items/components/ubicacion-del-item'
export type { LecturaDelItem } from '../features/items/components/columna-del-item'
