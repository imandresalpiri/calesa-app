import { Suspense, type ReactNode } from 'react'
import {
  TiposCambioVigentes,
  getAjustes,
  getTiposCambioDeLaBarra,
  logoDelMenu,
} from '@/modules/empresa/shell'
import {
  BannerPerspectiva,
  ProveedorPerspectiva,
  ProveedorPreferencias,
  SaludoDeLaBarra,
  cerrarSesion,
  nombreDeSaludoDelPerfil,
  nombreVisible,
  puede,
  requerirSesion,
} from '@/modules/equipo/shell'
import { AltaDeLead, ProveedorDeEscribirPorChat } from '@/modules/leads/shell'
import { urlPublicaONull } from '@/shared/lib/almacen'
import { anchoDeEstaPeticion } from '@/shared/lib/ancho.server'
import type { ClaveDeNuevo } from '@/shared/lib/claves-de-nuevo'
import type { Permisos } from '@/shared/lib/permisos'
import { ProveedorDeAncho } from '@/shared/ui/ancho-de-pantalla'
import { EstiloDeMarca } from '@/shared/ui/estilo-de-marca'
import { SimbolosDeLista } from '@/shared/ui/lista/simbolos-de-lista'
import { MarcaDelMenu } from '@/shared/ui/marca-del-menu'
import { ProveedorDelLive } from '@/shared/ui/proveedor-del-live'
import { ProveedorRegional } from '@/shared/ui/regional'
import { BarraLateral } from './_shell/barra-lateral'
import { EsqueletoShell } from './_shell/esqueleto-shell'
import { Marco } from './_shell/marco'
import { MarcoDelLive } from './_shell/marco-del-live'
import { MenuUsuario } from './_shell/menu-usuario'
import { accionesDeLaPaleta, tiposDeLaPaleta } from './_shell/acciones-de-la-paleta'
import { HuecoBuscador } from './_shell/huecos/buscador'
import { HuecoCampana } from './_shell/huecos/campana'
import { HuecoChat } from './_shell/huecos/chat'
import { HuecoSilencioDelPush } from './_shell/huecos/silencio-del-push'
import { HuecoVentanaDeCamara } from './_shell/huecos/ventana-de-camara'
import { entradasVisibles } from './_shell/navegacion'
import { accionesOcultasEnElLive } from './_shell/nuevo/accion-rapida'
import { ElegirLaAccionRapida } from './_shell/nuevo/elegir-la-accion-rapida'
import { NuevoDeLaBarraSuperior } from './_shell/nuevo/nuevo-de-la-barra-superior'
import { opcionesDeNuevo } from './_shell/nuevo/opciones'
import { RUTAS_CON_PANTALLA } from './_shell/rutas-con-pantalla'

// Sin `leads.crear` no se monta el modal ni la `N`, ni hay una URL que lo abra. El modal lee lo que necesita al abrirse: el documento de la pantalla no lleva los
// catálogos del alta. Lo que ofrece después de guardar («Anotar el primer seguimiento», «Gestionar orígenes») depende de dos booleanos de acá.
function altaDeLead(permisos: Permisos): ReactNode {
  return puede(permisos, 'leads.crear') ? (
    <AltaDeLead
      puedeEditar={puede(permisos, 'leads.editar')}
      puedeConfigurar={puede(permisos, 'leads.configurar')}
    />
  ) : undefined
}

// «Nuevo»: sólo las claves de lo que quien mira puede crear (no `permisos.ts`: lo que el layout pasa viaja en todas las pantallas); sin nada que crear, no hay `Shift+N`.
// Con él, el modal de la acción rápida (se dibuja en un portal y no ocupa lugar en la barra): lo abre la tarjeta «Acción rápida» de `/perfil`.
function nuevoDeLaBarra(opciones: readonly ClaveDeNuevo[]): ReactNode {
  return opciones.length > 0 ? (
    <>
      <NuevoDeLaBarraSuperior opciones={opciones} />
      <ElegirLaAccionRapida opciones={opciones} />
    </>
  ) : undefined
}

