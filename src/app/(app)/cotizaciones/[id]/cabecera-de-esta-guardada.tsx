import type { ComponentProps } from 'react'
import { seEdita, type HojaDeUnaGuardada } from '@/modules/cotizaciones'
import { CabeceraDeLaGuardada, CabeceraQuieta } from '@/modules/cotizaciones/pantallas/cotizacion'
import type { EstadoDelLive } from '@/modules/equipo'
import type { Permisos } from '@/shared/lib/permisos'
import { barraDelCliente } from '../cliente-de-la-hoja'
import type { LoDelCliente } from './cliente-de-la-guardada'
import { BarraDelClienteDeLaGuardadaDiferida } from './diferidos'
import { EstadoDeEstaGuardada } from './estado-de-la-guardada'
import { HUECOS_DE_LA_GUARDADA, dibujarHuecos } from './huecos-de-la-guardada'

// La cabecera quieta que la ranura muestra antes de hidratar, con el modo y «Ver total» de la guardada.
function reservaDeLaCabecera(hoja: HojaDeUnaGuardada) {
  return (
    <CabeceraQuieta
      cabecera={hoja.diseno.cabecera}
      modoElegido={hoja.cotizacion.modoTc}
      verTotalBs={hoja.cotizacion.verTotalBs}
      deshabilitado={!seEdita(hoja)}
    />
  )
}

// La cabecera de la guardada que la página dibuja, con lo que llenan los huecos de las áreas y el paso «Cliente» de quien lo puede cambiar (sin él, el de sólo lectura).
export function CabeceraDeEstaGuardada({
  sesion,
  hoja,
  cliente,
  delCliente,
  vehiculo,
  barra,
  huecos,
}: {
  sesion: { permisos: Permisos; live: EstadoDelLive }
  hoja: HojaDeUnaGuardada
  cliente: string | null
  delCliente: LoDelCliente | null
  vehiculo: string | null
  barra: ComponentProps<typeof CabeceraDeLaGuardada>['barra']
  huecos: Parameters<typeof dibujarHuecos>[2]
}) {
  return (
    <CabeceraDeLaGuardada
      id={hoja.cotizacion.id}
      numero={hoja.cotizacion.numero}
      clase={hoja.cotizacion.clase}
      actualizadoEn={hoja.cotizacion.actualizadoEn}
      version={hoja.cotizacion.version}
      cadena={hoja.cadena}
      venceEl={hoja.venceEl}
      vencida={hoja.vencida}
      origen={hoja.diseno.origen.nombre}
      cliente={cliente}
      clienteEditable={
        delCliente === null ? undefined : (
          <BarraDelClienteDeLaGuardadaDiferida
            {...barraDelCliente(sesion)}
            elegido={delCliente.elegido}
          />
        )
      }
      vehiculo={vehiculo}
      barra={barra}
      guardable={seEdita(hoja)}
      reservaDeLaCabecera={reservaDeLaCabecera(hoja)}
      principal={dibujarHuecos(HUECOS_DE_LA_GUARDADA, 'Principal', huecos)}
      acciones={dibujarHuecos(HUECOS_DE_LA_GUARDADA, 'Acciones', huecos)}
      insignias={dibujarHuecos(HUECOS_DE_LA_GUARDADA, 'Insignias', huecos)}
      privada={hoja.cotizacion.privada === true}
      estado={<EstadoDeEstaGuardada hoja={hoja} permisos={sesion.permisos} />}
    />
  )
}
