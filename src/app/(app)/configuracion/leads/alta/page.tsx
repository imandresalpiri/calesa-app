import type { Metadata } from 'next'
import { EstadoSinPermiso } from '@/shared/ui/estados'
import { EncabezadoDeConfiguracion } from '../../_navegacion/encabezado-de-configuracion'
import { abrirAltaDeLeads } from '../abrir'
import { ALTA_DE_LEADS } from '../seccion'
import { SeccionAcomodo } from './seccion'
import { ocultoEnElLive } from '../../../_live/guarda'

export const metadata: Metadata = { title: 'Formulario de alta de leads' }

// Configuración › Leads › Formulario de alta: el acomodo de «Nuevo lead» en su editor (`leads.configurar`). Sin el permiso, «No tienes permiso».
export default async function PaginaAltaDeLeads() {
  const oculto = await ocultoEnElLive('siempre-oculto')
  if (oculto) {
    return oculto
  }
  const { sinPermiso } = await abrirAltaDeLeads()
  if (sinPermiso) {
    return <EstadoSinPermiso />
  }
  return (
    <div className="grid min-w-0 gap-4">
      <EncabezadoDeConfiguracion {...ALTA_DE_LEADS} />
      <SeccionAcomodo />
    </div>
  )
}
