import type { Metadata, Route } from 'next'
import Link from 'next/link'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { puede, requerirSesion } from '@/modules/equipo'
import {
  ayudaAbiertaAlEntrar,
  leerAyudaAlCotizar,
  leerCotizacion,
  leerItemsDelProyecto,
  leerProyecto,
  type CotizacionConLineas,
  type ItemParaCotizar,
} from '@/modules/repuestos'
import {
  AccionesDeCotizacion,
  type QueSeCotiza,
} from '@/modules/repuestos/pantallas/cotizador-cotizacion'
import { leerVehiculo } from '@/modules/vehiculos'
import { ClienteDelProyecto } from '@/modules/repuestos/pantallas/proyectos-detalle'
import { datosO } from '@/shared/lib/errores'
import { RUTAS, unParametro } from '@/shared/lib/rutas'
import { buttonVariants } from '@/shared/ui/button'
import { EstadoSinPermiso, EstadoVacio } from '@/shared/ui/estados'
import { EsqueletoListado } from '@/shared/ui/esqueletos'
import { SiSeVeEnElLive } from '../../../../_live/guarda'
import { leerClienteDelProyecto } from '../../../cliente-del-proyecto'
import { HojaDeLecturaConAyuda, HojaEditableConAyuda } from './hojas-con-ayuda'

export const metadata: Metadata = { title: 'Cotización de repuestos' }

// Una cotización de repuestos (8.12-3, C12; 8.12-4, C9). Pide `repuestos.ver` y `repuestos.cotizar` (D30); la autoridad es la RLS. Una cotización que no
// existe, que es de otro proyecto o que quien mira no ve, y un proyecto que no está, se dicen igual. Su `loading.tsx` repite el esqueleto del `<Suspense>` de abajo. Una borrador con el
// proyecto abierto y el snapshot válido es la hoja editable (D41: la base rechaza lo mismo); si no, la de lectura. Las dos llevan la ayuda al cotizar: `?ayuda=` (o la
// preferencia) dice si se abre al entrar y sus tablas se leen con la página.
export default function PaginaDeUnaCotizacion({
  params,
  searchParams,
}: PageProps<'/repuestos/[id]/cotizaciones/[cotizacion]'>) {
  return (
    <Suspense fallback={<EsqueletoListado filas={6} columnas={6} />}>
      <SiSeVeEnElLive area="repuestos">
        <Cotizacion params={params} searchParams={searchParams} />
      </SiSeVeEnElLive>
    </Suspense>
  )
}

function NoDisponible({ volverA }: { volverA: { href: string; texto: string } }) {
  return (
    <EstadoVacio
      titulo="Esta cotización ya no está."
      accion={
        <Link href={volverA.href as Route} className={buttonVariants({ variant: 'outline' })}>
          {volverA.texto}
        </Link>
      }
    />
  )
}

