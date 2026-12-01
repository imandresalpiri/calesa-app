'use client'

import { diferido } from '@/shared/ui/diferido'
import { EsqueletoFormulario } from '@/shared/ui/esqueletos'

// El editor del acomodo (con dnd-kit, la rejilla del alta y sus controles de muestra): la página lo pide al montarse, el resto de Configuración no lo carga.
export const AcomodoDelAltaDiferido = diferido(
  () => import('./acomodo-del-alta').then((modulo) => modulo.AcomodoDelAlta),
  // El mismo esqueleto que el `loading.tsx` de la página: llegar el código no mueve nada.
  { aviso: 'aqui', esqueleto: <EsqueletoFormulario bloques={2} campos={4} /> },
)
