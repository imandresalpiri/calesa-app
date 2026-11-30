// Las medidas del bloque «Cliente» de la cabecera de la unidad, compartidas por el bloque, cada estado y su esqueleto: miden lo mismo y nada salta.
// Desde 56 rem de la unidad (la cabecera en una línea, `h-20`), un ancho fijo; debajo, todo el ancho (lo pone la cabecera).
export const CAJA_DEL_CLIENTE = 'grid min-w-0 gap-1 @min-[56rem]/unidad:w-[17rem]'

// El primer renglón: «Cliente · <nombre>».
export const RENGLON_DEL_NOMBRE = 'h-5 truncate text-(length:--text-sm) text-(--color-ink-soft)'

// El segundo renglón (el principal con sus acciones, o el estado): del alto de un blanco táctil.
export const RENGLON_DEL_TELEFONO = 'flex h-[44px] min-w-0 items-center gap-1 md:h-8'

// Cada acción de un teléfono (copiar, WhatsApp, llamar) y «+N»: 44 px en el celular.
export const TAMANO_DEL_ICONO = 'size-[44px] shrink-0 md:size-8'
