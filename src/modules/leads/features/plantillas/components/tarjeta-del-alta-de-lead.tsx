'use client'

import { RUTAS } from '@/shared/lib/rutas'
import type { AccionDeMenu } from '@/shared/ui/lista'
import { TarjetaEditable, ValoresDeLaTarjeta } from '@/shared/ui/tarjetas-de-ajustes'
import type { LecturaDelAcomodo } from '../../../entities/acomodo-del-alta'
import type { AjustesDeLeads } from '../../../entities/ajustes-de-leads'
import type { OpcionDelCampoActivo } from '../../../entities/campo-activo-del-alta'
import { useFamiliaDelPanel } from '../../configuracion/hooks/use-familia-del-panel'
import { ModalDelAltaDeLeadDiferido } from './diferidos'

type Props = {
  alta: AjustesDeLeads['alta']
  // Los dos fijos y los campos activos, ya armados en el servidor (al navegador sólo viajan la clave y la etiqueta).
  opciones: readonly OpcionDelCampoActivo[]
  // De dónde sale el acomodo de «Nuevo lead» (sólo el texto: el acomodo se edita en su página).
  acomodo: LecturaDelAcomodo['estado']
}

const ESTADO_DEL_ACOMODO: Readonly<Record<LecturaDelAcomodo['estado'], string>> = {
  fabrica: 'De fábrica',
  propio: 'Propio',
  ilegible: 'No se pudo leer: se usa el de fábrica',
}

// «Acomodar el formulario» lleva a Configuración › Leads › Formulario de alta (una página: el editor no cabe en un modal).
const ACOMODAR: AccionDeMenu[] = [
  {
    tipo: 'enlace',
    clave: 'acomodar',
    etiqueta: 'Acomodar el formulario',
    href: RUTAS.altaDeLeads,
  },
]

// La tarjeta «Alta de lead» de Configuración › Leads: el campo que abre activo en «Nuevo lead» para toda la empresa y de dónde sale su acomodo; su «⋯»
// («Editar…») abre el modal (`?panel=alta-de-lead`) y «Acomodar el formulario» va a su editor. Uno guardado que ya no está en el alta (un campo borrado o
// apagado) se dice como lo que pasa: abre en el teléfono principal.
export function TarjetaDelAltaDeLead({ alta, opciones, acomodo }: Props) {
  const familia = useFamiliaDelPanel('alta-de-lead')
  const vigente = opciones.find((opcion) => opcion.valor === alta.campoActivo)
  return (
    <>
      <TarjetaEditable titulo="Alta de lead" motivo={null} abrir={familia.abrir} extra={ACOMODAR}>
        <ValoresDeLaTarjeta
          filas={[
            {
              etiqueta: 'Campo que abre activo',
              valor: vigente?.etiqueta ?? 'Teléfono principal',
            },
            { etiqueta: 'Acomodo del formulario', valor: ESTADO_DEL_ACOMODO[acomodo] },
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
