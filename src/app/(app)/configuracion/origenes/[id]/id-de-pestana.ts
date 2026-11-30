import { idDeLaPestana } from '@/shared/ui/id-de-la-pestana'

// Las pestañas de la página de un origen llevan `id`: lo que abren (el editor de Fases) se nombra con ellas.
export const PREFIJO_DE_PESTANA_DEL_ORIGEN = 'pestana-del-origen'

export const idDeLaPestanaDelOrigen = (clave: string): string =>
  idDeLaPestana(PREFIJO_DE_PESTANA_DEL_ORIGEN, clave)
