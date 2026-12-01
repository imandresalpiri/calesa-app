// «Compartir la cotización» en la URL: `?panel=compartir` en el detalle y `?panel=compartir&para=<id>` en la lista (y donde se abra una cotización que no es la de la
// página). La vista (imagen, texto o PDF) no va en la URL: cada apertura empieza en la imagen. Sin imports: lo leen los diálogos y quien los abre.
export const PANEL_DE_COMPARTIR = 'compartir'

// Si lo que nombra `?para=` puede ser el id de una cotización (un guid): si no, el panel dice «No tienes acceso» sin pedir nada. Sin Zod: va en la carga en frío de la lista.
const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const esIdDeCotizacion = (texto: string | null): texto is string =>
  texto !== null && GUID.test(texto)

// «Compartir» de un vehículo (el «⋯» de la lista y de la ficha): `?panel=compartir-vehiculo&para=<id del vehículo>`. Es el mismo modal, con otro nombre de panel porque `?para=`
// de `compartir` es el id de una cotización y un guid no dice de cuál de las dos cosas es. Con cotización, abre con la suya; sin ninguna, en las fotos.
export const PANEL_DE_COMPARTIR_DEL_VEHICULO = 'compartir-vehiculo'
