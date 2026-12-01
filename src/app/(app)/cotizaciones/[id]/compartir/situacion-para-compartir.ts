// La situación de una cotización al compartirla (`SituacionParaCompartir`): lo que el panel avisa (inválida o reportada, subasta pasada,
// vencida) y ofrece («Actualizar datos del vehículo», «Crear una nueva», el asistente de IA), con la sesión de quien pide. Lo que no se lee
// no se avisa: nunca un estado inventado. Las lecturas van en paralelo y sólo las que aplican (apibara y la subasta, en un origen de subasta
// con vehículo).
import 'server-only'
import { puedeCrearPlantillaDeArte } from '@/modules/artes'
import { leerInsigniaDeLaCotizacion, type SituacionParaCompartir } from '@/modules/cotizaciones'
import { atajosDelAsistente, integracionActiva } from '@/modules/empresa'
import { puede, type requerirSesion } from '@/modules/equipo'
import { getOrigenes } from '@/modules/origenes'
import {
  avisoDeSubastaCerrada,
  editablesDe,
  entradaDeRefresco,
  situacionDelAviso,
  type Vehiculo,
} from '@/modules/vehiculos'
import { oNulo } from '../../datos-de-la-tarjeta'

type Sesion = Awaited<ReturnType<typeof requerirSesion>>

type Pedido = {
  sesion: Sesion
  // Nula en «Compartir» de un vehículo sin cotización: no hay insignia, vigencia ni vencimiento que avisar (el origen sale del vehículo).
  cotizacion: { id: string; clase: 'preventa' | 'final'; origenId: string } | null
  origenId: string
  vencida: boolean
  venceEl: string | null
  vehiculo: Vehiculo | null
  // Cuándo se consultó a apibara por última vez (`apibara_sync_en`); nulo si nunca.
  sincronizadoEn: string | null
}

// El instante como ISO de `Date` (la base puede mandarlo con microsegundos o con `+00:00`).
function iso(texto: string): string | null {
  const ms = Date.parse(texto)
  return Number.isNaN(ms) ? null : new Date(ms).toISOString()
}

type DeLaSubasta = {
  conFuente: boolean
  editable: boolean
  aviso: Awaited<ReturnType<typeof avisoDeSubastaCerrada>>
}

const SIN_SUBASTA: DeLaSubasta = { conFuente: false, editable: false, aviso: null }

async function subastaYRefresco(
  sesion: Sesion,
  vehiculo: Vehiculo,
  origenId: string,
): Promise<DeLaSubasta> {
  const origenes = await getOrigenes(true)
  const origen = origenes.ok ? origenes.data.find((o) => o.id === origenId) : undefined
  if (origen?.tipo !== 'subasta') {
    return SIN_SUBASTA
  }
  const [apibaraActiva, editables] = await Promise.all([
    integracionActiva('apibara'),
    editablesDe(sesion, [vehiculo]),
  ])
  const editable = editables.has(vehiculo.id)
  const aviso = await avisoDeSubastaCerrada({
    vehiculo,
    origen: { id: origen.id, nombre: origen.nombre, tipo: origen.tipo },
    permisos: sesion.permisos,
    editable,
    apibaraActiva,
    ahora: new Date(),
  })
  return { conFuente: apibaraActiva, editable, aviso }
}

function subastaPasada({ aviso }: DeLaSubasta): SituacionParaCompartir['subastaPasada'] {
  if (aviso === null) {
    return null
  }
  return {
    cierre: aviso.cierre === null ? null : iso(aviso.cierre),
    situacion: situacionDelAviso(aviso.situacion),
  }
}

// «Actualizado…»: con fuente, la última consulta a apibara (o, sin ella, la última edición); sin fuente, la última edición.
function actualizacion(
  vehiculo: Vehiculo,
  { conFuente }: DeLaSubasta,
  sincronizadoEn: string | null,
): SituacionParaCompartir['actualizacion'] {
  const fecha = iso(conFuente ? (sincronizadoEn ?? vehiculo.actualizadoEn) : vehiculo.actualizadoEn)
  return fecha === null ? null : { fecha, conFuente }
}

function paraActualizar(
  vehiculo: Vehiculo,
  { conFuente, editable }: DeLaSubasta,
  { origenId, puedeConfigurar }: { origenId: string; puedeConfigurar: boolean },
): SituacionParaCompartir['paraActualizar'] {
  const entrada = entradaDeRefresco(vehiculo)
  if (!conFuente || !editable || entrada === null) {
    return null
  }
  return {
    vehiculoId: vehiculo.id,
    origenId,
    entrada,
    actualizadoEn: vehiculo.actualizadoEn,
    puedeConfigurar,
  }
}

export async function situacionParaCompartir({
  sesion,
  cotizacion,
  origenId,
  vencida,
  venceEl,
  vehiculo,
  sincronizadoEn,
}: Pedido): Promise<SituacionParaCompartir> {
  // Una lectura de la subasta que falla no avisa nada (`oNulo`).
  const [insignia, asistente, leida] = await Promise.all([
    cotizacion === null ? null : leerInsigniaDeLaCotizacion(cotizacion, sesion.permisos),
    atajosDelAsistente(),
    vehiculo === null ? null : oNulo(subastaYRefresco(sesion, vehiculo, origenId)),
  ])
  const puedeConfigurar = puede(sesion.permisos, 'empresa.ajustes.gestionar')
  const deLaSubasta = leida ?? SIN_SUBASTA
  return {
    origenId,
    insignia: insignia?.texto ?? null,
    vencida,
    venceEl,
    subastaPasada: subastaPasada(deLaSubasta),
    actualizacion: vehiculo === null ? null : actualizacion(vehiculo, deLaSubasta, sincronizadoEn),
    paraActualizar:
      vehiculo === null
        ? null
        : paraActualizar(vehiculo, deLaSubasta, { origenId, puedeConfigurar }),
    puedeCrearPlantilla: puedeCrearPlantillaDeArte(sesion.permisos, origenId),
    puedeConfigurar,
    asistente,
  }
}
