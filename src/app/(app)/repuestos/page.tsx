import type { Metadata } from 'next'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { puede, requerirSesion, type Sesion } from '@/modules/equipo'
import { MarcasDeVistoDeLaPagina } from '@/modules/equipo/pantallas/marcas-de-visto'
import {
  MAXIMO_DE_PAGINA_DE_REPUESTOS,
  CLAVE_DE_LEAD_DEL_PROYECTO,
  CLAVE_DE_VEHICULO,
  CLAVE_DE_VISTA_DE_LA_CADENA,
  CLAVE_DE_VISTA_DE_REPUESTOS,
  claveDelFlujo,
  esVistaDeLaCadena,
  esVistaDeStock,
  esquemaDelListado,
  estadoDelListadoDe,
  leerNumerosDeRepuestos,
  leerPaginaDeProyectos,
  nombreDelFlujoEnFrase,
  nuevoProyectoEnLaUrl,
  pedidoDelListado,
  type FlujoDeRepuestos,
  type PestanaDelAlta,
  type VistaDeRepuestos,
} from '@/modules/repuestos'
import { NumerosDeRepuestos } from '@/modules/repuestos/pantallas/flujo-numeros'
import { BotonNuevoProyecto, ListadoDeProyectos } from '@/modules/repuestos/pantallas/proyectos'
import { leerLeadParaEnlazar, telefonoParaMostrar } from '@/modules/leads'
import { leerVehiculo } from '@/modules/vehiculos'
import { datosO } from '@/shared/lib/errores'
import { CLAVE_DE_CURSOR, CLAVE_DE_POR_PAGINA, leerFiltros } from '@/shared/lib/filtros'
import { alcanceDe, type Permisos } from '@/shared/lib/permisos'
import { leerPorPagina, tamanoDePagina, tamanosHasta } from '@/shared/lib/paginacion'
import { unParametro } from '@/shared/lib/rutas'
import { EstadoSinPermiso, EstadoVacio } from '@/shared/ui/estados'
import { z } from 'zod'
import { BarraDeRepuestos } from './barra-de-repuestos'
import { dondePuedeDestrabar } from './donde-puede-destrabar'
import { EsqueletoDeRepuestos } from './esqueleto-de-repuestos'
import { ListadoDeLaCadena } from './listado-de-la-cadena'
import { ListadoDeStock } from './listado-de-stock'
import { NuevoProyecto, type LeadResueltoDeLaUrl, type VehiculoDeLaUrl } from './nuevo-proyecto'
import { BotonDeConfigurar } from './boton-de-configurar'
import { origenDeLaPagina, type OrigenDeLaPagina } from './origen-de-la-pagina'
import { telefonosDelListado } from './telefonos-del-listado'
import { grupoDeVista } from './vistas-de-repuestos'
import { ocultoEnElLive } from '../_live/guarda'

export const metadata: Metadata = { title: 'Repuestos' }

// Repuestos por origen (`docs/UX.md` › «Repuestos»): arriba se elige el origen (`?origen=`, con «Sin vehículo» al final) y abajo va lo suyo: los proyectos, una página por cursor `numero` con sus filtros en la URL; con `?vista=cadena`, la cadena de ítems por fase de su flujo (8.13-3); con `?vista=stock`, lo que está en stock (8.10-3). Lo que se ve lo decide la base (`repuestos_proyectos_listar()`
// devuelve vacío sin `repuestos.ver`); acá sólo se arma el pedido y se dibuja. Cada fila trae las cuentas de sus ítems: no hay una lectura por proyecto.
export default function PaginaDeRepuestos({ searchParams }: PageProps<'/repuestos'>) {
  return (
    <>
      {/* El h1 va fuera del Suspense: está también cargando y sin permiso (9.12-5, R3). Sin cabecera visible: la ocupa la barra de filtros. */}
      <h1 className="sr-only">Repuestos</h1>
      <Suspense fallback={<EsqueletoDeRepuestos />}>
        <Listado searchParams={searchParams} />
      </Suspense>
    </>
  )
}

type Parametros = Record<string, string | string[] | undefined>

// El `?vehiculo=` con que se abre «Nuevo proyecto»: sólo se lee con el formulario en la URL y con `repuestos.editar`; el título sale bajo la RLS de quien mira (nulo si no
// existe o no se ve).
async function vehiculoDeLaUrl(parametros: Parametros): Promise<VehiculoDeLaUrl | null> {
  const id = unParametro(parametros[CLAVE_DE_VEHICULO])
  if (!nuevoProyectoEnLaUrl(parametros) || !z.guid().safeParse(id).success) {
    return null
  }
  const vehiculo = datosO(await leerVehiculo(id ?? ''))
  return { id: id ?? '', titulo: vehiculo?.titulo ?? null, origenId: vehiculo?.origenId ?? null }
}

