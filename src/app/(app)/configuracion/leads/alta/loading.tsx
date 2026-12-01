import { EsqueletoFormulario } from '@/shared/ui/esqueletos'

// Sin importar `@/modules/leads`: el esqueleto no carga el barril de pantallas. El mismo que muestra el editor diferido mientras llega su código.
export default function CargandoAltaDeLeads() {
  return <EsqueletoFormulario bloques={2} campos={4} />
}
