'use client'

import { BotonDeAvisos } from '@/shared/ui/boton-de-avisos'
import { Button } from '@/shared/ui/button'
import type { AnchoDeLaVistaPrevia } from '../../../../entities/diseno/anchos-de-la-vista-previa'
import { nombreDelBotonDeAvisosDelDiseno } from '../../../../entities/diseno/paneles-de-la-hoja'
import { tituloSinLugar } from '../inspector/sin-lugar-en-la-hoja'
import { SelectorDeLaVista } from './selector-de-la-vista'

type Props = {
  vista: AnchoDeLaVistaPrevia
  alElegirLaVista: (vista: AnchoDeLaVistaPrevia) => void
  // Cuántas filas de la fórmula no tienen pieza, más la tarjeta del vehículo si no está en una sección (0: el botón no se dibuja), y si su drawer está abierto.
  sinLugar: number
  sinLugarAbierto: boolean
  alAbrirSinLugar: () => void
  // Cuántos avisos tiene el diseño (0: el botón no se dibuja).
  avisos: number
  alAbrirLosAvisos: () => void
}

// La barra del editor, sobre el lienzo: «Vista», «Sin lugar en la hoja (N)» (abre su drawer) y el botón de avisos con su número (abre su modal). Parte en líneas con el texto
// al 200 % (`flex-wrap`) sin tapar el lienzo. Lo que no tiene nada que decir no se dibuja. El número de avisos se anuncia (`role="status"`) sin ser el nombre del botón.
export function BarraDeLaHoja({
  vista,
  alElegirLaVista,
  sinLugar,
  sinLugarAbierto,
  alAbrirSinLugar,
  avisos,
  alAbrirLosAvisos,
}: Props) {
  return (
    <div
      role="toolbar"
      aria-label="Barra de la hoja"
      data-barra-de-la-hoja=""
      className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2"
    >
      <SelectorDeLaVista vista={vista} alElegir={alElegirLaVista} />
      {sinLugar > 0 ? (
        <Button
          type="button"
          variant="outline"
          className="min-h-11 md:min-h-8"
          aria-haspopup="dialog"
          aria-expanded={sinLugarAbierto}
          onClick={alAbrirSinLugar}
        >
          {tituloSinLugar(sinLugar)}
        </Button>
      ) : null}
      {avisos > 0 ? (
        <BotonDeAvisos
          nombre={nombreDelBotonDeAvisosDelDiseno(avisos)}
          cantidad={avisos}
          tono="aviso"
          alAbrir={alAbrirLosAvisos}
        />
      ) : null}
      <p role="status" className="sr-only" data-avisos-del-diseno-cantidad="">
        {avisos > 0 ? `El diseño tiene ${nombreDelBotonDeAvisosDelDiseno(avisos)}.` : ''}
      </p>
    </div>
  )
}
