// Lo que «Nuevo proyecto» ofrece para elegir de una lista: el vehículo y el cliente (lead). Las lecturas las compone `src/app` (`repuestos` no importa
// `vehiculos` ni `leads`); acá van sus formas y las reglas puras de lo que se dibuja y de cuándo se puede crear.
import { z } from 'zod'
import type { Resultado } from '@/shared/lib/errores'
import type { NumerosDeLead } from '@/shared/lib/numeros-de-lead'
import type { EstadoDelFormulario } from './cliente-del-formulario'

export type VehiculoElegible = {
  id: string
  titulo: string
  origenId: string
  marca: string | null
  modelo: string | null
  anio: number | null
  vin: string | null
  lote: string | null
  portadaRuta: string | null
  // El nombre de su lead vinculado; nulo si no tiene o quien mira no lo ve.
  cliente: string | null
}

export type LeadElegible = {
  id: string
  nombre: string
  numeros: NumerosDeLead
  asesor: string | null
}

// El proyecto sin eliminar que un vehículo ya tiene: la base admite uno (`repuestos_proyecto_por_vehiculo`).
export type ProyectoDelVehiculo = { id: string; numero: number }

export type VehiculoEnLista = VehiculoElegible & { proyecto: ProyectoDelVehiculo | null }

export type PaginaElegible<T> = { filas: readonly T[]; hayMas: boolean }

type LeerUno<T> = (id: string) => Promise<Resultado<T | null>>

export type VehiculosParaElegir = {
  leer: (pedido: {
    // Lo que se busca; nulo = los más recientes.
    texto: string | null
    origenes: readonly string[]
    signal: AbortSignal
  }) => Promise<Resultado<PaginaElegible<VehiculoElegible>>>
  leerUno: LeerUno<VehiculoElegible>
  // Lo que se busca de lo escrito; nulo = no alcanza para buscar.
  interpretar: (texto: string) => string | null
}

export type LeadsParaElegir = {
  leer: (pedido: {
    texto: string | null
    signal: AbortSignal
  }) => Promise<Resultado<PaginaElegible<LeadElegible>>>
  leerUno: LeerUno<LeadElegible>
  interpretar: (texto: string) => string | null
}

export const MINIMO_PARA_BUSCAR_VEHICULOS =
  'Escribe al menos 3 letras o dígitos del título, el VIN o el lote.'
export const MINIMO_PARA_BUSCAR_LEADS = 'Escribe al menos 3 letras o un número.'

export function yaTieneProyecto(proyecto: ProyectoDelVehiculo): string {
  return `Ya tiene el proyecto N.º ${String(proyecto.numero)}`
}

/** Marca, modelo y año que el título no dice ya: el nombre de la fila no los repite. */
export function marcaModeloAnio(
  v: Pick<VehiculoElegible, 'titulo' | 'marca' | 'modelo' | 'anio'>,
): string | null {
  const titulo = v.titulo.toLocaleLowerCase('es')
  const faltan = [v.marca, v.modelo, v.anio === null ? null : String(v.anio)].filter(
    (parte): parte is string => !!parte && !titulo.includes(parte.toLocaleLowerCase('es')),
  )
  return faltan.length === 0 ? null : faltan.join(' ')
}

/** La línea que identifica al vehículo: lo que falta de su nombre, el VIN (o, sin él, el lote) y el origen. */
export function datosDelVehiculo(v: VehiculoElegible, origen: string | null): string {
  const identificacion = v.vin ? `VIN ${v.vin}` : v.lote ? `Lote ${v.lote}` : null
  return [marcaModeloAnio(v), identificacion, origen].filter(Boolean).join(' · ')
}

type DeLoEscrito = Pick<EstadoDelFormulario, 'origen' | 'vehiculoId' | 'vehiculoEtiqueta'>

/** Por qué «Crear proyecto» está apagado; nulo si ya está lo obligatorio. El cliente nunca lo es. */
export function motivoParaNoCrear(
  valores: DeLoEscrito,
  proyectoDelElegido: ProyectoDelVehiculo | null,
): string | null {
  if (valores.origen === 'externo') {
    return valores.vehiculoEtiqueta.trim() === ''
      ? 'Escribe qué vehículo es para crear el proyecto.'
      : null
  }
  if (valores.vehiculoId === '') {
    return 'Elige el vehículo para crear el proyecto.'
  }
  return proyectoDelElegido === null
    ? null
    : `Ese vehículo ya tiene el proyecto N.º ${String(proyectoDelElegido.numero)}.`
}

const esquemaDeProyectos = z.array(
  z.object({ id: z.guid(), numero: z.number(), vehiculo_id: z.guid() }),
)

/** Las filas de `repuestos_proyectos`, por vehículo; nulo si no tienen la forma esperada. */
export function proyectosPorVehiculo(filas: unknown): Map<string, ProyectoDelVehiculo> | null {
  const leidas = esquemaDeProyectos.safeParse(filas)
  return leidas.success
    ? new Map(leidas.data.map((f) => [f.vehiculo_id, { id: f.id, numero: f.numero }]))
    : null
}

/** La opción a la que lleva una flecha desde `activa` (-1: ninguna) en una lista de `total`. */
export function opcionTras(tecla: 'ArrowUp' | 'ArrowDown', activa: number, total: number): number {
  if (total === 0) return -1
  if (activa < 0) return tecla === 'ArrowDown' ? 0 : total - 1
  const paso = tecla === 'ArrowDown' ? 1 : -1
  return (activa + paso + total) % total
}
