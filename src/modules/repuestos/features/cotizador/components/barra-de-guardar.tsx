'use client'

import { useEffect, useRef, useState } from 'react'
import { fechaRelativa } from '@/shared/lib/fechas'
import { Button } from '@/shared/ui/button'
import { ConfirmarDescarte } from '@/shared/ui/confirmar-descarte'
import { useRegional } from '@/shared/ui/regional'
import { useEnLinea } from '@/shared/ui/use-en-linea'
import { useSalidaConCambios } from '@/shared/ui/use-salida-con-cambios'
import { MOTIVO_SIN_CONEXION } from '../../../entities/cotizador/acciones-de-la-tarjeta'

type Props = {
  enCurso: boolean
  sinGuardar: boolean
  // Cuándo se guardó la cotización por última vez (la versión que se ve) y cuándo se creó: iguales, nunca se guardó.
  actualizadoEn: string
  creadoEn: string
  // Salir con cambios y elegir «Descartar»: vuelve a lo guardado.
  alDescartar: () => void
}

const CADA_MEDIO_MINUTO = 30_000

// «Guardado hace 1 min»: se arma tras montar (con el reloj del navegador no coincidiría con el del servidor) y se refresca cada medio minuto.
function useAhora(): Date | null {
  const [ahora, setAhora] = useState<Date | null>(null)
  useEffect(() => {
    const cuadro = requestAnimationFrame(() => {
      setAhora(new Date())
    })
    const reloj = setInterval(() => {
      setAhora(new Date())
    }, CADA_MEDIO_MINUTO)
    return () => {
      cancelAnimationFrame(cuadro)
      clearInterval(reloj)
    }
  }, [])
  return ahora
}

// La barra de guardar de la hoja editable: pegada al pie de la ventana y última de la página (nunca tapa la última fila: al llegar al final ocupa su propio lugar). Dice
// el estado del guardado —«Sin cambios», «Cambios sin guardar», «Guardando…», «Guardado hace 1 min»— y lleva «Guardar» (envía el formulario de la hoja). Salir de
// la pantalla con cambios pregunta (`useSalidaConCambios`). Alto fijo: el texto cambia, la barra no.
export function BarraDeGuardar({
  enCurso,
  sinGuardar,
  actualizadoEn,
  creadoEn,
  alDescartar,
}: Props) {
  const { zonaHoraria } = useRegional()
  const enLinea = useEnLinea()
  const ahora = useAhora()
  const barra = useRef<HTMLDivElement>(null)
  const { pendiente, seguir, descartar } = useSalidaConCambios(sinGuardar, alDescartar, barra)
  const guardada = actualizadoEn !== creadoEn && ahora !== null
  const estado = !enLinea
    ? MOTIVO_SIN_CONEXION
    : enCurso
      ? 'Guardando…'
      : sinGuardar
        ? 'Cambios sin guardar'
        : guardada
          ? `Guardado ${fechaRelativa(actualizadoEn, { zona: zonaHoraria, ahora })}`
          : 'Sin cambios'
  return (
    <div
      ref={barra}
      role="region"
      aria-label="Guardar la cotización"
      data-pie-de-panel
      className="deja-libre-lo-flotante sticky bottom-0 z-10 flex min-h-16 items-center rounded-(--radius-card) border border-(--color-line) bg-(--color-surface) px-4 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-(--shadow-md)"
    >
      {pendiente ? (
        <ConfirmarDescarte alSeguir={seguir} alDescartar={descartar} />
      ) : (
        <div className="flex w-full flex-wrap items-center gap-2">
          <p
            role="status"
            data-estado-del-guardado=""
            className="min-w-0 flex-1 basis-40 text-(length:--text-sm) text-(--color-ink-soft)"
          >
            {estado}
          </p>
          <Button
            type="submit"
            className="min-h-[44px] max-sm:min-w-fit max-sm:flex-1 sm:min-h-9"
            disabled={enCurso || !sinGuardar || !enLinea}
          >
            {enCurso ? 'Guardando…' : 'Guardar'}
          </Button>
        </div>
      )}
    </div>
  )
}
