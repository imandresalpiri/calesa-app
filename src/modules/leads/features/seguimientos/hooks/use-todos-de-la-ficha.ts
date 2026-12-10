'use client'

import { parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs'
import { recordarQuienAbre } from '@/shared/ui/foco-de-quien-abre'
import { abrirConVuelta, useVueltaDelFoco } from '@/shared/ui/vuelta-del-foco'
import {
  CLAVE_DE_BUSQUEDA_DE_TODOS,
  CLAVE_DE_TODOS,
  TODOS_DE_LA_FICHA,
  type TodosDeLaFicha,
} from '../../../entities/bloques-de-la-ficha'

const PARSERS = {
  [CLAVE_DE_TODOS]: parseAsStringLiteral(TODOS_DE_LA_FICHA),
  [CLAVE_DE_BUSQUEDA_DE_TODOS]: parseAsString,
}

// «Ver todos» de seguimientos o de recordatorios en la URL (`?todos=seguimientos|recordatorios`): su propia clave, para convivir con los
// modales de `?panel=` (que se abren encima). Abrir suma al historial («atrás» lo cierra; tras recargar, devuelve el foco a quien lo
// abrió). Una sola vigilancia del foco para los dos valores: comparten la clave. Lo que se busca adentro va en `?q=`: se abre con el término
// del bloque y cerrar quita las dos claves juntas.
export function useTodosDeLaFicha() {
  const [{ [CLAVE_DE_TODOS]: todos }, setTodos] = useQueryStates(PARSERS)
  useVueltaDelFoco(CLAVE_DE_TODOS, todos !== null)
  return {
    // Cuál está abierto, o ninguno.
    abierto: todos,
    // `termino`: lo que se busca en el bloque, que el drawer sigue buscando (sólo los seguimientos tienen campo).
    abrir: (cual: TodosDeLaFicha, termino: string | null = null) => {
      recordarQuienAbre()
      abrirConVuelta(
        CLAVE_DE_TODOS,
        () =>
          setTodos(
            { [CLAVE_DE_TODOS]: cual, [CLAVE_DE_BUSQUEDA_DE_TODOS]: termino },
            { history: 'push' },
          ),
        todos === cual,
      )
    },
    cerrar: () => {
      void setTodos({ [CLAVE_DE_TODOS]: null, [CLAVE_DE_BUSQUEDA_DE_TODOS]: null })
    },
  }
}

export type TodosAbiertos = ReturnType<typeof useTodosDeLaFicha>
