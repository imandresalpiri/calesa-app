'use client'

import { useRef, useState } from 'react'
import { CLAVE_DE_VISTA_DE_COMPARTIR, guardarPreferencia } from '@/modules/equipo/client'
import { enviarAccion, type Envio } from '@/shared/lib/enviar-accion'
import { avisarError } from '@/shared/ui/toasts'
import type { DatosParaCompartir } from '../../../entities/tarjeta/compartir/datos-para-compartir'
import {
  LO_DE_LA_EMPRESA,
  vistaAlAbrir,
  type OpcionDeLaVistaPorDefecto,
  type VistaDeCompartir,
  type VistaPorDefecto,
} from '../../../entities/tarjeta/compartir/vistas'
import type { ParteDeCompartir } from './use-parte-de-compartir'

export const NO_SE_GUARDO_SIN_RED =
  'No hay conexión: esta vez se ve así, pero no se guardó como tu vista por defecto.'
export const NO_SE_GUARDO = 'No se guardó tu vista por defecto: esta vez se ve así.'

type Inicial = { vista: VistaDeCompartir; cayoAImagen: boolean }

const SIN_LEER: Inicial = { vista: 'imagen', cayoAImagen: false }

// En qué vista abre, cuando la lectura terminó (bien o mal); nula mientras lee.
function inicialDe(
  datos: ParteDeCompartir<DatosParaCompartir>,
  enLinea: boolean,
  sinCotizacion: boolean,
): Inicial | null {
  // Un vehículo sin cotización abre siempre en la imagen (sus fotos): no hay PDF que bajar ni vista de la persona que valga.
  if (sinCotizacion)
    return datos.estado === 'quieta' || datos.estado === 'leyendo' ? null : SIN_LEER
  if (datos.estado === 'listo') {
    return vistaAlAbrir({ ...datos.dato.vistaPorDefecto, pdfPosible: enLinea })
  }
  return datos.estado === 'error' ? SIN_LEER : null
}

// Lo leído con lo que la persona eligió en la tuerca (`undefined`: no tocó).
function conLoElegido(
  leida: VistaPorDefecto | null,
  deLaPersona: VistaDeCompartir | null | undefined,
): VistaPorDefecto | null {
  if (leida === null) return null
  return deLaPersona === undefined ? leida : { ...leida, deLaPersona }
}

// Lo que dice el aviso si la tuerca no guardó: sin red no hay «Reintentar» (sin red no llegaría); una sesión vencida, la suya («Ingresar»).
function avisarQueNoSeGuardo(
  envio: Extract<Envio<unknown>, { ok: false }>,
  reintentar: () => void,
) {
  if ('sinRed' in envio || !navigator.onLine) {
    avisarError({ codigo: 'inesperado', mensaje: NO_SE_GUARDO_SIN_RED })
    return
  }
  const { error } = envio
  avisarError(
    error.codigo === 'no_autenticado' ? error : { codigo: error.codigo, mensaje: NO_SE_GUARDO },
    { alReintentar: reintentar },
  )
}

// La vista de una apertura de «Compartir la cotización» (docs/GLOSARIO.md › «Vista por defecto de compartir»). Mientras los datos no llegan no
// está `lista` (nada marcado, el área leyendo); al llegar se fija **una vez** con `vistaAlAbrir()` (si la lectura falla, la imagen) y ni
// «Actualizar» ni `releer()` la vuelven a pisar: `lista` sale de lo fijado, nunca del estado de la lectura. Un toque antes de que lleguen manda.
// La tuerca (`elegirPorDefecto`) cambia la vista y guarda la preferencia `compartir.vista`; si no se guarda, la vista se queda y se avisa.
export function useVistaDeCompartir({
  datos,
  enLinea,
  sinCotizacion,
}: {
  datos: ParteDeCompartir<DatosParaCompartir>
  enLinea: boolean
  sinCotizacion: boolean
}) {
  const [elegida, setElegida] = useState<VistaDeCompartir | null>(null)
  const [inicial, setInicial] = useState<Inicial | null>(null)
  // Lo leído de la apertura (la primera lectura que llega): la de la persona y la de la empresa.
  const [leida, setLeida] = useState<VistaPorDefecto | null>(null)
  // La de la persona tras tocar la tuerca; `undefined` = la leída.
  const [deLaPersona, setDeLaPersona] = useState<VistaDeCompartir | null | undefined>(undefined)
  // El último pedido de la tuerca: sólo el último vuelve atrás si falla, y a lo último que se guardó (no a lo elegido por otro pedido en vuelo).
  const ultimo = useRef(0)
  const guardada = useRef<VistaDeCompartir | null | undefined>(undefined)

  // Se ajusta durante el render (sin efecto): la vista se ve desde el primer cuadro con los datos.
  const alAbrir = inicial === null ? inicialDe(datos, enLinea, sinCotizacion) : null
  if (alAbrir !== null) {
    setInicial(alAbrir)
  }
  if (leida === null && datos.estado === 'listo') {
    setLeida(datos.dato.vistaPorDefecto)
  }

  const porDefecto = conLoElegido(leida, deLaPersona)

  async function elegirPorDefecto(opcion: OpcionDeLaVistaPorDefecto): Promise<void> {
    if (porDefecto === null) return
    const nueva = opcion === LO_DE_LA_EMPRESA ? null : opcion
    const pedido = ++ultimo.current
    setDeLaPersona(nueva)
    const vista = nueva ?? porDefecto.deLaEmpresa
    // Sin cotización no hay PDF: la preferencia se guarda y esta vez se queda donde estaba.
    if (!(sinCotizacion && vista === 'pdf')) setElegida(vista)
    const envio = await enviarAccion(
      guardarPreferencia({ clave: CLAVE_DE_VISTA_DE_COMPARTIR, valor: nueva }),
      NO_SE_GUARDO,
    )
    if (envio.ok) {
      guardada.current = nueva
      return
    }
    if (pedido !== ultimo.current) return
    setDeLaPersona(guardada.current)
    avisarQueNoSeGuardo(envio, () => {
      void elegirPorDefecto(opcion)
    })
  }

  return {
    vista: elegida ?? inicial?.vista ?? 'imagen',
    lista: elegida !== null || inicial !== null,
    elegir: setElegida,
    porDefecto,
    // El PDF sin red abrió en la imagen: lo dice el aviso sin red hasta que la persona elige otra.
    cayoAImagen: elegida === null && inicial?.cayoAImagen === true,
    elegirPorDefecto,
  }
}
