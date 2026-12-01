'use client'

import type { Route } from 'next'
import { useRouter } from 'next/navigation'
import { avisarExito } from '@/shared/ui/toasts'
import { textoDeLeadGuardado } from '../../../entities/alta'
import {
  rutaDeAccionSobreUnLead,
  rutaDeLosSeguimientosDeUnLead,
} from '../../../entities/ruta-de-accion-de-lead'
import { recordarLeadCreado, recordarLeadTomado } from './lead-creado-en-memoria'
import type { Despues, Guardado } from './use-alta-de-lead'
import type { TrasElEnvio } from './use-tras-el-envio'
import type { usePanelDeAlta } from './use-panel-de-alta'

type Args = {
  panel: Pick<ReturnType<typeof usePanelDeAlta>, 'paraElegir' | 'elegirElCreado' | 'mostrarCreado'>
  // `leads.editar` (con el alcance que sea): recién creado, el lead es de quien lo guardó, así que puede anotar en él.
  puedeEditar: boolean
  despues: TrasElEnvio['despues']
  // El alta queda abierta y vacía: el foco vuelve al campo que abre activo cuando los campos dejan de estar deshabilitados.
  pedirFoco: () => void
  // El alta se cierra porque se abre otra cosa (otro modal, la ficha): el foco no vuelve a quien la abrió.
  pasarAOtroPanel: () => void
}

// Lo que pasa al guardar «Nuevo lead». Con `?elegir=` (el «+» del cliente de la hoja de cotizar, repuestos, un turno) el aviso va sin «Abrir ficha»
// —salir dejaría lo de la pantalla a medias— y la pantalla elige al creado, cerrando el alta. Sin él, según cómo se guardó: «Crear lead» abre
// «Lead creado»; `Ctrl/Cmd+S` avisa con «Abrir ficha» (a sus seguimientos: todavía no tiene ninguno) y deja el alta vacía para el siguiente;
// `Ctrl/Cmd+Enter` va a anotar el primer seguimiento en la ficha (sin `leads.editar`, o sin conexión, abre «Lead creado»). Todo sale cuando el
// envío terminó (`despues`, 9-7).
export function useAlGuardarDelAlta({
  panel,
  puedeEditar,
  despues,
  pedirFoco,
  pasarAOtroPanel,
}: Args) {
  const router = useRouter()

  function mostrarCreado({ id, nombre, numeros, adoptado }: Guardado) {
    // Uno tomado del limbo conserva su nombre, no el escrito: «Lead tomado» lo lee de la base.
    if (adoptado) {
      recordarLeadTomado(id)
    } else {
      recordarLeadCreado({ id, nombre, numeros, adoptado, enCartera: true })
    }
    pasarAOtroPanel()
    panel.mostrarCreado(id)
  }

  return (guardado: Guardado, como: Despues) => {
    const { id } = guardado
    const texto = textoDeLeadGuardado(guardado)
    if (panel.paraElegir !== null) {
      despues(() => {
        avisarExito(texto)
        panel.elegirElCreado(id)
      })
      return
    }
    if (como === 'otro') {
      despues(() => {
        avisarExito(texto, {
          etiqueta: 'Abrir ficha',
          sale: true,
          alHacer: () => {
            router.push(rutaDeLosSeguimientosDeUnLead(id) as Route)
          },
        })
      })
      pedirFoco()
      return
    }
    despues(() => {
      // Sin red, Next recargaría en blanco: queda «Lead creado», que ofrece lo mismo.
      if (como === 'seguimiento' && puedeEditar && navigator.onLine) {
        avisarExito(texto)
        pasarAOtroPanel()
        // Reemplaza la entrada del alta: «atrás» vuelve a donde se estaba, no al alta vacía.
        router.replace(rutaDeAccionSobreUnLead('anotar-seguimiento', id) as Route)
        return
      }
      mostrarCreado(guardado)
    })
  }
}
