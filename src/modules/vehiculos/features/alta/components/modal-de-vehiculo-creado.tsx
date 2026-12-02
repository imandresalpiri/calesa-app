'use client'

import { concordar, type OrigenResumen } from '@/modules/origenes/client'
import { focoDeQuienAbrio } from '@/shared/ui/foco-de-quien-abre'
import { ModalDeCreado } from '@/shared/ui/modal-de-creado'
import type { ParaCotizar } from '../../../entities/ruta-para-cotizar'
import { salidasDelCreado, type VehiculoCreado } from '../../../entities/vehiculo-creado'

type Props = {
  vehiculo: VehiculoCreado
  abierto: boolean
  origen: Pick<OrigenResumen, 'genero' | 'sustantivo'>
  // Con `cotizaciones.crear` en el origen, «Cotizar este vehículo» (la hoja con el vehículo elegido); si no, nulo.
  paraCotizar: ParaCotizar | null
  alCerrar: () => void
  alCrearOtro: () => void
}

const mayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)

// A quien abrió el alta («Nuevo», la fila vacía), si sigue en la página.
const focoAlCerrar = (): HTMLElement | true => {
  const foco = focoDeQuienAbrio()
  return foco instanceof HTMLElement ? foco : true
}

// «Vehículo creado · <título>» (o «Unidad creada · …»: el sustantivo del origen).
function tituloDelCreado(vehiculo: VehiculoCreado, origen: Props['origen']): string {
  const creado = `${mayuscula(origen.sustantivo)} ${concordar(origen.genero, { m: 'creado', f: 'creada' })}`
  return vehiculo.titulo === '' ? creado : `${creado} · ${vehiculo.titulo}`
}

// «Vehículo creado» (`?panel=vehiculo-creado&para=<id>`): lo que sigue a «Crear vehículo» (`<ModalDeCreado>`). «Ver la ficha» es la principal;
// «Cotizar este vehículo», la secundaria (sólo si se puede cotizar en el origen); «Crear otro vehículo», un botón de texto que abre el alta vacía.
// Recién guardado se dibuja con lo que el alta ya sabe; tras recargar, con lo que leyó la página (si el vehículo no está, no se abre).
export function ModalDeVehiculoCreado({
  vehiculo,
  abierto,
  origen,
  paraCotizar,
  alCerrar,
  alCrearOtro,
}: Props) {
  return (
    <ModalDeCreado
      abierto={abierto}
      alCerrar={alCerrar}
      titulo={tituloDelCreado(vehiculo, origen)}
      estado="leido"
      alReintentar={alCerrar}
      cuerpo={
        vehiculo.numero === null ? null : (
          <p className="text-(--color-ink-soft)">Quedó con el #{vehiculo.numero}.</p>
        )
      }
      salidas={salidasDelCreado(vehiculo.id, paraCotizar)}
      crearOtro={{ etiqueta: 'Crear otro vehículo', alCrear: alCrearOtro }}
      focoAlCerrar={focoAlCerrar}
    />
  )
}
