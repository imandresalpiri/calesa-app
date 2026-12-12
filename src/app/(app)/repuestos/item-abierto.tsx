import Link from 'next/link'
import type { ReactNode } from 'react'
import { leerAjustes, leerMonedasYTiposCambio } from '@/modules/empresa'
import { puede } from '@/modules/equipo'
import type { UnidadAbierta } from '@/modules/logistica'
import {
  CabeceraDeLaUnidad,
  QueFaltaDelItem,
  TarjetaDelHuecoDelItem,
} from '@/modules/logistica/pantallas/unidad-item'
import { HistorialDelItem } from '@/modules/logistica/pantallas/mover-item'
import {
  leerCatalogosDeRepuestos,
  leerCotizacionDelItem,
  leerItem,
  leerItemDelPanel,
  motivoParaNoEscribirCompras,
  rutaDeLasImagenesDelItem,
  rutaParaConfigurarElFlujo,
  tarjetasDelItem,
  type ClaveDeTarjeta,
  type ItemDelPanel,
  type LecturaDeLaCotizacionDelItem,
} from '@/modules/repuestos'
import {
  ComprasDelItemProveedorDiferido,
  ProveedorDelItemDiferido,
  TarjetaDeComprasDelItemDiferida,
} from '@/modules/repuestos/pantallas/compras-del-panel'
import { CotizacionDelItemDiferida } from '@/modules/repuestos/pantallas/cotizador-del-panel'
import {
  ColumnaDelItemDiferida,
  ItemEnDosColumnasDiferido,
  TarjetaDeImagenesDiferida,
  type LecturaDelItem,
} from '@/modules/repuestos/pantallas/items-del-panel'
import { TarjetaDeStockDelItem } from '@/modules/repuestos/pantallas/stock-del-panel'
import { datosO } from '@/shared/lib/errores'
import { ZONA_POR_DEFECTO } from '@/shared/lib/fechas'
import type { Permisos } from '@/shared/lib/permisos'
import { RUTAS } from '@/shared/lib/rutas'
import { buttonVariants } from '@/shared/ui/button'
import { EstadoSinPermiso, EstadoVacio } from '@/shared/ui/estados'
import { HUECOS_DE_LA_UNIDAD, huecosDeLaUnidad } from '../logistica/huecos-de-la-unidad'
import { rutaDeRegistrarCompra, rutaDelPanel } from './[id]/paneles'

// Lo que no existe, lo que está en la papelera y lo que la persona no ve se muestran igual: decir «no tienes permiso» confirmaría que existe.
function ItemNoDisponible() {
  return (
    <EstadoVacio
      titulo="Este repuesto ya no está disponible"
      descripcion="No existe o ya no tienes acceso."
      accion={
        <Link href={RUTAS.repuestos} className={buttonVariants({ variant: 'outline' })}>
          Volver a Repuestos
        </Link>
      }
    />
  )
}

// Lo que la Cadena muestra sin la hoja: la fila del ítem, los catálogos y monedas con que se escribe y la zona de la empresa, de sólo lectura. Cuatro lecturas más que la hoja (que ya las tiene), todas de configuración o por
// id; un fallo de ellas sube al `error.tsx` de `(app)`, como el del ítem.
async function leerLoDelItem(id: string, cerrado: boolean): Promise<LecturaDelItem | null> {
  const [fila, catalogos, monedas, zona] = await Promise.all([
    leerItem(id).then(datosO),
    leerCatalogosDeRepuestos().then(datosO),
    leerMonedasYTiposCambio().then(datosO),
    leerAjustes().then((r) => (r.ok ? r.data.ajustes.zonaHoraria : ZONA_POR_DEFECTO)),
  ])
  if (fila === null) return null
  return {
    fila,
    catalogos,
    monedas: monedas.monedas.filter((m) => m.activa),
    cerrado,
    ahora: new Date().toISOString(),
    zona,
  }
}