// Los que la empresa eligió para la barra (hasta 3; sin ninguno, el por defecto). Sin tipos de cambio vigentes el hueco no ocupa lugar.
function tiposDeCambioDeLaBarra(
  tipos: Awaited<ReturnType<typeof getTiposCambioDeLaBarra>>,
  permisos: Permisos,
): ReactNode {
  return tipos.length > 0 ? (
    <TiposCambioVigentes
      tipos={tipos}
      puedeGestionar={puede(permisos, 'empresa.tipos_cambio.gestionar')}
    />
  ) : undefined
}

// La marca de la barra lateral: el logo y el nombre que eligió la empresa (Configuración › Empresa › «Menú lateral»). Plegada, sólo el logo o la inicial.
function marcaDeLaEmpresa(ajustes: Awaited<ReturnType<typeof getAjustes>>): ReactNode {
  const logo = logoDelMenu(ajustes)
  return (
    <MarcaDelMenu
      nombre={ajustes.nombre}
      mostrar={ajustes.menuMostrar}
      logoUrl={urlPublicaONull('marca', logo?.ruta ?? null)}
      logoOscuroUrl={urlPublicaONull('marca', logo?.rutaOscura ?? null)}
      elegido={logo?.elegido}
    />
  )
}

type SesionDelShell = Awaited<ReturnType<typeof requerirSesion>>

// El menú del usuario: quién es y las entradas de su zona (con el Modo Live, sólo lo que muestra).
function menuDelUsuario(sesion: SesionDelShell): ReactNode {
  const entradas = entradasVisibles(sesion.permisos, 'usuario', sesion.live).map(
    ({ clave, titulo, ruta }) => ({ clave, titulo, ruta }),
  )
  return (
    <MenuUsuario
      persona={{
        nombre: nombreVisible(sesion),
        email: sesion.email,
        avatarUrl: urlPublicaONull('avatares', sesion.avatarRuta),
        rol: sesion.roles[0]?.nombre ?? null,
      }}
      entradas={entradas}
      alCerrarSesion={cerrarSesion}
      puedeConfigurarAyuda={puede(sesion.permisos, 'empresa.ajustes.gestionar')}
    />
  )
}

// La ventana de cámara del Modo Live: lee lo suyo sólo con el Live encendido, por su cuenta y detrás de su <Suspense>.
function ventanaDelLive(
  sesion: SesionDelShell,
  ajustes: Awaited<ReturnType<typeof getAjustes>>,
): ReactNode {
  return (
    <HuecoVentanaDeCamara
      usuarioId={sesion.usuarioId}
      enElLive={sesion.live.encendido}
      empresa={{
        nombre: ajustes.nombre,
        logoRuta: ajustes.logoRuta,
        logoOscuroRuta: ajustes.logoOscuroRuta,
      }}
    />
  )
}

