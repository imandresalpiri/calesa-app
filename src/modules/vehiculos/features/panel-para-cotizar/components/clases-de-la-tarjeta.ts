// La tarjeta del vehículo de la hoja de cotizar (docs/GLOSARIO.md › «Tarjeta del vehículo»): una caja de 4 rem de alto siempre (con y sin vehículo, con y sin título, con
// y sin avisos; en rem, crece con la letra), así elegir uno o que lleguen sus avisos no la mueve ni mueve la hoja. Adentro, la barra que abre el panel ocupa lo que sobra y a la
// derecha va el botón de los avisos. La barra es la de la captura de la v1: el acento muy suave de fondo y de borde.
export const CAJA_DE_LA_TARJETA = 'flex h-16 w-full min-w-0 items-stretch gap-2'
export const CLASE_DE_LA_BARRA =
  '@container flex min-w-0 flex-1 items-center gap-3 rounded-(--radius-card) border border-(--color-primario)/30 bg-(--color-primario-soft) px-3 py-2 text-left text-(length:--text-sm)'
