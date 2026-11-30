'use client'

import { TarjetaEditable, ValoresDeLaTarjeta } from '@/shared/ui/tarjetas-de-ajustes'
import type { AjustesDeLeads } from '../../../entities/ajustes-de-leads'
import { principalesVigentes, type OpcionDePrincipal } from '../../../entities/datos-principales'
import { useFamiliaDelPanel } from '../../configuracion/hooks/use-familia-del-panel'
import { ModalDeDatosPrincipalesDiferido } from './diferidos'

type Props = {
  datosPrincipales: AjustesDeLeads['datosPrincipales']
  // Los fijos y los campos activos del layout, ya filtrados en el servidor (sin las notas ni el campo País).
  opciones: readonly OpcionDePrincipal[]
}

// La tarjeta «Datos principales de la ficha» de Configuración › Leads: los que la ficha muestra debajo de las notas, en su orden; su «⋯»
// («Editar…») abre el modal (`?panel=datos-principales`). Lo guardado que ya no está (un campo borrado o apagado) no se nombra.
export function TarjetaDeDatosPrincipales({ datosPrincipales, opciones }: Props) {
  const familia = useFamiliaDelPanel('datos-principales')
  const etiquetas = new Map(opciones.map((opcion) => [opcion.clave, opcion.etiqueta]))
  const vigentes = principalesVigentes(datosPrincipales.claves, opciones)
  return (
    <>
      <TarjetaEditable titulo="Datos principales de la ficha" motivo={null} abrir={familia.abrir}>
        <ValoresDeLaTarjeta
          filas={[
            {
              etiqueta: 'En la ficha',
              valor:
                vigentes.length === 0
                  ? 'Sólo las notas'
                  : vigentes.map((clave) => etiquetas.get(clave) ?? clave).join(' · '),
            },
          ]}
        />
      </TarjetaEditable>
      {familia.montar ? (
        <ModalDeDatosPrincipalesDiferido
          abierto={familia.abierto}
          alCerrar={familia.cerrar}
          datosPrincipales={datosPrincipales}
          opciones={opciones}
        />
      ) : null}
    </>
  )
}