// La cotización en que va el ítem, sólo para quien puede leer cotizaciones (la RLS pide una de las dos claves): sin ellas, una lectura vacía diría «Por cotizar» sin saberlo.
function leerSuCotizacion(
  item: ItemDelPanel,
  permisos: Permisos,
): Promise<LecturaDeLaCotizacionDelItem> {
  if (!puede(permisos, 'repuestos.cotizar') && !puede(permisos, 'repuestos.costos.ver')) {
    return Promise.resolve({ tipo: 'sin_acceso' })
  }
  return leerCotizacionDelItem(item.proyecto.id, item.id)
}

// Lo que `logistica` necesita del ítem para dibujar la unidad y su renglón «Paso».
function unidadDelItem(item: ItemDelPanel, permisos: Permisos): UnidadAbierta {
  const { proyecto, fase } = item
  return {
    tipo: 'repuesto',
    id: item.id,
    origenId: null,
    flujoId: proyecto.flujoId,
    titulo: item.descripcion,
    faseId: item.faseId,
    faseDesde: item.faseDesde,
    situacion: 'fase',
    proyecto: { id: proyecto.id, vehiculoId: proyecto.vehiculoId },
    delPaso: {
      orden: fase?.orden ?? null,
      esFinal: fase?.esFinal ?? false,
      cerrado: proyecto.cerrado,
      flujo: {
        sinVehiculo: proyecto.flujoOrigenId === null,
        href: rutaParaConfigurarElFlujo(permisos, { origenId: proyecto.flujoOrigenId }),
      },
    },
  }
}

type Props = {
  id: string
  destino?: string | null
  permisos: Permisos
  // En la hoja del proyecto (`true`) el título del drawer ya dice qué ítem es y lo del ítem se edita con lo vivo de la hoja; en la Cadena (`false`, por defecto) lleva la cabecera de
  // la unidad y lo del ítem se lee tal como lo leyó el servidor.
  enLaHoja?: boolean
  // Sólo en la hoja: la línea «Vehículo · Cliente» (la compone la página, que ya tiene el proyecto, el vehículo y el cliente).
  ubicacion?: ReactNode
}

// El ítem con ese id y su panel (el estado y el seguimiento primero, los datos del pedido, el transporte y sus tarjetas), o el estado que toque (`docs/UX.md` › «Panel del ítem»). `repuestos` lee el ítem
// (fase, proyecto) bajo la RLS de quien mira y `logistica` dibuja lo suyo (qué falta, la línea de tiempo y las tarjetas de documentos y notas): `logistica` no importa `repuestos`, así que la unidad se arma aquí. Sin origen (quien tiene `repuestos.ver` trabaja en todos) y con el flujo de su proyecto: los huecos se
// filtran por `repuestos.ver`. No va atada a la página: la «Cadena» la monta igual. Un error de lectura sube al `error.tsx` de `(app)`, que ofrece «Reintentar».
export async function ItemAbierto({
  id,
  destino = null,
  permisos,
  enLaHoja = false,
  ubicacion = null,
}: Props) {
  if (!puede(permisos, 'repuestos.ver')) {
    return <EstadoSinPermiso />
  }
  const item = datosO(await leerItemDelPanel(id))
  if (item === null) {
    return <ItemNoDisponible />
  }
  const [lectura, cotizacion] = await Promise.all([
    enLaHoja ? null : leerLoDelItem(id, item.proyecto.cerrado),
    leerSuCotizacion(item, permisos),
  ])
  const unidad = unidadDelItem(item, permisos)
  const { huecos, aviso } = huecosDeLaUnidad(HUECOS_DE_LA_UNIDAD, {
    unidad,
    permisos,
    flujo: { ok: true, data: null },
  })
  const costosVer = puede(permisos, 'repuestos.costos.ver')
  const tarjetas = tarjetasDelItem({ costosVer })
  const derecha = tarjetas.map((clave) => (
    <TarjetaDelItem
      key={clave}
      clave={clave}
      item={item}
      unidad={unidad}
      huecos={huecos}
      permisos={permisos}
    />
  ))
  const panel = (
    <ItemEnDosColumnasDiferido
      itemId={item.id}
      izquierda={
        <ColumnaIzquierda
          item={item}
          permisos={permisos}
          queFalta={<QueFaltaDelItem unidad={unidad} huecos={huecos} destinoInicial={destino} />}
          cotizacion={cotizacion}
          historial={<HistorialDelItem unidad={unidad} huecos={huecos} />}
          ubicacion={ubicacion}
          lectura={lectura}
        />
      }
      derecha={derecha}
    />
  )
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3" data-slot="panel-de-la-unidad">
      {enLaHoja ? (
        aviso ? (
          <p className="text-(length:--text-sm) text-(--color-ink-soft)">{aviso}</p>
        ) : null
      ) : (
        <CabeceraDeLaUnidad
          unidad={unidad}
          origen={`Proyecto #${String(item.proyecto.numero)}`}
          fase={item.fase}
          aviso={aviso}
        />
      )}
      {costosVer ? (
        <ComprasDelItemProveedorDiferido itemId={item.id}>{panel}</ComprasDelItemProveedorDiferido>
      ) : (
        panel
      )}
    </div>
  )
}