// Todo lo que depende de quién entró: la sesión, sus permisos y los ajustes de la empresa. Acá se
// leen una vez y se reparten por props a un marco que no sabe de dónde salen.
async function Shell({ children }: { children: ReactNode }) {
  const [sesion, ajustes, tiposCambio, ancho] = await Promise.all([
    requerirSesion(),
    getAjustes(),
    getTiposCambioDeLaBarra(),
    anchoDeEstaPeticion(),
  ])

  // Lo que quien mira puede crear: lo usan «Nuevo» de la barra, la acción rápida del menú y su modal.
  const opcionesNuevo = opcionesDeNuevo(sesion.permisos)

  return (
    <ProveedorRegional
      locale={ajustes.locale}
      monedaBase={ajustes.monedaBase}
      zonaHoraria={ajustes.zonaHoraria}
      zonaDeLaPersona={sesion.preferencias.zonaHoraria}
    >
      {/* El ancho de quien pide: cada lista dibuja una sola de sus vistas, ya desde el servidor (cierre 1). */}
      <ProveedorDeAncho inicial={ancho}>
        {/* El color de la empresa pisa los tokens neutros de design/tokens.css. */}
        <EstiloDeMarca color={ajustes.colorAcento} />
        {/* Los iconos que se repiten en cada fila de una lista, dibujados una vez (`<use>`): el «⋯» cuesta 3 nodos, no 6. */}
        <SimbolosDeLista />
        <ProveedorPreferencias {...sesion.preferencias}>
          {/* La perspectiva «ver como» de esta sesión, para el menú, el banner y quien la pida. */}
          <ProveedorPerspectiva perspectiva={sesion.perspectiva}>
            <ProveedorDeEscribirPorChat habilitado={puede(sesion.permisos, 'chat.participar')}>
              {/* El Modo Live: si se puede encender y si esta pantalla se dibujó con él (la cookie; `sesion.permisos` ya viene recortado). */}
              <ProveedorDelLive
                puedeEncender={sesion.live.puedeEncender}
                enElServidor={sesion.live.encendido}
              >
                {/* Con el Live encendido este dispositivo no recibe push (se vuelve a suscribir al apagarlo). */}
                <HuecoSilencioDelPush />
                <Marco
                  nombreEmpresa={ajustes.nombre}
                  marca={marcaDeLaEmpresa(ajustes)}
                  enElLive={sesion.live.encendido}
                  navegacion={
                    <BarraLateral
                      permisos={sesion.permisos}
                      live={sesion.live}
                      opcionesDeNuevo={opcionesNuevo}
                      ocultasEnElLive={accionesOcultasEnElLive(sesion.live)}
                    />
                  }
                  // Saluda a quien mira (con «Ver como» también: no al rol que imita).
                  saludo={<SaludoDeLaBarra automatico={nombreDeSaludoDelPerfil(sesion.nombre)} />}
                  tipoCambio={tiposDeCambioDeLaBarra(tiposCambio, sesion.permisos)}
                  altaDeLead={altaDeLead(sesion.permisos)}
                  nuevo={nuevoDeLaBarra(opcionesNuevo)}
                  aviso={<BannerPerspectiva />}
                  buscador={
                    <HuecoBuscador
                      acciones={accionesDeLaPaleta(sesion.permisos, sesion.live)}
                      tipos={tiposDeLaPaleta(sesion.live)}
                    />
                  }
                  // Las notificaciones son de lo que siempre se oculta en el Live: sin campana ni sus avisos.
                  campana={
                    sesion.live.encendido ? undefined : (
                      <HuecoCampana usuarioId={sesion.usuarioId} disponibles={RUTAS_CON_PANTALLA} />
                    )
                  }
                  flotante={<HuecoChat sesion={sesion} zona={ajustes.zonaHoraria} />}
                  // La ventana de cámara del Live: sólo con el Live encendido y en escritorio (la puerta lo decide en el navegador).
                  ventana={ventanaDelLive(sesion, ajustes)}
                  menuUsuario={menuDelUsuario(sesion)}
                >
                  {children}
                </Marco>
              </ProveedorDelLive>
            </ProveedorDeEscribirPorChat>
          </ProveedorPerspectiva>
        </ProveedorPreferencias>
      </ProveedorDeAncho>
    </ProveedorRegional>
  )
}

// Las pantallas con sesión. El layout en sí es estático (la cáscara es el esqueleto del marco);
// leer la sesión es de cada request y por eso va detrás de <Suspense>.
export default function LayoutApp({ children }: { children: ReactNode }) {
  return (
    <>
      {/* El marco del Live va fuera del <Suspense>: se ve ya en la cáscara de carga (el CSS lo muestra sólo con la clase `live`). */}
      <MarcoDelLive />
      <Suspense fallback={<EsqueletoShell />}>
        <Shell>{children}</Shell>
      </Suspense>
    </>
  )
}
