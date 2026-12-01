'use client'

import { TarjetaEditable, ValoresDeLaTarjeta } from '@/shared/ui/tarjetas-de-ajustes'
import type { AjustesDeLeads } from '../../../entities/ajustes-de-leads'
import type { OpcionDelCampoActivo } from '../../../entities/campo-activo-del-alta'
import { useFamiliaDelPanel } from '../../configuracion/hooks/use-familia-del-panel'
import { ModalDelAltaDeLeadDiferido } from './diferidos'

type Props = {
  alta: AjustesDeLeads['alta']
  // Los dos fijos y los campos activos, ya armados en el servidor (al navegador sólo viajan la clave y la etiqueta).
  opciones: readonly OpcionDelCampoActivo[]
}

// La tarjeta «Alta de lead» de Configuración › Leads: el campo que abre activo en «Nuevo lead» para toda la empresa; su «⋯» («Editar…»)
// abre el modal (`?panel=alta-de-lead`). Uno guardado que ya no está en el alta (un campo borrado o apagado) se dice como lo que pasa: abre
// en el teléfono principal.
export function TarjetaDelAltaDeLead({ alta, opciones }: Props) {
  const familia = useFamiliaDelPanel('alta-de-lead')
  const vigente = opciones.find((opcion) => opcion.valor === alta.campoActivo)
  return (
    <>
      <TarjetaEditable titulo="Alta de lead" motivo={null} abrir={familia.abrir}>
        <ValoresDeLaTarjeta
          filas={[
            {
              etiqueta: 'Campo que abre activo',
              valor: vigente?.etiqueta ?? 'Teléfono principal',
            },
          ]}
        />
      </TarjetaEditable>
      {familia.montar ? (
        <ModalDelAltaDeLeadDiferido
          abierto={familia.abierto}
          alCerrar={familia.cerrar}
          alta={alta}
          opciones={opciones}
        />
      ) : null}
    </>
  )
}