// El `?lead=` del formulario (el que deja «Nuevo lead» al guardar, o un enlace): sólo con el formulario en la URL, `repuestos.editar` y `leads.ver`. Su nombre sale bajo la
// RLS de quien mira (nulo si no existe, está en la papelera o el limbo, o no se ve), nunca su teléfono.
async function leadDeLaUrl(
  parametros: Parametros,
  permisos: Permisos,
): Promise<LeadResueltoDeLaUrl | null> {
  const id = unParametro(parametros[CLAVE_DE_LEAD_DEL_PROYECTO])
  if (
    !nuevoProyectoEnLaUrl(parametros) ||
    !puede(permisos, 'repuestos.editar') ||
    !puede(permisos, 'leads.ver') ||
    !z.guid().safeParse(id).success
  ) {
    return null
  }
  const lead = datosO(await leerLeadParaEnlazar(id ?? ''))
  return { id: id ?? '', titulo: lead === null ? null : lead.nombre.trim() || 'Sin nombre' }
}

// Stock lleva su buscador y sus filtros («Dónde está», «Antigüedad»), «Qué ver» y la vista «Tabla | Tarjetas» en «Vista y opciones», con el ⚙ al final de la barra.
function VistaDeStock({
  parametros,
  sesion,
  flujo,
}: {
  parametros: Parametros
  sesion: Sesion
  flujo: FlujoDeRepuestos
}) {
  return (
    <ListadoDeStock
      parametros={parametros}
      flujoId={flujo.flujoId}
      puedeEditar={puede(sesion.permisos, 'repuestos.editar')}
      vistaPreferida={sesion.preferencias.vistaDeStock}
      opciones={[grupoDeVista('stock', claveDelFlujo(flujo))]}
      acciones={<Configurar permisos={sesion.permisos} />}
    />
  )
}

// El ⚙ «Configurar» (Repuestos › Configuración) va en la fila de filtros de las tres vistas, sólo con `repuestos.configurar`.
function Configurar({ permisos }: { permisos: Permisos }) {
  return puede(permisos, 'repuestos.configurar') ? <BotonDeConfigurar /> : null
}

// Los números del flujo del origen elegido (el Modo Live).
async function NumerosDelLive({ flujo }: { flujo: FlujoDeRepuestos }) {
  return (
    <NumerosDeRepuestos
      fases={datosO(await leerNumerosDeRepuestos(flujo.flujoId))}
      flujo={nombreDelFlujoEnFrase(flujo)}
    />
  )
}

// La pestaña desde la que se abre «Nuevo proyecto».
function pestanaDelAlta(
  flujo: FlujoDeRepuestos,
  visibles: OrigenDeLaPagina['visibles'],
): PestanaDelAlta {
  return {
    origenId: flujo.origenId,
    deVehiculo: flujo.origenId !== null && flujo.usaRepuestos,
    origenes: visibles.flatMap(({ origenId, nombre, usaRepuestos }) =>
      origenId !== null && usaRepuestos ? [{ origenId, nombre }] : [],
    ),
  }
}

// Lo que quien mira puede con los leads en «Nuevo proyecto».
function leadsDeQuienMira(permisos: Permisos) {
  return {
    ve: puede(permisos, 'leads.ver'),
    crea: puede(permisos, 'leads.crear'),
    todos: alcanceDe(permisos, 'leads.ver') === 'todos',
    numeroGlobal: puede(permisos, 'leads.numero_global.ver'),
  }
}

type PropsDeLosProyectos = {
  parametros: Parametros
  sesion: Sesion
  flujo: FlujoDeRepuestos
  visibles: OrigenDeLaPagina['visibles']
}

