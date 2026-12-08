'use client'

import { useMemo, useState, type Dispatch, type SetStateAction } from 'react'
import type { ErrorApp } from '@/shared/lib/errores'
import { useAtajo } from '@/shared/ui/atajos'
import { useBorradorDeEstado } from '@/shared/ui/use-borrador-de-estado'
import { useReintentoAlVolver } from '@/shared/ui/use-reintento-al-volver'
import { validarVehiculo, type Fuentes } from '../../../entities/esquema'
import type { DatosDeSubasta } from '../../../entities/subasta'
import {
  conDatosDeSubasta,
  valoresIniciales,
  type ValorDeFormulario,
  type ValoresDeFormulario,
} from '../../../entities/formulario'
import type { Vehiculo } from '../../../entities/vehiculo'
import { useVehiculos, type Envio as EnvioDeAccion } from './use-vehiculos'
import type { ContextoDeAlta } from '../../../entities/permisos'

// La consulta a apibara que llenó la ficha (`consulta`, lo que viaja al guardar; `raw`, para traer
// las fotos después), y de qué línea de lo pegado salió (si salió de una).
export type DeSubasta = { consulta: string; raw: Record<string, unknown>; clave: string | null }

export type Guardado = {
  id: string
  numero: number | null
  // El título con que se guardó: «Vehículo creado · <título>» lo dibuja sin leerlo.
  titulo: string
  seguir: boolean
  // Se guardó con `Ctrl/Cmd+S`: en el alta, el aviso «… creado» y se cierra (con Enter o el botón, «Vehículo creado»).
  porAtajo: boolean
  // Lo que se dio de alta venía de apibara: quedan las fotos por traer.
  subasta: DeSubasta | null
}

type Args = {
  origenId: string
  // null = un alta.
  vehiculo: Vehiculo | null
  // Los datos comunes, los campos activos del layout y las categorías: el mismo esquema que
  // vuelve a armar el servidor.
  fuentes: Fuentes
  // Si quien mira no puede guardar, los atajos no hacen nada y no hay borrador.
  activo: boolean
  alGuardar: (guardado: Guardado) => void
  // Desde dónde se da de alta: el inventario (por defecto) o la hoja de cotizar (cada uno pide su permiso).
  contexto?: ContextoDeAlta
  // Lo que llega puesto en un alta (lo buscado en el panel de la hoja de cotizar): es parte de los valores de partida, no algo escrito, y gana
  // sobre el borrador. Estable entre dibujos.
  precarga?: DatosDeSubasta | null
  // Sin conexión no se envía ni queda esperando (la hoja de cotizar: nada se crea solo al volver la red).
  exigeRed?: boolean
}

type Estado = {
  // El id del alta en curso: lo genera el navegador, así reintentar no duplica.
  id: string
  valores: ValoresDeFormulario
  errores: Record<string, string>
  // «Rosa cambió este vehículo hace 3 min.»
  conflicto: string | null
  aviso: string | null
  // Un guardado que no llegó al servidor y espera a que vuelva la conexión.
  pendiente: Envio | null
  // De dónde se llenó la ficha, si fue de apibara. Viaja con el alta; editar no la lleva.
  subasta: DeSubasta | null
}

const nuevoId = () => crypto.randomUUID()

// Cómo se pidió guardar: «y seguir» (`Ctrl/Cmd+Enter`, o «Guardar y cargar otro») o con `Ctrl/Cmd+S`.
type Envio = { seguir: boolean; porAtajo: boolean }

const limpio = (id: string, valores: ValoresDeFormulario): Estado => ({
  id,
  valores,
  errores: {},
  conflicto: null,
  aviso: null,
  pendiente: null,
  subasta: null,
})

// Lo que trajo apibara puesto encima de lo que había; los errores de antes ya no valen.
function conSubasta(
  antes: Estado,
  datos: DatosDeSubasta,
  subasta: DeSubasta | null,
  fuentes: Fuentes,
): Estado {
  return {
    ...antes,
    valores: conDatosDeSubasta(antes.valores, datos, fuentes.campos, {
      zona: fuentes.zona,
      locale: fuentes.locale,
    }),
    errores: {},
    aviso: null,
    subasta,
  }
}

