'use client'

import { useMemo, useState } from 'react'
import {
  montosDelEnvio,
  ocultarMontos,
  textoDelEnvio,
  valoresDelArte,
  variablesDelArte,
  type ArteParaCompartir,
  type VersionDelEnvio,
} from '@/modules/artes/client'
import type { DatosParaCompartir } from '../../../entities/tarjeta/compartir/datos-para-compartir'

// Las opciones de las hermanas como las nombra el texto del envío: su etiqueta y su total con y sin moneda.
function versionesDelEnvio(versiones: DatosParaCompartir['versiones']): VersionDelEnvio[] | null {
  if (versiones === undefined) return null
  return versiones.map((v) => ({
    etiqueta: v.etiqueta,
    total:
      v.total === null ? null : { conMoneda: v.total.monto, sinMoneda: v.total.montoSinMoneda },
  }))
}

// El texto de la vista «Ver el texto»: el texto base del origen armado con los datos de esta cotización (`textoDelEnvio()` de artes), editable
// para este envío (no se guarda). `texto` es el que se copia, siempre completo; `visible`, el que se ve: con el Modo Live, sin moneda
// (`ocultarMontos()`), y el campo va de sólo lectura (un texto sin símbolos editado no se puede volver al completo). Tras releer los datos el
// texto base cambia; lo escrito a mano se queda hasta «Volver al texto base».
export function useTextoDelEnvio(
  arte: ArteParaCompartir | null,
  versiones: DatosParaCompartir['versiones'] | null,
  live: boolean,
) {
  const [escrito, setEscrito] = useState<string | null>(null)
  const armado = useMemo(() => {
    if (arte === null) return null
    const catalogo = variablesDelArte(arte.origen)
    const valores = valoresDelArte(arte.datos, { sinMoneda: false, catalogo })
    const deLasHermanas = versionesDelEnvio(versiones ?? undefined)
    return {
      base: textoDelEnvio(arte.textoBase, valores, deLasHermanas, catalogo),
      montos: montosDelEnvio(arte.datos, deLasHermanas),
    }
  }, [arte, versiones])
  const texto = escrito ?? armado?.base ?? null
  const visible =
    texto === null || !live || armado === null ? texto : ocultarMontos(texto, armado.montos)
  return {
    base: armado?.base ?? null,
    texto,
    visible,
    editado: escrito !== null,
    escribir: setEscrito,
    volverAlTextoBase: () => {
      setEscrito(null)
    },
  }
}
