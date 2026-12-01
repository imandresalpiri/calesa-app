'use client'

import { useState } from 'react'
import { useAtajo } from '@/shared/ui/atajos'
import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { usePanelDeAlta } from '../hooks/use-panel-de-alta'
import type { PermisosDelAlta } from './alta-cargada'
import { AltaConDatos, ModalDeLeadCreado, adelantarElAlta } from './diferidos'
import { MarcoDelAlta } from './marco-del-alta'

// El último lead de «Lead creado»: mientras el modal se va (la URL ya no lo trae) sigue dibujando el mismo.
function useUltimoCreado(creado: string | null): string | null {
  const [ultimo, setUltimo] = useState(creado)
  if (creado !== null && creado !== ultimo) {
    setUltimo(creado)
  }
  return creado ?? ultimo
}

// «Nuevo lead»: la tecla N y el modal (`?panel=nuevo-lead`), desde cualquier pantalla, y lo que le sigue, «Lead creado»
// (`?panel=lead-creado&para=<id>`). El botón no es de acá: es «Nuevo» de la barra superior (`src/app/(app)/_shell/nuevo/`), que lo abre con
// `useAbrirNuevoLead()`. Sólo se monta con `leads.crear`: sin él no hay atajo ni URL que abra nada. Acá vive sólo lo que hace falta para
// abrirlo: el marco (el único modal, cerrado hasta que se pide) y, de ahí, lo demás (incluida la lectura del contexto del alta) llega con
// el primer clic, la primera `N` o una URL que ya lo trae abierto. Los permisos los pasa el layout: dentro de `leads` nadie pregunta por
// el rol.
//
// `N` abre «Nuevo lead» donde la pantalla no tiene un «nuevo» propio: de respaldo mientras está cerrado (una pantalla que registra el suyo
// gana). Con «Lead creado» abierto es «Crear otro lead». Con el alta abierta responde de verdad y no hace nada: ninguna otra `N` se cuela.
export function AltaDeLead(permisos: PermisosDelAlta) {
  const panel = usePanelDeAlta()
  const montado = useAbiertoAlgunaVez(panel.abierto)
  const creado = useUltimoCreado(panel.creado)
  useAtajo(
    'nuevo',
    () => {
      if (panel.abierto) {
        return
      }
      adelantarElAlta()
      if (panel.creado === null) {
        panel.abrir()
      } else {
        panel.abrirOtro()
      }
    },
    true,
    { respaldo: !panel.abierto && panel.creado === null },
  )
  return (
    <MarcoDelAlta>
      {montado ? <AltaConDatos {...permisos} /> : null}
      {creado === null ? null : (
        <ModalDeLeadCreado
          id={creado}
          abierto={panel.creado !== null}
          puedeEditar={permisos.puedeEditar}
          alCerrar={panel.cerrarCreado}
          alCrearOtro={() => {
            adelantarElAlta()
            panel.abrirOtro()
          }}
        />
      )}
    </MarcoDelAlta>
  )
}
