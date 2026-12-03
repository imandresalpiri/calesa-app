import { WorkflowIcon } from 'lucide-react'
import { Suspense, type ReactNode } from 'react'
import { datosO, type Resultado } from '@/shared/lib/errores'
import type { Permisos } from '@/shared/lib/permisos'
import { EstadoVacio } from '@/shared/ui/estados'
import type { FlujoParaConfigurar, FlujoVisible } from '../../../entities/flujo'
import {
  leerFlujoParaConfigurar,
  leerFlujosConFases,
  leerFlujosVisibles,
} from '../../../areas/nucleo/composicion'
import {
  armarSelector,
  candidatosParaCopiar,
  entradaFija,
  flujosParaCopiar,
  nombreEnFrase,
  textoSinFlujo,
  type EntradaDelSelector,
  type FlujoFijo,
  type FlujoParaCopiar,
  type OrigenDelSelector,
} from '../../../entities/selector-de-flujos'
import { FlujoAbierto } from './flujo-abierto'
import type { HuecosDelFlujo, SeccionesDelPanel } from './huecos'

type Props = {
  permisos: Permisos
  // Todos los orígenes del catálogo, también los inactivos: los compone la página (este módulo no depende de `origenes`).
  origenes: Promise<Resultado<readonly OrigenDelSelector[]>>
  // Los roles para nombrarlos en el panel (los compone la página: `flujos` no importa `equipo`).
  roles: Promise<Resultado<{ roles: readonly { id: string; nombre: string }[]; hayMas: boolean }>>
  // El flujo que abre la página: uno de los dos del origen de la pestaña o el de los proyectos sin vehículo. Nunca otro.
  fijo: FlujoFijo
  huecos: HuecosDelFlujo
  // Lo que va sobre las fases del flujo abierto (5.08: el aviso de «fuera de regla»). Una función de servidor, no un hueco de cliente: se llama con el
  // flujo ya leído y puede leer lo suyo; va detrás de su propio `<Suspense>` sin esqueleto (lo común es que no haya nada que mostrar).
  sobreLaLista?: (flujo: FlujoParaConfigurar) => ReactNode
  // Las reglas, que se abren en el panel desde la barra del flujo (las dibuja la página).
  secciones?: SeccionesDelPanel
  // Quien sólo gestiona los catálogos de logística del origen: ve las fases sin cambiarlas (la página no le pasa huecos de escritura).
  soloLectura?: boolean
  // Los botones de los catálogos de logística y su drawer, en la barra (los compone la página: `flujos` no importa `logistica`).
  catalogos?: ReactNode
  // El id de la pestaña que abre esta pantalla: nombra la región de las fases (`aria-labelledby`). Sin él, «Fases».
  rotuladaPor?: string
}

// El editor de un flujo (5.02): la pestaña Fases de un origen (su logística o sus repuestos) o, el de los proyectos sin vehículo, Repuestos › Configuración; leído en el servidor con la sesión de quien mira y detrás
// de `<Suspense>`: el flujo fijo entero (uno que quien mira configura o, en sólo lectura, el de un origen donde gestiona los catálogos de logística) y los
// roles para nombrarlos. La base vuelve a decidir cada escritura. Una lectura que falla sube al `error.tsx` de `(app)`, que ofrece «Reintentar».
export async function PantallaDelFlujo({
  permisos,
  origenes,
  roles,
  fijo,
  huecos,
  sobreLaLista,
  secciones,
  soloLectura = false,
  catalogos = null,
  rotuladaPor,
}: Props) {
  const [flujos, listaDeOrigenes, rolesLeidos] = await Promise.all([
    leerFlujosVisibles(permisos),
    origenes,
    roles,
  ])
  const entradas = armarSelector(datosO(flujos), datosO(listaDeOrigenes))
  const entrada = entradaFija(entradas, fijo)
  if (!entrada) {
    return <EstadoVacio Icono={WorkflowIcon} titulo={textoSinFlujo(fijo)} compacto />
  }
  const flujo = datosO(await leerFlujoParaConfigurar(entrada.flujo.id))
  if (!flujo) {
    return <EstadoVacio Icono={WorkflowIcon} titulo="Este flujo ya no existe." compacto />
  }
  // En lectura, también si la entrada lo dice (sólo los catálogos del origen): la página ya no le pasa huecos de escritura.
  const lectura = soloLectura || entrada.flujo.soloLectura
  const desde = huecos.sinFases && !lectura ? await deDondeCopiar(entradas, flujo) : []
  return (
    <ConRevisar flujo={flujo} huecos={huecos}>
      {sobreLaLista ? <Suspense fallback={null}>{sobreLaLista(flujo)}</Suspense> : null}
      <FlujoAbierto
        flujo={flujo}
        nombreDelFlujo={nombreEnFrase(entrada)}
        roles={datosO(rolesLeidos).roles}
        huecos={huecos}
        secciones={secciones ?? {}}
        desde={desde}
        soloLectura={lectura}
        catalogos={catalogos}
        rotuladaPor={rotuladaPor}
      />
    </ConRevisar>
  )
}

// El proveedor de «Revisar» (hueco del área `revisar`), si la página lo pone: envuelve lo de arriba de las fases y el flujo abierto. Su botón va en la barra.
function ConRevisar({
  flujo,
  huecos,
  children,
}: {
  flujo: FlujoParaConfigurar
  huecos: HuecosDelFlujo
  children: ReactNode
}) {
  const Revisar = huecos.proveedorDeRevisar
  const contenido = <div className="grid min-w-0 gap-4">{children}</div>
  return Revisar ? <Revisar flujo={flujo}>{contenido}</Revisar> : contenido
}

// De dónde puede empezar a copiar las fases un flujo vacío: los de su ámbito que quien mira configura y que tienen alguna fase activa.
// Con fases no se pregunta. Si la lectura falla no se ofrece copiar (queda «Nueva fase»): nunca tumba la pestaña.
async function deDondeCopiar(
  entradas: readonly EntradaDelSelector<FlujoVisible>[],
  flujo: FlujoParaConfigurar,
): Promise<FlujoParaCopiar[]> {
  if (flujo.fases.length > 0) {
    return []
  }
  const conFases = await leerFlujosConFases(candidatosParaCopiar(entradas, flujo))
  return conFases.ok ? flujosParaCopiar(entradas, flujo, conFases.data) : []
}
