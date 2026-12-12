import type { Metadata } from 'next'
import Link from 'next/link'
import { connection } from 'next/server'
import { Suspense, type ComponentProps, type ReactNode } from 'react'
import { z } from 'zod'
import { puede, requerirSesion } from '@/modules/equipo'
import { RegistrarVisto } from '@/modules/equipo/pantallas/visto-de-la-ficha'
import {
  PROYECTO_YA_NO_ESTA,
  TITULO_DEL_PANEL,
  cuentasDeLaHoja,
  destinoDelPanelDe,
  estadoDelProyecto,
  flujoPorConfigurar,
  hayPagoDelCliente,
  itemAbiertoDe,
  leerCatalogosDeRepuestos,
  leerFlujoDeLosPasos,
  leerItemsResueltosDelProyecto,
  leerProveedoresDeItems,
  leerProyecto,
  type ClienteDeLaCabecera,
  type PanelDelPaso,
  type ProyectoDetallado,
} from '@/modules/repuestos'
import {
  CabeceraDeProyecto,
  LineaDeLlegada,
  LineaDelAp,
} from '@/modules/repuestos/pantallas/proyectos-detalle'
import { PagosDelProyectoDiferido } from '@/modules/logistica/pantallas/dinero-proyecto'
import { leerAjustes, leerMonedasYTiposCambio } from '@/modules/empresa'
import { leerVehiculo } from '@/modules/vehiculos'
import { datosO } from '@/shared/lib/errores'
import { ZONA_POR_DEFECTO, diaEnZona } from '@/shared/lib/fechas'
import type { Permisos } from '@/shared/lib/permisos'
import { RUTAS, unParametro } from '@/shared/lib/rutas'
import { buttonVariants } from '@/shared/ui/button'
import { EstadoSinPermiso, EstadoVacio } from '@/shared/ui/estados'
import { EsqueletoListado } from '@/shared/ui/esqueletos'
import { leerClienteDelProyecto } from '../cliente-del-proyecto'
import { ItemAbierto } from '../item-abierto'
import { datosDeLaTabla } from './datos-de-la-tabla'
import { HojaDelProyecto } from './hoja-del-proyecto'
import { CargandoUnProyectoCuerpo } from './loading'
import { CLAVE_DEL_PANEL_DEL_PASO, panelAbiertoDe, panelesDisponibles } from './paneles'
import { SeccionDeCompras } from './seccion-compras'
import { SeccionDeCotizaciones } from './seccion-cotizaciones'
import {
  EsqueletoDelVehiculo,
  VehiculoDelProyecto,
  type LineasDelVehiculo,
} from './vehiculo-del-proyecto'
import { EsqueletoDeLaTarjetaDelItem, VehiculoYClienteDelItem } from './vehiculo-y-cliente-del-item'
import { SiSeVeEnElLive } from '../../_live/guarda'

export const metadata: Metadata = { title: 'Proyecto de repuestos' }

// Un proyecto de repuestos (`docs/UX.md` › «Repuestos»): su cabecera (el cliente y el vehículo, que llega en su propio `<Suspense>`), la barra de progreso (las fases del flujo del proyecto y sus hitos), las pestañas
// fijas Ítems · Cotizaciones · Pagos · Compras (`?pestana=items|cotizaciones|pagos|compras`, cada una con su permiso; por defecto Ítems = la hoja, con el botón del siguiente en cada fila). Lo que
// no existe, está eliminado o quien mira no ve se dicen igual (D49), con un enlace al listado.
export default function PaginaDeUnProyecto({ params, searchParams }: PageProps<'/repuestos/[id]'>) {
  return (
    <Suspense fallback={<CargandoUnProyectoCuerpo />}>
      <SiSeVeEnElLive area="repuestos">
        <Proyecto params={params} searchParams={searchParams} />
      </SiSeVeEnElLive>
    </Suspense>
  )
}

