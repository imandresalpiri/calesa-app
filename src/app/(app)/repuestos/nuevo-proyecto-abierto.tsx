'use client'

import { useMemo } from 'react'
import { useAbrirAltaParaElegir } from '@/modules/leads/pantallas/proyecto-de-repuestos'
import {
  CLAVE_DE_LEAD_DEL_PROYECTO,
  DrawerDeNuevoProyecto,
  type DondePuedeDestrabar,
  type LeadDeLaUrl,
  type PestanaDelAlta,
} from '@/modules/repuestos/pantallas/proyectos-nuevo'
import { fuentesDelAlta, leerLeadDelVehiculo, type LeadsDeQuienMira } from './fuentes-del-alta'
import { recordarElOrigen } from './recordar-el-origen'

export type PropsDelNuevoProyectoAbierto = {
  abierto: boolean
  alCerrar: () => void
  apertura: number
  vehiculoInicial: { id: string; titulo: string; origenId?: string } | null
  avisoDelVehiculo: string | null
  // Lo que quien mira puede con los leads: lo decide `page.tsx` con sus permisos.
  leads: LeadsDeQuienMira & { crea: boolean }
  // Antes de abrir «Nuevo lead»: deja el formulario en la URL (`?nuevo=proyecto`) para que vuelva al cerrar el alta.
  dejarDebajo: () => void
  leadDelAlta: LeadDeLaUrl
  dondePuedeDestrabar: DondePuedeDestrabar
  pestana: PestanaDelAlta
}

// «Nuevo proyecto» abierto: el drawer de `repuestos` con lo que cruza módulos, que compone `src/app` (`repuestos` no importa `leads` ni `vehiculos`): las listas
// para elegir vehículo y cliente, el lead vinculado al vehículo, «Nuevo lead» (el alta del shell, que vuelve con el creado en `?lead=`) y guardar el «Último origen».
export function NuevoProyectoAbierto({
  leads,
  dejarDebajo,
  ...props
}: PropsDelNuevoProyectoAbierto) {
  const { ve, todos, numeroGlobal } = leads
  const fuentes = useMemo(
    () => fuentesDelAlta({ ve, todos, numeroGlobal }),
    [ve, todos, numeroGlobal],
  )
  const abrirAlta = useAbrirAltaParaElegir(CLAVE_DE_LEAD_DEL_PROYECTO)
  // La clave propia va primero: nunca hay un instante con el formulario fuera de la URL, aunque `nuqs` no junte las dos escrituras.
  const alNuevoLead =
    ve && leads.crea
      ? () => {
          dejarDebajo()
          abrirAlta()
        }
      : null
  return (
    <DrawerDeNuevoProyecto
      {...props}
      puedeVerLeads={ve}
      fuentes={fuentes}
      leerLeadDelVehiculo={ve ? leerLeadDelVehiculo : null}
      alNuevoLead={alNuevoLead}
      // Al volver a `/repuestos`, la pestaña donde quedó el proyecto.
      alCrear={recordarElOrigen}
    />
  )
}
