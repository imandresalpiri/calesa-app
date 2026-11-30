'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  agruparResultados,
  buscarCotizaciones,
  buscarLeads,
  buscarVehiculos,
  seccionesQueBuscan,
  type LeidasPorTipo,
  type Seccion,
} from '@/modules/buscador/client'
import { interpretarBusqueda } from '@/modules/leads/client'
import type { Resultado } from '@/shared/lib/errores'
import { formatearFechaHora } from '@/shared/lib/fechas'
import { useRegional } from '@/shared/ui/regional'
import { buscarMencionesDeAgenda, leerPersonas } from '../../../composicion.client'
import {
  gruposDeAgenda,
  POR_CLASE_DE_MENCION,
  TITULOS_DE_GRUPO,
  type GrupoDeOpciones,
} from '../../../entities/busqueda-de-menciones'
import { etiquetaDeMencion } from '../../../entities/menciones'
import {
  MINIMO_DE_BUSQUEDA_DE_PERSONAS,
  type PersonasEncontradas,
} from '../../../entities/personas'

// Lo que dibuja el selector: bajo el mínimo, buscando, una lista (con un aviso si una lectura no llegó), sin coincidencias o el error con «Reintentar».
export type EstadoDelSelector =
  | { tipo: 'minimo' }
  | { tipo: 'cargando' }
  | { tipo: 'vacia' }
  | { tipo: 'error'; mensaje: string }
  | { tipo: 'lista'; grupos: GrupoDeOpciones[]; parcial: boolean }

const ESTADO_MINIMO: EstadoDelSelector = { tipo: 'minimo' }
const ESTADO_CARGANDO: EstadoDelSelector = { tipo: 'cargando' }
const RETRASO_EN_MS = 250
const SIN_CONEXION = 'No pudimos llegar al servidor.'

function gruposDeSeccion(seccion: Seccion): GrupoDeOpciones {
  switch (seccion.tipo) {
    case 'lead':
      return {
        clase: 'lead',
        titulo: TITULOS_DE_GRUPO.lead,
        opciones: seccion.filas.map((f) => ({
          clase: 'lead',
          id: f.id,
          etiqueta: etiquetaDeMencion(f.nombre ?? '', `Lead ${f.numero_visible ?? ''}`.trim()),
          detalle: f.numero_visible === null ? null : `N.º ${String(f.numero_visible)}`,
        })),
      }
    case 'vehiculo':
      return {
        clase: 'vehiculo',
        titulo: TITULOS_DE_GRUPO.vehiculo,
        opciones: seccion.filas.map((f) => ({
          clase: 'vehiculo',
          id: f.id,
          etiqueta: etiquetaDeMencion(f.titulo, 'Vehículo'),
          detalle: f.vin ?? f.lote,
        })),
      }
    case 'cotizacion':
      return {
        clase: 'cotizacion',
        titulo: TITULOS_DE_GRUPO.cotizacion,
        opciones: seccion.filas.map((f) => ({
          clase: 'cotizacion',
          id: f.id,
          etiqueta: etiquetaDeMencion(
            `${String(f.numero)} ${f.titulo ?? ''}`,
            `Cotización ${String(f.numero)}`,
          ),
          detalle: f.estado,
        })),
      }
  }
}

type Interpretada = NonNullable<ReturnType<typeof interpretarBusqueda>>
type Lectura = readonly [string, Resultado<unknown>]

const SIN_RESPUESTA = <T>(): Resultado<T> => ({
  ok: false,
  error: { codigo: 'inesperado', mensaje: SIN_CONEXION },
})
const atrapar = <T>(p: Promise<Resultado<T>>): Promise<Resultado<T>> =>
  p.catch(() => SIN_RESPUESTA<T>())

function lecturaDe(tipo: string, interp: Interpretada, signal: AbortSignal): Promise<Lectura> {
  const pedido = { texto: interp.texto, signal }
  const lectura =
    tipo === 'lead'
      ? buscarLeads(pedido)
      : tipo === 'vehiculo'
        ? buscarVehiculos(pedido)
        : buscarCotizaciones(pedido)
  return atrapar<unknown>(lectura).then((r) => [tipo, r] as const)
}