function NoDisponible() {
  return (
    <EstadoVacio
      titulo={PROYECTO_YA_NO_ESTA}
      accion={
        <Link href={RUTAS.repuestos} className={buttonVariants({ variant: 'outline' })}>
          Volver a Repuestos
        </Link>
      }
    />
  )
}

// Los ítems del proyecto y, con `repuestos.costos.ver`, el proveedor de cada uno (una llamada más, sobre los ids que ya llegaron). Sin el permiso, nulo: la columna «Proveedor» no existe; si la lectura
// falla, la columna queda sin dato.
async function leerLaHoja(proyectoId: string, permisos: Permisos) {
  const hoja = datosO(await leerItemsResueltosDelProyecto(proyectoId))
  if (hoja === null) return null
  if (!puede(permisos, 'repuestos.costos.ver')) return { hoja, proveedores: null }
  const leidos = await leerProveedoresDeItems(hoja.filas.map((f) => f.id))
  return { hoja, proveedores: leidos.ok ? leidos.data : {} }
}

// Las lecturas de la página tras el proyecto. Los ítems llegan resueltos en una llamada (catálogos, fase y transporte de cada uno; nulos si el proyecto dejó de verse entre
// las dos lecturas). Las que fallan suben al `error.tsx` (con «Reintentar»); el cliente llega ya resuelto
// (`leerClienteDelProyecto`). El vehículo no va aquí: lo espera su `<Suspense>` en la cabecera (su error se dice ahí y la hoja sigue). El flujo de los pasos no lanza (dice que no se pudo leer) y el pago vivo se lee sólo con `repuestos.costos.ver`:
// si falla, queda en nulo (los pasos no dicen nada del pago).
async function leerLoDelProyecto(proyecto: ProyectoDetallado, permisos: Permisos) {
  return Promise.all([
    leerLaHoja(proyecto.id, permisos),
    leerCatalogosDeRepuestos().then(datosO),
    leerMonedasYTiposCambio().then(datosO),
    leerClienteDelProyecto(proyecto, permisos),
    leerFlujoDeLosPasos(proyecto.flujo.flujoId),
    puede(permisos, 'repuestos.costos.ver')
      ? hayPagoDelCliente(proyecto.id).then((r) => (r.ok ? r.data : null))
      : Promise.resolve(null),
    leerAjustes().then((r) => (r.ok ? r.data.ajustes.zonaHoraria : ZONA_POR_DEFECTO)),
  ])
}

function vehiculoDeLaCabeceraConLineas(
  vehiculoLeido: Parameters<typeof vehiculoDeLaCabecera>[0],
  hoja: {
    llegadaDelVehiculo: Parameters<typeof LineaDeLlegada>[0]['llegada']
    apVenceEl: string | null
  },
  hoy: string,
) {
  return vehiculoDeLaCabecera(vehiculoLeido, {
    llegada: <LineaDeLlegada llegada={hoja.llegadaDelVehiculo} />,
    ap: <LineaDelAp apVenceEl={hoja.apVenceEl} hoy={hoy} />,
  })
}