// Los proyectos del origen elegido, con «Nuevo proyecto» (que crea ahí). Un origen que ya no usa repuestos sólo muestra los que le quedan abiertos: sin el botón.
async function VistaDeProyectos({ parametros, sesion, flujo, visibles }: PropsDeLosProyectos) {
  const esquema = esquemaDelListado()
  const tamano = tamanoDePagina({
    pedido: leerPorPagina(unParametro(parametros[CLAVE_DE_POR_PAGINA])),
    preferencia: sesion.preferencias.porPagina,
    maximo: MAXIMO_DE_PAGINA_DE_REPUESTOS,
  })
  const filtros = leerFiltros(esquema, parametros)
  const pedido = pedidoDelListado(filtros, {
    cursor: unParametro(parametros[CLAVE_DE_CURSOR]) ?? null,
    tamano,
    flujo: flujo.flujoId,
  })
  const puedeEditar = puede(sesion.permisos, 'repuestos.editar')
  // El instante de la lectura: «AP vence en 12 días» y «hace 3 días» se cuentan contra él, también al hidratar.
  const ahora = new Date()
  const [pagina, delVehiculo, delLead] = await Promise.all([
    leerPaginaDeProyectos(pedido).then(datosO),
    puedeEditar ? vehiculoDeLaUrl(parametros) : Promise.resolve(null),
    leadDeLaUrl(parametros, sesion.permisos),
  ])
  return (
    <>
      {/* La fila abre `/repuestos/<id>`, que lo registra visto: acá no hay resumen abierto, sin `parametro`. */}
      <MarcasDeVistoDeLaPagina
        modulo="repuestos"
        consultas={[{ tipo: 'proyecto_repuestos', ids: pagina.filas.map((fila) => fila.id) }]}
      >
        <ListadoDeProyectos
          pagina={pagina}
          esquema={esquema}
          estado={estadoDelListadoDe(filtros)}
          porPagina={{ valor: tamano, opciones: tamanosHasta(MAXIMO_DE_PAGINA_DE_REPUESTOS) }}
          acciones={<Configurar permisos={sesion.permisos} />}
          nuevo={puedeEditar && flujo.usaRepuestos ? <BotonNuevoProyecto /> : null}
          opciones={[grupoDeVista('proyectos', claveDelFlujo(flujo))]}
          vistaPreferida={sesion.preferencias.vistaDeProyectosDeRepuestos}
          ahora={ahora.toISOString()}
          telefonos={telefonosDelListado(pagina.filas, telefonoParaMostrar)}
        />
      </MarcasDeVistoDeLaPagina>
      <NuevoProyecto
        puedeEditar={puedeEditar}
        leads={leadsDeQuienMira(sesion.permisos)}
        vehiculoDeLaUrl={delVehiculo}
        leadDeLaUrl={delLead}
        dondePuedeDestrabar={dondePuedeDestrabar(sesion.permisos)}
        pestana={pestanaDelAlta(flujo, visibles)}
      />
    </>
  )
}

function vistaDe(parametros: Parametros): VistaDeRepuestos {
  if (esVistaDeLaCadena(unParametro(parametros[CLAVE_DE_VISTA_DE_LA_CADENA]))) return 'cadena'
  return esVistaDeStock(unParametro(parametros[CLAVE_DE_VISTA_DE_REPUESTOS]))
    ? 'stock'
    : 'proyectos'
}

// Lo de abajo de las pestañas, según la vista.
function Vista({ parametros, sesion, origen, flujo }: PropsDeLaVista) {
  // La vista «Cadena» (`?vista=cadena`, 8.13-3): los ítems por fase; con `?item=` abre el panel del ítem.
  if (origen.vista === 'cadena') {
    return (
      <ListadoDeLaCadena
        parametros={parametros}
        permisos={sesion.permisos}
        flujo={flujo}
        opciones={[grupoDeVista('cadena', claveDelFlujo(flujo))]}
        acciones={<Configurar permisos={sesion.permisos} />}
      />
    )
  }
  // La vista «Stock» (`?vista=stock`, 8.10-3) no lee proyectos ni ofrece «Nuevo proyecto».
  if (origen.vista === 'stock') {
    return <VistaDeStock parametros={parametros} sesion={sesion} flujo={flujo} />
  }
  return (
    <VistaDeProyectos
      parametros={parametros}
      sesion={sesion}
      flujo={flujo}
      visibles={origen.visibles}
    />
  )
}

type PropsDeLaVista = {
  parametros: Parametros
  sesion: Sesion
  origen: OrigenDeLaPagina
  flujo: FlujoDeRepuestos
}

async function Listado({
  searchParams,
}: {
  searchParams: PageProps<'/repuestos'>['searchParams']
}) {
  const oculto = await ocultoEnElLive('repuestos.estadisticas')
  if (oculto) {
    return oculto
  }
  await connection()
  const [sesion, parametros] = await Promise.all([requerirSesion(), searchParams])
  if (!puede(sesion.permisos, 'repuestos.ver')) {
    return <EstadoSinPermiso />
  }
  // Con el Modo Live (la guarda ya dejó pasar sólo «Sólo estadísticas»): las pestañas y los números por fase, sin vistas, ⚙ ni «Nuevo proyecto».
  const live = sesion.live.encendido
  const origen = await origenDeLaPagina(
    parametros,
    sesion,
    live ? 'proyectos' : vistaDe(parametros),
  )
  const flujo = origen.elegido
  if (flujo === null) {
    return <EstadoVacio compacto titulo="Todavía no hay ningún flujo de repuestos." />
  }
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <BarraDeRepuestos origen={origen} permisos={sesion.permisos} soloOrigenes={live} />
      {/* Cada origen empieza de cero: ni filtros a medio escribir ni lo ya cargado del anterior. */}
      <div key={flujo.flujoId} className="grid grid-cols-[minmax(0,1fr)] gap-4">
        {live ? (
          <NumerosDelLive flujo={flujo} />
        ) : (
          <Vista parametros={parametros} sesion={sesion} origen={origen} flujo={flujo} />
        )}
      </div>
    </div>
  )
}
