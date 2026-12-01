// La jerarquía de un vehículo de subasta en la lista: el nombre manda; la cuenta regresiva del cierre y el «Costo estimado» le siguen, en un tamaño entre el del
// nombre (`--text-base`) y el de las demás filas (`--text-sm`), sacado de los dos tokens. Tarjeta y tabla comparten estas clases.
export const TAMANO_DE_LA_JERARQUIA = 'text-[length:calc((var(--text-sm)+var(--text-base))/2)]'

// La cuenta regresiva del cierre: protagonista, siempre en una línea y con texto además del color (`CuentaRegresivaDelCierre`).
export const CLASES_DE_LA_CUENTA = `${TAMANO_DE_LA_JERARQUIA} font-semibold`

// El «Costo estimado» en un origen de subasta: destacado sobre las filas de datos.
export const CLASES_DEL_COSTO_DESTACADO = `${TAMANO_DE_LA_JERARQUIA} font-medium`

// El encabezado de la columna con la cuenta regresiva del cierre (glosario «Cierre (de una subasta)»).
export const ROTULO_DEL_CIERRE = 'Cierre'