async function Cotizacion({
  params,
  searchParams,
}: PageProps<'/repuestos/[id]/cotizaciones/[cotizacion]'>) {
  await connection()
  const [sesion, { id, cotizacion }, parametros] = await Promise.all([
    requerirSesion(),
    params,
    searchParams,
  ])
  if (!puede(sesion.permisos, 'repuestos.ver') || !puede(sesion.permisos, 'repuestos.cotizar')) {
    return <EstadoSinPermiso />
  }
  const [proyecto, leida] = await Promise.all([
    leerProyecto(id).then(datosO),
    leerCotizacion(id, cotizacion).then(datosO),
  ])
  if (proyecto === null) {
    return <NoDisponible volverA={{ href: RUTAS.repuestos, texto: 'Volver a Repuestos' }} />
  }
  if (leida === null) {
    return (
      <NoDisponible
        volverA={{
          href: `${RUTAS.repuestos}/${proyecto.id}?pestana=cotizaciones`,
          texto: 'Volver al proyecto',
        }}
      />
    )
  }
  const datos = { id: proyecto.id, numero: proyecto.numero }
  const { cotizacion: c } = leida
  const editable = c.estado === 'borrador' && proyecto.cerradoEn === null && c.snapshot.ok
  // El cliente es el del proyecto, los ítems sólo se piden para editar y las tablas de ayuda son las de su moneda (un fallo no tumba la página): van juntas.
  const [delProyecto, items, queSeCotiza, ayuda] = await Promise.all([
    leerClienteDelProyecto(proyecto, sesion.permisos),
    editable ? itemsParaCotizar(proyecto.id) : Promise.resolve([]),
    queSeCotizaDe(proyecto),
    leerAyudaAlCotizar({ moneda: c.moneda }),
  ])
  const conAyuda = {
    ayuda,
    ayudaAbierta: ayudaAbiertaAlEntrar(
      unParametro(parametros['ayuda']),
      sesion.preferencias.ayudaAlCotizarRepuestos,
    ),
    puedeConfigurar: puede(sesion.permisos, 'repuestos.configurar'),
  }
  // El mismo de la cabecera de `/repuestos/<id>`: el área `cotizador` no importa `proyectos`, así que se dibuja aquí y llega a la hoja como un nodo.
  const cliente = <ClienteDelProyecto cliente={delProyecto} />
  if (editable && c.snapshot.ok) {
    return (
      <HojaEditableConAyuda
        key={c.actualizadoEn}
        cotizacion={c}
        snapshot={c.snapshot.snapshot}
        lineas={leida.lineas}
        proyecto={datos}
        queSeCotiza={queSeCotiza}
        cliente={cliente}
        items={items}
        puedeEditarItems={puede(sesion.permisos, 'repuestos.editar')}
        {...conAyuda}
      />
    )
  }
  // «Anular» vale en borrador y en aceptada con el proyecto abierto (D48); una anulada no muestra acciones.
  const anulable = c.estado !== 'anulada' && proyecto.cerradoEn === null
  return (
    <HojaDeLecturaConAyuda
      {...leida}
      {...conAyuda}
      proyecto={datos}
      queSeCotiza={queSeCotiza}
      cliente={cliente}
      nota={notaDeLectura(leida, proyecto.cerradoEn)}
      acciones={
        anulable ? <AccionesDeCotizacion cotizacion={c} proyectoId={proyecto.id} /> : undefined
      }
    />
  )
}

// Lo que se cotiza, para la cabecera: el título y el VIN del vehículo del proyecto, o lo escrito a mano de un externo. El vehículo que quien mira no ve se dice igual que
// en el panel del ítem; el VIN sólo se dibuja si hay.
async function queSeCotizaDe(proyecto: {
  vehiculoId: string | null
  vehiculoEtiqueta: string | null
  vin: string | null
}): Promise<QueSeCotiza> {
  if (proyecto.vehiculoId === null) {
    return {
      titulo: proyecto.vehiculoEtiqueta ?? 'Proyecto externo',
      vin: proyecto.vin,
    }
  }
  const resultado = await leerVehiculo(proyecto.vehiculoId)
  if (!resultado.ok) return { titulo: 'No pudimos cargar el vehículo.', vin: null }
  if (resultado.data === null) return { titulo: 'Vehículo que no puedes ver', vin: null }
  return { titulo: resultado.data.titulo, vin: resultado.data.vin }
}

// Los ítems del proyecto para «Agregar desde un ítem» (D49): el área `cotizador` no importa `items`, así que los lee la página (tope 200, `armarHoja`).
async function itemsParaCotizar(proyectoId: string): Promise<ItemParaCotizar[]> {
  const hoja = datosO(await leerItemsDelProyecto(proyectoId))
  return hoja.filas.map((f) => ({ id: f.id, descripcion: f.descripcion, cantidad: f.cantidad }))
}

function notaDeLectura({ cotizacion }: CotizacionConLineas, cerradoEn: string | null) {
  return cotizacion.estado === 'borrador' && cerradoEn !== null
    ? 'El proyecto está cerrado: reábrelo para cotizar.'
    : undefined
}