function gruposDePersonas(personas: PersonasEncontradas): GrupoDeOpciones[] {
  if (personas.personas.length === 0) {
    return []
  }
  const opciones = personas.personas.slice(0, POR_CLASE_DE_MENCION).map((p) => ({
    clase: 'usuario' as const,
    id: p.id,
    etiqueta: etiquetaDeMencion(p.nombre, 'Persona'),
    detalle: null,
  }))
  return [{ clase: 'usuario', titulo: TITULOS_DE_GRUPO.usuario, opciones }]
}

type Pedido = { consulta: string; yo: string; zona: string; signal: AbortSignal }

async function leer({ consulta, yo, zona, signal }: Pedido): Promise<EstadoDelSelector> {
  const interp = interpretarBusqueda(consulta)
  if (interp === null) {
    return { tipo: 'minimo' }
  }
  const pideLasPersonas =
    !interp.soloNumero && interp.texto.length >= MINIMO_DE_BUSQUEDA_DE_PERSONAS
  const [secciones, personas, agenda] = await Promise.all([
    Promise.all(seccionesQueBuscan(interp).map((tipo) => lecturaDe(tipo, interp, signal))),
    pideLasPersonas ? atrapar(leerPersonas(interp.texto, yo)) : null,
    atrapar(buscarMencionesDeAgenda({ texto: interp.texto, signal })),
  ])
  const resultados: Resultado<unknown>[] = [
    ...secciones.map((l) => l[1]),
    ...(personas ? [personas] : []),
    agenda,
  ]
  const fallo = resultados.find((r) => !r.ok)
  const porTipo = Object.fromEntries(
    secciones.flatMap(([tipo, r]) => (r.ok ? [[tipo, r.data]] : [])),
  )
  // Lo de la agenda y repuestos va después de Personas; sus fechas, en la zona de la empresa.
  const grupos = [
    ...agruparResultados(interp, porTipo as LeidasPorTipo).map(gruposDeSeccion),
    ...(personas?.ok ? gruposDePersonas(personas.data) : []),
    ...(agenda.ok ? gruposDeAgenda(agenda.data, (iso) => formatearFechaHora(iso, { zona })) : []),
  ]
  if (grupos.length > 0) {
    return { tipo: 'lista', grupos, parcial: fallo !== undefined }
  }
  return fallo?.ok === false ? { tipo: 'error', mensaje: fallo.error.mensaje } : { tipo: 'vacia' }
}

// Busca lo que se menciona mientras se tipea: espera un momento, pide en paralelo las secciones que busca el texto (más las personas, y la agenda y los
// proyectos de repuestos por `chat_menciones_buscar`) y descarta la respuesta de una búsqueda ya cancelada. El estado se deriva: lo guardado vale sólo si es de la búsqueda de ahora; si no, se está buscando.
export function useBusquedaDeMenciones(consulta: string | null, yo: string) {
  const { zonaHoraria: zona } = useRegional()
  const [intento, setIntento] = useState(0)
  const [respuesta, setRespuesta] = useState<{ clave: string; estado: EstadoDelSelector } | null>(
    null,
  )
  const minimo = useMemo(
    () => consulta !== null && interpretarBusqueda(consulta) === null,
    [consulta],
  )
  const buscado = consulta !== null && !minimo ? consulta : null
  const clave = `${String(intento)}:${buscado ?? ''}`

  useEffect(() => {
    if (buscado === null) {
      return
    }
    const controlador = new AbortController()
    const espera = setTimeout(() => {
      void leer({ consulta: buscado, yo, zona, signal: controlador.signal }).then((estado) => {
        if (!controlador.signal.aborted) {
          setRespuesta({ clave, estado })
        }
      })
    }, RETRASO_EN_MS)
    return () => {
      clearTimeout(espera)
      controlador.abort()
    }
  }, [buscado, clave, yo, zona])

  // Constantes y no objetos nuevos: quien las mira (el selector) depende de su identidad.
  const estado: EstadoDelSelector = minimo
    ? ESTADO_MINIMO
    : respuesta?.clave === clave
      ? respuesta.estado
      : ESTADO_CARGANDO
  return {
    estado,
    reintentar: () => {
      setIntento((n) => n + 1)
    },
  }
}
