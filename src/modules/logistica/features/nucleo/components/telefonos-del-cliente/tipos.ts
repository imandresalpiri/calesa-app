import type { TelefonoDelCliente } from '../../../../entities/nucleo/telefonos-del-cliente'

// Un teléfono del cliente con cómo se muestra (`telefonoParaMostrar` de `leads`, que arma `src/app`: `logistica` no depende de `leads`).
export type TelefonoParaMostrar = TelefonoDelCliente & { mostrado: string }

// Lo que dibuja el bloque «Cliente»: el error de la lectura (con «Reintentar»), sin lead vinculado, el lead en la papelera o en limbo, o el
// cliente con sus teléfonos (el principal primero) y, si quien mira puede abrir su ficha, a qué lead ir. «Nada que mostrar» no llega acá: no se monta el bloque.
export type EstadoDeTelefonosDelCliente =
  | { tipo: 'error' }
  | { tipo: 'sin_cliente' }
  | { tipo: 'no_disponible' }
  | { tipo: 'cliente'; nombre: string; leadId: string | null; telefonos: TelefonoParaMostrar[] }
