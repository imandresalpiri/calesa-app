import { NoLeidosDeLaBarra } from '@/modules/chat/shell.client'
import type { EstadoDelLive } from '@/modules/equipo/shell.client'
import type { Permisos } from '@/shared/lib/permisos'
import type { ClaveDeNuevo } from './nuevo/catalogo'
import { BotonDeAccionRapida } from './nuevo/boton-de-accion-rapida'
import { EnlaceNav } from './enlace-nav'
import { entradasVisibles } from './navegacion'

// La navegación principal, filtrada por los permisos de quien entra. Se dibuja igual en la barra
// de escritorio y dentro del menú de móvil. Con el Modo Live, sólo lo que sus ajustes muestran (se decide acá, en el servidor).
// Arriba de «Inicio», la acción rápida de la persona (sin nada que crear, no se dibuja).
type Props = {
  permisos: Permisos
  live: EstadoDelLive
  // Lo que quien mira puede crear (`opcionesDeNuevo`) y lo que el Live esconde de eso (`accionesOcultasEnElLive`).
  opcionesDeNuevo: readonly ClaveDeNuevo[]
  ocultasEnElLive: readonly ClaveDeNuevo[]
}

export function BarraLateral({ permisos, live, opcionesDeNuevo, ocultasEnElLive }: Props) {
  const entradas = entradasVisibles(permisos, 'principal', live)

  return (
    <nav aria-label="Principal">
      <BotonDeAccionRapida opciones={opcionesDeNuevo} ocultasEnElLive={ocultasEnElLive} />
      <ul className="grid gap-0.5">
        {entradas.map(({ clave, ruta, titulo, Icono }) => (
          <li key={clave}>
            <EnlaceNav ruta={ruta} titulo={titulo}>
              <Icono aria-hidden />
              <span className="truncate group-data-plegado/lateral:sr-only">{titulo}</span>
              {clave === 'chat' ? <NoLeidosDeLaBarra /> : null}
            </EnlaceNav>
          </li>
        ))}
      </ul>
    </nav>
  )
}
