'use client'

import { diferido } from '@/shared/ui/diferido'
import { EsqueletoFormulario } from '@/shared/ui/esqueletos'

// El editor del acomodo (con dnd-kit, la rejilla del alta y sus controles de muestra): la pestaña «Alta» lo pide al montarse, el resto de
// Configuración no lo carga.
export const AcomodoDelAltaDeVehiculoDiferido = diferido(
  () => import('./acomodo-del-alta-de-vehiculo').then((modulo) => modulo.AcomodoDelAltaDeVehiculo),
  // El mismo esqueleto que el `loading.tsx` de la pestaña: llegar el código no mueve nada.
  { aviso: 'aqui', esqueleto: <EsqueletoFormulario bloques={2} campos={4} /> },
)

// El modal del campo que abre activo se pide la primera vez que se abre (`useAbiertoAlgunaVez()`): la tarjeta dibuja sólo texto.
export const ModalDelCampoActivoDiferido = diferido(
  () => import('./modal-del-campo-activo').then((modulo) => modulo.ModalDelCampoActivo),
  { aviso: 'pantalla' },
)

// El modal de los enlaces por alta, igual: la tarjeta dibuja sólo texto.
export const ModalDeEnlacesPorAltaDiferido = diferido(
  () => import('./modal-de-enlaces-por-alta').then((modulo) => modulo.ModalDeEnlacesPorAlta),
  { aviso: 'pantalla' },
)