// Lo que queda en pantalla después de un guardado que el servidor rechazó. Lo que ya se dice
// junto a un campo o en el aviso de conflicto no se repite arriba.
function trasRechazo(antes: Estado, error: ErrorApp, porCampo?: Record<string, string>): Estado {
  const esConflicto = error.codigo === 'conflicto'
  return {
    ...antes,
    pendiente: null,
    errores: porCampo ?? {},
    conflicto: esConflicto ? error.mensaje : null,
    aviso: esConflicto || porCampo ? null : error.mensaje,
  }
}

// Lo que muestra el formulario al abrirse: lo guardado, o en un alta el valor por defecto de cada
// campo del layout.
function useValoresIniciales(
  fuentes: Fuentes,
  vehiculo: Vehiculo | null,
  precarga: DatosDeSubasta | null,
): ValoresDeFormulario {
  return useMemo(() => {
    const valores = valoresIniciales({
      comunes: fuentes.comunes,
      campos: fuentes.campos,
      vehiculo,
      zona: fuentes.zona,
      locale: fuentes.locale,
    })
    return conPrecarga(valores, precarga, fuentes)
  }, [fuentes, vehiculo, precarga])
}

const conPrecarga = (
  valores: ValoresDeFormulario,
  precarga: DatosDeSubasta | null,
  { campos, zona, locale }: Fuentes,
): ValoresDeFormulario =>
  precarga ? conDatosDeSubasta(valores, precarga, campos, { zona, locale }) : valores

// Escribir un campo (su motivo y el aviso ya no valen) y llenar con lo que trajo apibara (o, sin `raw`, sólo con lo que se pegó), encima de lo
// que ya hay: queda editable, nada se guarda hasta que la persona lo confirme.
function escriturasDe(setEstado: Dispatch<SetStateAction<Estado>>, fuentes: Fuentes) {
  return {
    cambiar: (clave: string, valor: ValorDeFormulario) => {
      setEstado((antes) => {
        const { [clave]: _resuelto, ...errores } = antes.errores
        return { ...antes, valores: { ...antes.valores, [clave]: valor }, errores, aviso: null }
      })
    },
    aplicarSubasta: (datos: DatosDeSubasta, subasta: DeSubasta | null) => {
      setEstado((antes) => conSubasta(antes, datos, subasta, fuentes))
    },
  }
}

// El título con que se guardó, sin los blancos de las puntas.
const tituloDe = ({ titulo }: ValoresDeFormulario): string =>
  typeof titulo === 'string' ? titulo.trim() : ''

// `Ctrl/Cmd+S` guarda; «Guardar y seguir» (`Ctrl/Cmd+Enter`), en un alta, deja el formulario listo para el siguiente.
function useAtajosDeGuardar(
  enviar: (seguir: boolean, porAtajo?: boolean) => Promise<boolean>,
  activo: boolean,
  esAlta: boolean,
) {
  useAtajo('guardar', () => void enviar(false, true), activo)
  useAtajo('guardarYSeguir', () => void enviar(esAlta), activo)
}

// El estado de dar de alta o editar un vehículo: valida con el esquema del layout antes de enviar,
// pinta los motivos junto a cada campo, guarda un borrador de lo escrito, muestra el conflicto si
// otra persona lo cambió y, si se cae la conexión, conserva todo y reintenta al volver.
// El alta: el id del intento, lo escrito, desde dónde (el inventario por defecto) y la consulta a apibara si la ficha vino de ahí.
function pedidoDeAlta(estado: Estado, origenId: string, contexto: Args['contexto']) {
  return {
    id: estado.id,
    origenId,
    valores: estado.valores,
    ...(contexto ? { contexto } : {}),
    ...(estado.subasta ? { consulta: estado.subasta.consulta } : {}),
  }
}

