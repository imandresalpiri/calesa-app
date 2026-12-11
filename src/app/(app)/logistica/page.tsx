import type { Metadata } from 'next'
import { Suspense } from 'react'
import { getLive } from '@/modules/equipo'
import {
  buscaEnTodos,
  CLAVE_DE_BUSQUEDA_DE_LA_CADENA,
  CLAVE_DE_DONDE_BUSCAR,
  type OrigenDeLaCadena,
} from '@/modules/logistica'
import { EsqueletoDeLaBandeja } from '@/modules/logistica/pantallas/alertas-esqueletos'
import { BuscadorDeDondeEsta, CabeceraDeLaCadena } from '@/modules/logistica/pantallas/cadena'
import { EsqueletoDeLaFila } from '@/modules/logistica/pantallas/cadena-esqueletos'
import { DrawerDelLote, ProveedorDeLaSeleccion } from '@/modules/logistica/pantallas/mover'
import { puede, type Permisos } from '@/shared/lib/permisos'
import { unParametro } from '@/shared/lib/rutas'
import { abrirLaPestana } from './abrir-la-pestana'
import { BandejaDelOrigen } from './bandeja-del-dia'
import { BarraDeLogistica } from './barra-de-logistica'
import { CadenaDelOrigen } from './cadena-del-origen'
import { LoQueSeBusca } from './donde-esta'
import { EsqueletoDeLaBarra } from './esqueleto-de-la-barra'
import { CAJA_DE_HOY, EsqueletoDeHoy } from './esqueleto-de-hoy'
import { SiSeVeEnElLive } from '../_live/guarda'

export const metadata: Metadata = { title: 'Logística' }

const CAJA_DE_LA_CADENA = 'grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3'

// `/logistica` es «Hoy» del origen elegido (sin `?origen=`, el último que usó la persona): arriba la Cadena, una franja baja de pastillas de fase que se desplaza de lado (cuántos vehículos tiene
// cada una y cuántos están demorados o trabados) con «Dónde está» (`?q=`; `?en=todos`), y debajo la bandeja del día; cada una carga en paralelo tras su `<Suspense>`. Clic en
// una fase lleva a su lista (`/logistica/fase/[fase]`), «Ver todos» de un grupo a `/logistica/bandeja/[grupo]` y un vehículo a su página (`/logistica/vehiculo/[id]`): nunca un
// drawer. Con `?panel=lote` («Mover el contenedor») se abre el lote de un contenedor o un embarque.
export default function PaginaDeLogistica({ searchParams }: PageProps<'/logistica'>) {
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
      {/* El h1 va fuera del Suspense: está también cargando y sin permiso. Sin cabecera visible: la ocupa la barra. */}
      <h1 className="sr-only">Logística</h1>
      <SiSeVeEnElLive area="logistica.cadena">
        <Suspense fallback={<EsqueletoDeLaBarra />}>
          <BarraDeLogistica searchParams={searchParams} pestana="hoy" />
        </Suspense>
        <Suspense fallback={<EsqueletoDeHoy />}>
          <Hoy searchParams={searchParams} />
        </Suspense>
      </SiSeVeEnElLive>
    </div>
  )
}

// `?panel=lote` («Mover el contenedor») abre el lote de un contenedor o un embarque, por su id; sólo se arma con `flujos.mover` en el origen y la base vuelve a decidir al mover.
function pideElLote(
  parametros: Record<string, string | string[] | undefined>,
  permisos: Permisos,
  origenId: string,
): boolean {
  return (
    unParametro(parametros['panel']) === 'lote' &&
    (puede(permisos, 'flujos.mover', origenId) ||
      puede(permisos, 'flujos.mover.cualquiera', origenId))
  )
}

// El origen se abre una sola vez para las dos partes: «sin permiso» o «sin origen» se dice una vez.
async function Hoy({ searchParams }: Pick<PageProps<'/logistica'>, 'searchParams'>) {
  const abierta = await abrirLaPestana(searchParams, 'hoy')
  if (abierta.tipo === 'estado') return abierta.estado
  const { permisos, origen, origenes, parametros } = abierta
  // Con el Modo Live («Sólo la cadena») se sale antes de armar la bandeja, que así ni se lee ni se dibuja; tampoco «Dónde está» ni el lote.
  if ((await getLive()).encendido) return <CadenaEnElLive origen={origen} />

  const q = (unParametro(parametros[CLAVE_DE_BUSQUEDA_DE_LA_CADENA]) ?? '').trim().slice(0, 100)
  const enTodos = buscaEnTodos(unParametro(parametros[CLAVE_DE_DONDE_BUSCAR]))

  const hoy = (
    <div className={CAJA_DE_HOY}>
      <section aria-label={`La cadena de ${origen.nombre}`} className={CAJA_DE_LA_CADENA}>
        <CabeceraDeLaCadena>
          <BuscadorDeDondeEsta origenId={origen.id} q={q} enTodos={enTodos} />
        </CabeceraDeLaCadena>
        <LoQueSeBusca q={q} enTodos={enTodos} origen={origen} origenes={origenes} />
        <Suspense
          // Otro origen es otra cadena: nada de la anterior se arrastra.
          key={origen.id}
          fallback={<EsqueletoDeLaFila />}
        >
          <CadenaDelOrigen
            origen={origen}
            enlaceAFlujos={puede(permisos, 'flujos.configurar', origen.id)}
          />
        </Suspense>
      </section>
      <Suspense key={origen.id} fallback={<EsqueletoDeLaBandeja />}>
        <BandejaDelOrigen permisos={permisos} origenId={origen.id} />
      </Suspense>
    </div>
  )
  if (!pideElLote(parametros, permisos, origen.id)) return hoy
  return (
    <ProveedorDeLaSeleccion origenId={origen.id} firmaDelPedido="lote">
      {hoy}
      <DrawerDelLote origenId={origen.id} />
    </ProveedorDeLaSeleccion>
  )
}

// La cadena con el Modo Live: la fila del origen, sin enlaces a las fases ni a configurar el flujo.
function CadenaEnElLive({ origen }: { origen: OrigenDeLaCadena }) {
  return (
    <section aria-label={`La cadena de ${origen.nombre}`} className={CAJA_DE_LA_CADENA}>
      <CabeceraDeLaCadena />
      <Suspense key={origen.id} fallback={<EsqueletoDeLaFila />}>
        <CadenaDelOrigen origen={origen} enlaceAFlujos={false} sinEnlaces />
      </Suspense>
    </section>
  )
}