// El día de hoy se cuenta en la zona de la empresa y en el servidor, no en el reloj del navegador. Sin la clave de un panel no se lee nada suyo (`?pestana=compras` sin `repuestos.costos.ver` deja sólo la hoja). Un id que no es guid no existe: se dice igual que uno ajeno.
async function Proyecto({
  params,
  searchParams,
}: Pick<PageProps<'/repuestos/[id]'>, 'params' | 'searchParams'>) {
  await connection()
  const [sesion, { id }, parametros] = await Promise.all([requerirSesion(), params, searchParams])
  if (!puede(sesion.permisos, 'repuestos.ver')) {
    return <EstadoSinPermiso />
  }
  if (!z.guid().safeParse(id).success) {
    return <NoDisponible />
  }
  const disponibles = panelesDisponibles(sesion.permisos)
  const proyecto = datosO(await leerProyecto(id))
  if (proyecto === null) {
    return <NoDisponible />
  }
  const vehiculoLeido = proyecto.vehiculoId === null ? null : leerVehiculo(proyecto.vehiculoId)
  const [laHoja, catalogos, monedas, cliente, lectura, pago, zona] = await leerLoDelProyecto(
    proyecto,
    sesion.permisos,
  )
  if (laHoja === null) {
    return <NoDisponible />
  }
  const { hoja, proveedores } = laHoja
  const delProyecto = datosDeLaTabla({ hoja, proveedores, zona })
  const hoy = diaEnZona(delProyecto.ahora, { zona })
  const vehiculo = vehiculoDeLaCabeceraConLineas(vehiculoLeido, hoja, hoy)
  const { permisos } = sesion
  const editar = puede(permisos, 'repuestos.editar')
  const activas = monedas.monedas.filter((m) => m.activa)
  const abierto = panelAbiertoDe(unParametro(parametros[CLAVE_DEL_PANEL_DEL_PASO]), disponibles)
  return (
    <CabeceraDeProyecto
      proyecto={proyecto}
      vehiculo={vehiculo}
      cliente={cliente}
      estado={estadoDelProyecto({ cerradoEn: proyecto.cerradoEn, ...cuentasDeLaHoja(hoja.filas) })}
      puedeEditar={editar}
      sinItems={hoja.filas.length === 0}
      apVenceEl={hoja.apVenceEl}
      apActualizadoEn={hoja.proyectoActualizadoEn}
      hoy={hoy}
    >
      <RegistrarVisto modulo="repuestos" tipo="proyecto_repuestos" id={proyecto.id} />
      <HojaDelProyecto
        proyectoId={proyecto.id}
        filas={hoja.filas}
        hayMas={hoja.hayMas}
        {...delProyecto}
        vistaPreferida={sesion.preferencias.vistaDeItems}
        catalogos={catalogos}
        monedas={activas}
        puedeEditar={editar}
        cerrado={proyecto.cerradoEn !== null}
        lectura={lectura}
        pago={pago}
        disponibles={disponibles}
        titulos={TITULO_DEL_PANEL}
        numero={proyecto.numero}
        panelDelServidor={panelDelServidor(abierto, {
          proyectoId: proyecto.id,
          hoja,
          monedas: activas,
          permisos,
          cerrado: proyecto.cerradoEn !== null,
        })}
        puede={puedeEnLaHoja(permisos)}
        flujo={flujoPorConfigurar(permisos, proyecto.flujo)}
        seccionesDelItem={seccionesDelItem(
          itemAbiertoDe(parametros),
          destinoDelPanelDe(parametros),
          permisos,
          tarjetaDelProyecto(vehiculoLeido, proyecto.vehiculoEtiqueta, cliente),
        )}
      />
    </CabeceraDeProyecto>
  )
}

// El panel del ítem de `?item=` en dos columnas (lo del ítem a la izquierda, sus tarjetas a la derecha; `proyecto` es la tarjeta «Vehículo y cliente»): lo dibuja el servidor y la hoja lo pone en el drawer del ítem. Llevan el id
// del ítem (y `key`) para que, al abrir otro, la hoja muestre el esqueleto hasta que lleguen las suyas. Sin `?item=` (o con `?panel=`), nulo. Una URL con el id de otro proyecto abre igual: se lee por id, bajo la RLS.
function seccionesDelItem(
  itemId: string | null,
  destino: string | null,
  permisos: Permisos,
  proyecto: ReactNode,
): { id: string; contenido: ReactNode } | null {
  if (itemId === null) return null
  return {
    id: itemId,
    contenido: (
      <Suspense key={itemId} fallback={<EsqueletoListado filas={4} columnas={2} />}>
        <ItemAbierto
          id={itemId}
          destino={destino}
          permisos={permisos}
          enLaHoja
          proyecto={proyecto}
        />
      </Suspense>
    ),
  }
}

