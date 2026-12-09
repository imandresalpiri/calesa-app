import type { Metadata } from 'next'
import { Suspense } from 'react'
import { leerVistaDeCompartir } from '@/modules/empresa'
import { nombreDeSaludoDelPerfil, requerirSesion } from '@/modules/equipo'
import { TarjetasDelPerfil } from '@/modules/equipo/pantallas/perfil'
import { leerCampoActivoDelPerfil, textoDelCampoActivoDelPerfil } from '@/modules/leads'
import { CampoActivoDelPerfil } from '@/modules/leads/pantallas/perfil'
import { PANEL_NUEVO_VEHICULO_ABRE_EN } from '@/modules/vehiculos'
import { NuevoVehiculoAbreEn } from '@/modules/vehiculos/pantallas/perfil'
import { TurnosDelPerfil } from '@/modules/web/pantallas/perfil'
import { urlPublicaONull } from '@/shared/lib/almacen'
import { datosO } from '@/shared/lib/errores'
import { puede } from '@/shared/lib/permisos'
import { EsqueletoDeUnaTarjeta } from '@/shared/ui/esqueletos'
import { TarjetasDeAjustes } from '@/shared/ui/tarjetas-de-ajustes'
import { AyudaSeccion } from './ayuda-seccion'
import { NotificacionesSeccion } from './notificaciones-seccion'
import { leerNuevoVehiculo } from './nuevo-vehiculo'
import { ocultoEnElLive } from '../_live/guarda'
import { rotuloDeLaAccionRapida } from '../_shell/nuevo/accion-rapida'
import { opcionesDeNuevo } from '../_shell/nuevo/opciones'

export const metadata: Metadata = { title: 'Mi perfil' }

// El perfil propio: cualquiera con sesión lo edita, no pide ningún permiso. Ocho tarjetas con lo guardado a la vista (Tú, ¿Cómo te saludamos?, Preferencias, Acción
// rápida, Turnos de la web, Tu ficha en la web, Notificaciones y Ayuda); lo que se edita se abre en un modal (`?panel=`), salvo el saludo, que guarda al escribir. Con `leads.crear`, Preferencias suma el campo que
// abre activo en «Nuevo lead», y quien da de alta vehículos, «Nuevo vehículo abre en»: lo compone esta página (`equipo` no conoce `leads` ni
// `vehiculos`).
export default async function PaginaPerfil() {
  const oculto = await ocultoEnElLive('siempre-oculto')
  if (oculto) {
    return oculto
  }
  const [sesion, vistaDeLaEmpresa] = await Promise.all([requerirSesion(), leerVistaDeCompartir()])
  const [campoActivo, nuevoVehiculo] = await Promise.all([
    puede(sesion.permisos, 'leads.crear')
      ? leerCampoActivoDelPerfil(sesion.preferencias.campoActivoDelAlta).then(datosO)
      : null,
    leerNuevoVehiculo(sesion),
  ])
  return (
    <div className="grid gap-4">
      <h1 className="text-(length:--text-xl) font-semibold text-(--color-ink)">Mi perfil</h1>
      <TarjetasDeAjustes etiqueta="Mi perfil">
        <TarjetasDelPerfil
          usuarioId={sesion.usuarioId}
          nombre={sesion.nombre}
          email={sesion.email}
          avatarRuta={sesion.avatarRuta}
          avatarUrl={urlPublicaONull('avatares', sesion.avatarRuta)}
          actualizadoEn={sesion.perfilActualizadoEn}
          saludoAutomatico={nombreDeSaludoDelPerfil(sesion.nombre)}
          zonaElegida={sesion.preferencias.zonaHoraria}
          accionesRapidas={opcionesDeNuevo(sesion.permisos).map((clave) => ({
            clave,
            rotulo: rotuloDeLaAccionRapida(clave),
          }))}
          vistaDeCompartir={{
            elegida: sesion.preferencias.vistaDeCompartir,
            deLaEmpresa: vistaDeLaEmpresa,
          }}
          campoActivo={
            campoActivo
              ? {
                  resumen: textoDelCampoActivoDelPerfil(campoActivo),
                  control: <CampoActivoDelPerfil perfil={campoActivo} />,
                }
              : undefined
          }
          nuevoVehiculo={
            nuevoVehiculo
              ? { resumen: nuevoVehiculo.resumen, panel: PANEL_NUEVO_VEHICULO_ABRE_EN }
              : undefined
          }
        />
        <Suspense
          fallback={
            <>
              <EsqueletoDeUnaTarjeta />
              <EsqueletoDeUnaTarjeta />
            </>
          }
        >
          <TurnosDelPerfil
            permisos={sesion.permisos}
            miraOtroRol={sesion.perspectiva.rol !== null}
          />
        </Suspense>
        <Suspense fallback={<EsqueletoDeUnaTarjeta />}>
          <NotificacionesSeccion usuarioId={sesion.usuarioId} permisos={sesion.permisos} />
        </Suspense>
        <Suspense fallback={<EsqueletoDeUnaTarjeta />}>
          <AyudaSeccion />
        </Suspense>
      </TarjetasDeAjustes>
      {nuevoVehiculo ? (
        <NuevoVehiculoAbreEn elegidos={nuevoVehiculo.elegidos} cuantos={nuevoVehiculo.cuantos} />
      ) : null}
    </div>
  )
}
