'use client'

import { NOMBRE_DE_MOSTRAR, type MostrarEnElMenu } from '@/shared/lib/marca-del-menu'
import { TarjetaEditable, ValoresDeLaTarjeta } from '@/shared/ui/tarjetas-de-ajustes'
import type { ListaDeLogos } from '../../../entities/logos'
import {
  idDelLogoDelMenu,
  logoDelMenuDeLaLista,
  textoDelLogoDelMenu,
} from '../../../entities/menu-lateral'
import { MuestraDelMenu } from './muestra-del-menu'

type Props = {
  nombre: string
  // Lo guardado: `menu_logo` (nulo = el Principal) y `menu_mostrar`.
  logo: string | null
  mostrar: MostrarEnElMenu
  logos: ListaDeLogos
  // Sin `empresa.ajustes.gestionar`: la tarjeta en lectura y el «⋯» lo dice.
  motivo: string | null
  abrir: () => void
}

// La tarjeta «Menú lateral» de Configuración › Empresa: cómo queda arriba del menú lateral (la muestra) y lo elegido. Su «⋯» abre el modal
// (`?panel=menu-lateral`).
export function TarjetaDelMenuLateral({ nombre, logo, mostrar, logos, motivo, abrir }: Props) {
  return (
    <TarjetaEditable titulo="Menú lateral" motivo={motivo} abrir={abrir}>
      <MuestraDelMenu
        nombre={nombre}
        mostrar={mostrar}
        logo={logoDelMenuDeLaLista(logos, idDelLogoDelMenu(logo))}
      />
      <ValoresDeLaTarjeta
        filas={[
          { etiqueta: 'Logo', valor: textoDelLogoDelMenu(logos, logo) },
          { etiqueta: 'Mostrar', valor: NOMBRE_DE_MOSTRAR[mostrar] },
        ]}
      />
    </TarjetaEditable>
  )
}
