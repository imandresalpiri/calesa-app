// Composición de el área `aduana` de `logistica` en el navegador (6.09): lo que los componentes de cliente leen con la sesión de quien mira. Sólo la importa `features/aduana/`; no sale
// por la raíz (`composicion.ts` es de servidor).
export {
  leerAduanaDeLaUnidad,
  NO_SE_CARGO_LA_ADUANA,
  type AduanaDeLaUnidad,
} from '../../infra/aduana/unidad.client'
export {
  leerVehiculosParaDeclarar,
  type PedidoParaElegir,
} from '../../infra/aduana/para-elegir.client'