// El borrador de lo escrito, por vehículo (o por origen en un alta). Lo precargado gana sobre lo repuesto.
function useBorradorDelFormulario(
  { origenId, vehiculo, fuentes, activo, precarga = null }: Args,
  valores: ValoresDeFormulario,
  iniciales: ValoresDeFormulario,
  setEstado: Dispatch<SetStateAction<Estado>>,
) {
  return useBorradorDeEstado({
    clave: vehiculo ? `vehiculo-${vehiculo.id}` : `vehiculo-nuevo-${origenId}`,
    valores,
    guardado: iniciales,
    alReponer: (cambios) => {
      setEstado((antes) => ({
        ...antes,
        valores: conPrecarga({ ...antes.valores, ...cambios }, precarga, fuentes),
      }))
    },
    activo,
  })
}

export function useFormularioDeVehiculo(args: Args) {
  const { origenId, vehiculo, fuentes, activo, alGuardar, contexto } = args
  const { precarga = null, exigeRed = false } = args
  const iniciales = useValoresIniciales(fuentes, vehiculo, precarga)
  const [estado, setEstado] = useState(() => limpio(vehiculo?.id ?? nuevoId(), iniciales))
  const ediciones = useVehiculos()
  const borrador = useBorradorDelFormulario(args, estado.valores, iniciales, setEstado)
  const { cambiar, aplicarSubasta } = escriturasDe(setEstado, fuentes)

  function guardado(numero: number | null, envio: Envio) {
    borrador.limpiar()
    // Tras un alta, el formulario queda listo para el siguiente, con otro id.
    setEstado(vehiculo ? limpio(vehiculo.id, estado.valores) : limpio(nuevoId(), iniciales))
    alGuardar({
      id: estado.id,
      numero,
      titulo: tituloDe(estado.valores),
      ...envio,
      subasta: estado.subasta,
    })
  }

  async function enviar(seguir: boolean, porAtajo = false): Promise<boolean> {
    if (!activo || ediciones.enCurso || (exigeRed && !navigator.onLine)) {
      return false
    }
    const validacion = validarVehiculo(fuentes, estado.valores)
    if (!validacion.ok) {
      setEstado((antes) => ({ ...antes, errores: validacion.porCampo, aviso: null }))
      return false
    }
    const { valores } = estado
    const envio = { seguir, porAtajo }
    if (vehiculo) {
      const { id, actualizadoEn: actualizadoEnEsperado } = vehiculo
      return resolver(await ediciones.guardar({ id, actualizadoEnEsperado, valores }), null, envio)
    }
    const creado = await ediciones.crear(pedidoDeAlta(estado, origenId, contexto))
    return resolver(creado, creado.ok ? creado.data.numero : null, envio)
  }

  function resolver(
    resultado: EnvioDeAccion<unknown>,
    numero: number | null,
    envio: Envio,
  ): boolean {
    if (resultado.ok) {
      guardado(numero, envio)
      return true
    }
    if ('sinRed' in resultado) {
      setEstado((antes) => ({ ...antes, pendiente: envio, aviso: null }))
      return false
    }
    setEstado((antes) => trasRechazo(antes, resultado.error, resultado.porCampo))
    return false
  }

  // Al volver la conexión sale solo lo que quedó esperando: el alta lleva su id y guardar lo ya
  // guardado no es un conflicto.
  const enLinea = useReintentoAlVolver(estado.pendiente, ({ seguir, porAtajo }) =>
    enviar(seguir, porAtajo),
  )
  useAtajosDeGuardar(enviar, activo, vehiculo === null)

  return {
    valores: estado.valores,
    errores: estado.errores,
    conflicto: estado.conflicto,
    aviso: estado.aviso,
    esperandoConexion: estado.pendiente !== null,
    enLinea,
    enCurso: ediciones.enCurso,
    subasta: estado.subasta,
    aplicarSubasta,
    cambiar,
    enviar,
    // Antes de recargar la versión de otra persona: lo escrito se descarta a propósito.
    descartarBorrador: borrador.limpiar,
    // Lo escrito difiere de lo guardado (o de los valores por defecto de un alta): una salida desde un aviso lo perdería.
    hayCambios: JSON.stringify(estado.valores) !== JSON.stringify(iniciales),
  }
}

export type FormularioDeVehiculo = ReturnType<typeof useFormularioDeVehiculo>
