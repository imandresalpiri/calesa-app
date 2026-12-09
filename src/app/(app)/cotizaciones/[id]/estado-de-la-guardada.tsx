import { Suspense } from 'react'
import { leerActividadReciente } from '@/modules/actividad'
import type { HojaDeUnaGuardada } from '@/modules/cotizaciones'
import { EstadoDeLaGuardada } from '@/modules/cotizaciones/pantallas/final-cotizacion'
import { puede, type Permisos } from '@/shared/lib/permisos'

// Quién marcó final la cotización y cuándo, de la actividad (`cotizacion.final`): sólo con `actividad.ver`, si su fila se ve y sigue guardada. Sin eso, nada.
async function marcaDeFinal(cotizacionId: string) {
  // Filtrada por la acción: cada guardado posterior deja su fila y la de marcarla quedaría lejos de las primeras.
  const pagina = await leerActividadReciente('cotizaciones', cotizacionId, 'cotizacion.final')
  const fila = pagina.ok ? pagina.data.filas.find((f) => f.visible) : undefined
  return fila === undefined ? null : { por: fila.actorNombre, el: fila.creadoEn }
}

type Props = {
  hoja: Pick<HojaDeUnaGuardada, 'cotizacion' | 'puedeGuardar'>
  permisos: Permisos
}

// El modal del estado de una guardada: lo arma la página porque junta `cotizaciones` con `actividad`. Va tras su `<Suspense>`: la hoja no espera esa lectura.
export function EstadoDeEstaGuardada(props: Props) {
  return (
    <Suspense>
      <ConSuMarca {...props} />
    </Suspense>
  )
}

async function ConSuMarca({ hoja, permisos }: Props) {
  const conMarca = hoja.cotizacion.clase === 'final' && puede(permisos, 'actividad.ver')
  return (
    <EstadoDeLaGuardada
      cotizacion={hoja.cotizacion}
      permisos={permisos}
      puedeGuardar={hoja.puedeGuardar}
      marca={conMarca ? await marcaDeFinal(hoja.cotizacion.id) : null}
    />
  )
}
