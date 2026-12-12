'use client'

import { parseAsStringLiteral, useQueryState } from 'nuqs'
import { CLAVE_DE_LA_AYUDA } from '../../../entities/cotizador/ayuda'

const ESTADOS = ['abierta', 'cerrada'] as const

// Si la ayuda al cotizar está abierta: `?ayuda=abierta|cerrada` (sólo visual: `shallow`, el servidor lo lee para el primer dibujo) y, sin el
// parámetro, lo que llegó del servidor (la preferencia). Cerrar escribe `cerrada`, no borra el parámetro: guardar remonta la hoja y así no vuelve a mandar
// una preferencia vieja. Cada cambio se recuerda con `alRecordar` (`src/app` guarda la preferencia: `repuestos` no importa `equipo`).
export function useAyudaAbierta(abiertaAlEntrar: boolean, alRecordar?: (abierta: boolean) => void) {
  const [enLaUrl, setEnLaUrl] = useQueryState(
    CLAVE_DE_LA_AYUDA,
    parseAsStringLiteral(ESTADOS).withOptions({ shallow: true, history: 'replace' }),
  )
  const abierta = enLaUrl === null ? abiertaAlEntrar : enLaUrl === 'abierta'

  function poner(nueva: boolean, recordar = true) {
    void setEnLaUrl(nueva ? 'abierta' : 'cerrada')
    if (recordar) alRecordar?.(nueva)
  }

  return {
    abierta,
    alternar: () => {
      poner(!abierta)
    },
    cerrar: () => {
      poner(false)
    },
    // El `Drawer` se cierra solo al poner una cifra: no es una elección de la persona, no se recuerda.
    cerrarSinRecordar: () => {
      poner(false, false)
    },
  }
}