// La tarjeta «Vehículo y cliente» del panel del ítem: espera la lectura del vehículo que ya empezó la cabecera, en su propio `<Suspense>`.
function tarjetaDelProyecto(
  leido: ReturnType<typeof leerVehiculo> | null,
  etiqueta: string | null,
  cliente: ClienteDeLaCabecera,
): ReactNode {
  return (
    <Suspense fallback={<EsqueletoDeLaTarjetaDelItem />}>
      <VehiculoYClienteDelItem leido={leido} etiqueta={etiqueta} cliente={cliente} />
    </Suspense>
  )
}

// El vehículo de la cabecera: su lectura empezó antes de esperar lo demás (va en paralelo) y la espera su `<Suspense>`. Un proyecto externo no lo lee. `lineas`: lo que el proyecto dice
// debajo del VIN (cuándo llega el vehículo, cuándo vence el AP), que ya llegó con la hoja.
function vehiculoDeLaCabecera(
  leido: ReturnType<typeof leerVehiculo> | null,
  lineas: LineasDelVehiculo,
): ReactNode {
  if (leido === null) return null
  return (
    <Suspense fallback={<EsqueletoDelVehiculo />}>
      <VehiculoDelProyecto leido={leido} lineas={lineas} />
    </Suspense>
  )
}

// Lo que la hoja necesita saber de quien mira, calculado aquí: ni las claves ni `puede()` viajan al navegador.
function puedeEnLaHoja(permisos: Permisos) {
  return {
    mover: puede(permisos, 'repuestos.mover'),
    cotizar: puede(permisos, 'repuestos.cotizar'),
    registrarPago: puede(permisos, 'repuestos.costos.editar'),
  }
}

type DatosDelPanel = {
  proyectoId: string
  hoja: { filas: ComponentProps<typeof HojaDelProyecto>['filas'] }
  monedas: { codigo: string; nombre: string }[]
  permisos: Permisos
  cerrado: boolean
}

// La pestaña abierta (la que no es Ítems) con lo que dibuja; nulo con la hoja sola.
function panelDelServidor(abierto: PanelDelPaso | null, datos: DatosDelPanel) {
  return abierto === null ? null : { panel: abierto, contenido: contenidoDelPanel(abierto, datos) }
}

// Lo que dibuja la pestaña abierta (la que no es Ítems). Compras y cotizaciones se leen recién al abrirse (`escala.md` › «Carga del cliente»); los pagos los lee el navegador.
function contenidoDelPanel(abierto: PanelDelPaso, datos: DatosDelPanel): ReactNode {
  const { proyectoId, hoja, monedas, permisos, cerrado } = datos
  const esqueleto = <EsqueletoListado filas={4} columnas={4} />
  if (abierto === 'compras') {
    return (
      <Suspense fallback={esqueleto}>
        <SeccionDeCompras
          proyectoId={proyectoId}
          items={hoja.filas.map((f) => ({ id: f.id, descripcion: f.descripcion }))}
          monedas={monedas}
          puedeEditarCostos={puede(permisos, 'repuestos.costos.editar')}
          cerrado={cerrado}
        />
      </Suspense>
    )
  }
  if (abierto === 'pagos') {
    return (
      <PagosDelProyectoDiferido
        proyectoId={proyectoId}
        cerrado={cerrado}
        puedeEditar={puede(permisos, 'repuestos.costos.editar')}
        puedeConfirmar={puede(permisos, 'logistica.pagos.confirmar')}
      />
    )
  }
  return (
    <Suspense fallback={esqueleto}>
      <SeccionDeCotizaciones
        proyectoId={proyectoId}
        monedas={monedas}
        cerrado={cerrado}
        puedeConfigurar={puede(permisos, 'repuestos.configurar')}
        puedeEditarItems={puede(permisos, 'repuestos.editar')}
      />
    </Suspense>
  )
}
