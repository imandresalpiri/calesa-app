import { EsqueletoDeFichaEnDosColumnas } from '@/shared/ui/ficha-en-bloques/esqueleto-de-ficha-en-dos-columnas'

// Mientras llega la ficha del lead: su forma en dos columnas (el lateral a la derecha, como la ficha). Por su ruta, no por el barril (que trae componentes de cliente).
export default function CargandoLead() {
  return <EsqueletoDeFichaEnDosColumnas ladoDelLateral="derecha" conCabecera />
}
