'use client'

import { diferido } from '@/shared/ui/diferido'
import { Skeleton } from '@/shared/ui/skeleton'

// «Agregar teléfono» se pide recién al abrirse: «Datos» no carga su código para mostrar la lista. Se
// monta con `useAbiertoAlgunaVez()`.
export const ModalDeExtraDiferido = diferido(() =>
  import('./modal-de-extra').then((modulo) => modulo.ModalDeExtra),
)

// El panel de edición abierto desde el «⋯» de la lista o del kanban (con el formulario y la lectura del lead) se pide al abrirse: el
// listado no carga su código para dibujar las filas. Se monta con `useAbiertoAlgunaVez()`.
export const EdicionFueraDeLaFichaDiferida = diferido(
  () => import('./edicion-fuera-de-la-ficha').then((modulo) => modulo.EdicionFueraDeLaFicha),
  { aviso: 'pantalla' },
)

// «Ver más» de los datos del lead (los grupos del layout y los teléfonos) se pide al abrirse: no viaja en el documento de la ficha. Se monta
// con `useAbiertoAlgunaVez()`; sin red, lo dice sobre la pantalla con «Reintentar».
export const ModalDeDatosDelLeadDiferido = diferido(
  () => import('./modal-de-datos-del-lead').then((modulo) => modulo.ModalDeDatosDelLead),
  { aviso: 'pantalla' },
)

// «Información del lead» (el ⓘ de «Datos») se pide al abrirse: la ficha está al borde de su presupuesto de JS. Se monta con
// `useAbiertoAlgunaVez()`; sin red, lo dice sobre la pantalla con «Reintentar».
export const ModalDeInformacionDelLeadDiferido = diferido(
  () =>
    import('./modal-de-informacion-del-lead').then((modulo) => modulo.ModalDeInformacionDelLead),
  { aviso: 'pantalla' },
)

// El cuerpo de la ficha del cliente por trabajo se pide al dibujarla: `/leads/[id]` está al borde de su presupuesto de JS y la visita normal no lo usa. El
// esqueleto sale del servidor (`enFrio`); si el código no llega, en su lugar queda sólo el aviso con «Reintentar».
export const DatosDelClientePorTrabajoDiferidos = diferido(
  () =>
    import('./datos-del-cliente-por-trabajo').then((modulo) => modulo.DatosDelClientePorTrabajo),
  {
    aviso: 'aqui',
    respaldo: () => null,
    enFrio: () => (
      <div role="status" aria-busy="true" aria-label="Cargando los datos" className="grid gap-5">
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    ),
  },
)
