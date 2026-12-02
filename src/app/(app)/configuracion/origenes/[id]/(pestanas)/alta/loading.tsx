import { EsqueletoFormulario } from '@/shared/ui/esqueletos'

// Sin importar `@/modules/vehiculos`: el esqueleto no carga el barril de pantallas. El mismo que muestra el editor diferido mientras llega su código.
export default function CargandoAltaDelOrigen() {
  return <EsqueletoFormulario bloques={2} campos={4} />
}
