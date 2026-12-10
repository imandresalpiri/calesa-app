'use client'

import {
  MOSTRAR_EN_EL_MENU,
  NOMBRE_DE_MOSTRAR,
  type MostrarEnElMenu,
} from '@/shared/lib/marca-del-menu'
import { ModalDeFormulario } from '@/shared/ui/modal-de-formulario'
import { Opciones } from '@/shared/ui/opciones'
import { useApertura } from '@/shared/ui/use-apertura'
import { conArchivo, type ListaDeLogos } from '../../../entities/logos'
import { logoDelMenuDeLaLista, PANEL_DEL_MENU_LATERAL } from '../../../entities/menu-lateral'
import { useModalDelMenuLateral } from '../hooks/use-modal-del-menu-lateral'
import { MuestraDelMenu } from './muestra-del-menu'
import { SelectorDeLogoDelMenu } from './selector-de-logo-del-menu'

const OPCIONES = MOSTRAR_EN_EL_MENU.map((valor) => ({ valor, etiqueta: NOMBRE_DE_MOSTRAR[valor] }))
// Sin ningún logo con archivo sólo queda «Sólo el nombre» (el glifo no dice de quién es).
const CON_LOGO: readonly MostrarEnElMenu[] = ['logo_y_nombre', 'solo_logo']

type Props = {
  abierto: boolean
  alCerrar: () => void
  nombre: string
  // Lo guardado: `menu_logo` (nulo = el Principal) y `menu_mostrar`.
  logo: string | null
  mostrar: MostrarEnElMenu
  logos: ListaDeLogos
  actualizadoEn: string
}

// «Menú lateral» (`?panel=menu-lateral`): qué logo va arriba del menú lateral y qué se ve, con la muestra en vivo. Cada apertura empieza de lo guardado;
// la versión de la fila llega por props y nunca va en la `key` (guardar remontaría el modal y perdería lo elegido).
export function ModalDelMenuLateral(props: Props) {
  const apertura = useApertura(props.abierto)
  return <FormularioDelMenuLateral key={apertura} {...props} />
}

function FormularioDelMenuLateral({
  abierto,
  alCerrar,
  nombre,
  logo,
  mostrar,
  logos,
  actualizadoEn,
}: Props) {
  const modal = useModalDelMenuLateral({ logo, mostrar, logos, actualizadoEn, abierto, alCerrar })
  const enCurso = modal.formulario.enCurso
  const hayLogos = conArchivo(logos).length > 0
  return (
    <ModalDeFormulario
      id={PANEL_DEL_MENU_LATERAL}
      abierto={abierto}
      alCerrar={alCerrar}
      titulo="Menú lateral"
      formulario={modal.formulario}
      detalleDelConflicto="Lo que elegiste sigue acá."
    >
      <MuestraDelMenu
        nombre={nombre}
        mostrar={modal.mostrar}
        logo={logoDelMenuDeLaLista(logos, modal.elegido)}
      />
      <SelectorDeLogoDelMenu
        logos={logos}
        elegido={modal.elegido}
        alElegir={modal.elegir}
        deshabilitado={enCurso}
        motivo={modal.motivos.logo}
      />
      <Opciones
        etiqueta="Mostrar"
        ayuda="Con el menú plegado se ve sólo el logo; con «Sólo el nombre», la inicial."
        opciones={OPCIONES}
        valor={modal.mostrar}
        alCambiar={modal.elegirMostrar}
        deshabilitado={enCurso}
        apagadas={hayLogos ? undefined : CON_LOGO}
        error={modal.motivos.mostrar ?? undefined}
      />
    </ModalDeFormulario>
  )
}
