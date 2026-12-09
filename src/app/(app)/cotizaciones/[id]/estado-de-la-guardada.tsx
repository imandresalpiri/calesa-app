import { Suspense } from 'react'
import { leerPaginaDeActividad } from '@/modules/actividad'
import type { HojaDeUnaGuardada } from '@/modules/cotizaciones'
import { EstadoDeLaGuardada } from '@/modules/cotizaciones/pantallas/final-cotizacion'
import { puede, type Permisos } from '@/shared/lib/permisos'

// Quién marcó final la cotización y cuándo, de la actividad (`cotizacion.final`): sólo con `actividad.ver`, si su fila se ve y sigue guardada. Sin eso, nada.
async function marcaDeFinal(cotizacionId: string) {
  const pagina = await leerPaginaDeActividad({
    actor: null,
    tabla: 'cotizaciones',
    registro: cotizacionId,
    antesId: null,
    hasta: null,
  })
  const fila = pagina.ok
    ? pagina.data.filas.find((f) => f.visible && f.accion === 'cotizacion.final')
    : undefined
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
