// Composición del área `tarjeta` en el navegador para «Compartir la cotización»: los datos, lo de artes, la imagen de la tarjeta, las fotos. Aparte
// de `composicion.client.ts`: la importa sólo el panel (diferido), y ninguna pantalla en frío paga estas lecturas (`docs/LECCIONES.md` › «Módulos y JS en frío»).
export {
  adelantarLaImagen,
  apilarImagenes,
  MENSAJE_SIN_ACCESO,
  MENSAJE_SIN_LA_PLANTILLA,
  pedirElArteParaCompartir,
  pedirElDocumentoDelArte,
  pedirLaCotizacionDelVehiculo,
  pedirLaFoto,
  pedirLaImagenParaCompartir,
  pedirLasFotos,
  pedirLosDatos,
  tomarLaAdelantada,
} from '../../infra/tarjeta/compartir.client'
export { armarElCollage } from '../../infra/tarjeta/collage.client'