type PropsDeLaIzquierda = {
  item: ItemDelPanel
  permisos: Permisos
  queFalta: ReactNode
  cotizacion: LecturaDeLaCotizacionDelItem
  historial: ReactNode
  ubicacion: ReactNode
  // Sólo en la Cadena: la hoja ya tiene lo vivo del ítem.
  lectura: LecturaDelItem | null
}

// Lo del ítem: su cabecera, el estado y seguimiento (el paso de `logistica`, la cotización al cliente y la línea de tiempo), los datos del pedido y el transporte.
function ColumnaIzquierda({
  item,
  permisos,
  queFalta,
  cotizacion,
  historial,
  ubicacion,
  lectura,
}: PropsDeLaIzquierda) {
  return (
    <ColumnaDelItemDiferida
      fase={item.fase}
      queFalta={queFalta}
      cotizacion={
        <CotizacionDelItemDiferida
          lectura={cotizacion}
          proyectoId={item.proyecto.id}
          hrefNueva={rutaDelPanel(item.proyecto.id, 'cotizaciones')}
          puedeCotizar={puede(permisos, 'repuestos.cotizar')}
          soloLectura={item.proyecto.cerrado || (item.fase?.esFinal ?? false)}
        />
      }
      historial={historial}
      ubicacion={ubicacion}
      proveedor={puede(permisos, 'repuestos.costos.ver') ? <ProveedorDelItemDiferido /> : null}
      {...(lectura === null ? {} : { lectura })}
    />
  )
}

type PropsDeTarjeta = {
  clave: ClaveDeTarjeta
  item: ItemDelPanel
  unidad: UnidadAbierta
  huecos: Parameters<typeof TarjetaDelHuecoDelItem>[0]['huecos']
  permisos: Permisos
}

// Una tarjeta de la fila de abajo, con lo que su permiso deja: las imágenes (se editan con `repuestos.editar` y el proyecto abierto, en su panel), el stock (siempre), las compras (registrar, con
// `repuestos.costos.editar` y el proyecto abierto) y las de logística (cada una, si la persona ve su hueco). Los enlaces llevan el proyecto del ítem: sirven también desde la Cadena.
function TarjetaDelItem({ clave, item, unidad, huecos, permisos }: PropsDeTarjeta) {
  const proyectoId = item.proyecto.id
  switch (clave) {
    case 'imagenes':
      return (
        <TarjetaDeImagenesDiferida
          href={rutaDeLasImagenesDelItem(proyectoId, item.id)}
          descripcion={item.descripcion}
        />
      )
    case 'stock':
      return (
        <TarjetaDeStockDelItem
          proyectoId={proyectoId}
          itemId={item.id}
          cantidad={item.cantidad}
          stockCantidad={item.stockCantidad}
        />
      )
    case 'compras':
      return (
        <TarjetaDeComprasDelItemDiferida
          hrefRegistrar={rutaDeRegistrarCompra(proyectoId, item.id)}
          hrefVerTodas={rutaDelPanel(proyectoId, 'compras')}
          motivoParaNoRegistrar={motivoParaNoEscribirCompras({
            puedeEditarCostos: puede(permisos, 'repuestos.costos.editar'),
            cerrado: item.proyecto.cerrado,
          })}
        />
      )
    case 'documentos':
    case 'notas':
      return <TarjetaDelHuecoDelItem unidad={unidad} huecos={huecos} clave={clave} />
  }
}
