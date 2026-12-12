'use client'

import { useEffect, useRef } from 'react'
import { useMontoEnTexto } from '@/shared/ui/monto-en-texto'
import { useRegional } from '@/shared/ui/regional'
import { avisar, avisarConDeshacer } from '@/shared/ui/toasts'
import { paraEditar } from '../../../entities/cotizador/configuracion'
import {
  MOTIVOS_SIN_DESTINO,
  NOMBRES_DE_CAMPO,
  YA_CAMBIASTE_LA_CELDA,
  celdaEnTexto,
  deshacerDeLaAyuda,
  destinoDeLaCifra,
  type CampoDeMonto,
  type CeldaElegida,
  type OrigenDeLaCifra,
  type UsoDeLaAyuda,
} from '../../../entities/cotizador/destino-de-la-cifra'
import type { LineaEditable } from '../../../entities/cotizador/hoja-editable'

type Args = {
  celda: CeldaElegida
  lineas: readonly LineaEditable[]
  cajasDelSnapshot: readonly string[]
  moneda: string
  ponerMonto: (id: string, campo: CampoDeMonto, valor: string | null) => void
}

// Dice si escribió en la hoja (el `Drawer` se cierra entonces).
export type UsarDesdeLaAyuda = (origen: OrigenDeLaCifra, monto: string) => boolean

// Sin celda elegida, la cifra va al portapapeles en el formato de edición; si el navegador no deja copiar, sólo se dice cómo ponerla.
function copiar(monto: string, locale: string, enTexto: string) {
  const texto = paraEditar(monto, locale)
  const sinPortapapeles = () => {
    avisar(`Toca una celda de monto de la hoja para poner ${enTexto}.`)
  }
  if (typeof navigator === 'undefined' || !('clipboard' in navigator)) {
    sinPortapapeles()
    return
  }
  navigator.clipboard.writeText(texto).then(() => {
    avisar(`Copiado: ${texto}. Toca una celda de monto de la hoja para ponerlo ahí.`)
  }, sinPortapapeles)
}

// Tocar una cifra de la ayuda al cotizar: `destinoDeLaCifra` dice a qué celda va y `ponerMonto` la escribe como si la persona la tipeara, con
// «Deshacer» (que repone lo de antes sólo si la celda sigue con lo puesto). Si no va a ningún lado lo dice; sin celda, la copia. `celdaEnTexto`: la
// línea fija «Se pone en: …» del panel.
export function useUsarDesdeLaAyuda({ celda, lineas, cajasDelSnapshot, moneda, ponerMonto }: Args) {
  const { locale } = useRegional()
  const montoEnTexto = useMontoEnTexto()
  // «Deshacer» llega después: mira las líneas de ese momento, no las de cuando se puso.
  const actuales = useRef(lineas)
  useEffect(() => {
    actuales.current = lineas
  }, [lineas])

  const alUsar: UsarDesdeLaAyuda = (origen, monto) => {
    const destino = destinoDeLaCifra({ celda, origen, monto, lineas, cajasDelSnapshot })
    const enTexto = montoEnTexto(Number(monto), { moneda })
    if (!destino.ok) {
      if (destino.motivo === 'sinCelda') copiar(monto, locale, enTexto)
      else avisar(MOTIVOS_SIN_DESTINO[destino.motivo])
      return false
    }
    const anterior = lineas.find((l) => l.id === destino.lineaId)?.[destino.campo] ?? null
    const uso: UsoDeLaAyuda = { ...destino, anterior }
    ponerMonto(destino.lineaId, destino.campo, destino.valor)
    avisarConDeshacer(`${NOMBRES_DE_CAMPO[destino.campo]} = ${enTexto}`, () => {
      const deshacer = deshacerDeLaAyuda(actuales.current, uso)
      if (deshacer.ok) ponerMonto(deshacer.lineaId, deshacer.campo, deshacer.valor)
      else avisar(YA_CAMBIASTE_LA_CELDA)
    })
    return true
  }

  return { alUsar, celdaEnTexto: celdaEnTexto(celda, lineas) }
}
