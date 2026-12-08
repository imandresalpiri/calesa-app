'use client'

import { useState, type RefObject } from 'react'
import type {
  ContenidoDeLaCelda,
  TextoConDatos,
  TextoSimple,
} from '../../../../../entities/cuadricula-de-la-tarjeta'
import {
  tipoDelContenido,
  type TipoDeContenido,
} from '../../../../../entities/plantilla/edicion/lo-elegido'
import type { ContextoDePlantilla } from '../../../../../entities/plantilla/validar-plantilla'
import { CampoDelDato } from './campo-del-dato'
import type { LogosDelPanel } from './campo-del-logo'
import { CampoDelTexto } from './campo-del-texto'
import { CampoDelLogoDiferido } from './diferidos'
import { OpcionesDeContenido } from './opciones-de-contenido'

type Props = {
  contenido: ContenidoDeLaCelda | null
  // Las celdas elegidas muestran cosas distintas (`contenido` va nulo): ninguna opción marcada hasta elegir una.
  varias: boolean
  // La clave que junta en un solo paso lo que se escribe en esta celda.
  clave: string
  contexto: ContextoDePlantilla
  nombrados: ReadonlySet<string>
  // El primer control de «Contenido» (Enter o F2 sobre un dato o el logo lo enfocan).
  enfoque: RefObject<HTMLDivElement | null>
  alCambiar: (contenido: ContenidoDeLaCelda, clave?: string) => void
  // Ctrl+Z y Ctrl+Y dentro del campo del texto (el navegador no deshace lo que dibuja el modelo).
  alDeshacer: () => void
  alRehacer: () => void
  // «Cuál logo» (con «Logo»): el origen y cuántas variantes propias dibuja la página.
  logos: LogosDelPanel
}

const textoDe = (c: ContenidoDeLaCelda | null): TextoSimple | TextoConDatos =>
  c?.tipo === 'texto' ? c : { tipo: 'texto', texto: '' }

// Elegir el tipo: Texto (con el texto de antes, y sus datos, si lo tenía), Logo (con su variante, si ya era un logo), Foto del asesor o Vacío cambian la celda; Dato
// espera a que se elija uno. Con cosas distintas elegidas, «Texto» también espera a que se escriba: un toque no borra lo que había.
function contenidoDelTipo(
  t: TipoDeContenido,
  actual: ContenidoDeLaCelda | null,
  varias: boolean,
): ContenidoDeLaCelda | null {
  if (t === 'texto') return varias ? null : textoDe(actual)
  if (t === 'logo' && actual?.tipo === 'logo') return actual
  return t === 'logo' || t === 'foto_del_asesor' || t === 'vacio' ? { tipo: t } : null
}

// «Contenido» de lo elegido: Texto | Dato | Logo | Foto del asesor | Vacío, y debajo sólo lo de la elegida. Con «Logo», «Cuál logo». Elegir «Dato» muestra «Cuál
// dato» y no cambia la celda hasta elegir uno; un texto que empieza con «=» es texto.
export function CampoDelContenido({
  contenido,
  varias,
  clave,
  contexto,
  nombrados,
  enfoque,
  alCambiar,
  alDeshacer,
  alRehacer,
  logos,
}: Props) {
  const tipoDeLaCelda = varias ? null : tipoDelContenido(contenido)
  const [tipo, setTipo] = useState(tipoDeLaCelda)
  const [deLaCelda, setDeLaCelda] = useState(tipoDeLaCelda)
  if (tipoDeLaCelda !== deLaCelda) {
    setDeLaCelda(tipoDeLaCelda)
    setTipo(tipoDeLaCelda)
  }
  return (
    <div className="grid min-w-0 gap-3">
      <div
        ref={enfoque}
        tabIndex={-1}
        className="outline-none focus-visible:shadow-(--shadow-focus)"
        data-campo-del-contenido=""
      >
        <OpcionesDeContenido
          valor={tipo}
          alElegir={(t) => {
            setTipo(t)
            const nuevo = contenidoDelTipo(t, contenido, varias)
            if (nuevo !== null) alCambiar(nuevo)
          }}
        />
      </div>
      {tipo === 'texto' ? (
        <CampoDelTexto
          contenido={textoDe(contenido)}
          clave={clave}
          contexto={contexto}
          nombrados={nombrados}
          alCambiar={alCambiar}
          alDeshacer={alDeshacer}
          alRehacer={alRehacer}
        />
      ) : null}
      {tipo === 'logo' ? (
        <CampoDelLogoDiferido
          logos={logos}
          variante={contenido?.tipo === 'logo' ? contenido.variante : undefined}
          alCambiar={alCambiar}
        />
      ) : null}
      {tipo === 'dato' ? (
        <CampoDelDato
          contenido={contenido}
          clave={clave}
          contexto={contexto}
          nombrados={nombrados}
          alCambiar={alCambiar}
        />
      ) : null}
    </div>
  )
}
