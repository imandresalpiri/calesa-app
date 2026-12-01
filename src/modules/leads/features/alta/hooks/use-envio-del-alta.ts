'use client'

import { useRegional } from '@/shared/ui/regional'
import type { NumerosDeLead } from '@/shared/lib/numeros-de-lead'
import { useRef, type Dispatch, type SetStateAction } from 'react'
import { olvidarDatosDelAlta } from '../../../composicion.client'
import { validarAlta, type ContextoDeAlta, type DatosDeAlta } from '../../../entities/alta'
import type { CampoDeLead } from '../../../entities/campo'
import type { ResultadoDeAlta } from '../../../entities/repositorios'
import type { Verificacion } from '../../../entities/verificacion'
import {
  conTelefonoFrenado,
  frenadoPorElTelefono,
  trasDuplicado,
  trasRechazo,
  sinLoQueSeDesactivo,
  trasValidacion,
  type Estado,
} from './estado-del-alta'
import { useCrearLead } from './use-crear-lead'

// Qué sigue a guardar: «Crear lead» (y Enter) abre «Lead creado»; `Ctrl/Cmd+S` deja el alta vacía para el siguiente; `Ctrl/Cmd+Enter`
// va directo a anotar el primer seguimiento en la ficha.
export type Despues = 'modal' | 'otro' | 'seguimiento'

export type Guardado = {
  id: string
  // Lo escrito: el título de «Lead creado». Uno tomado del limbo conserva el suyo: «Lead tomado» lo lee de la base.
  nombre: string
  numeros: NumerosDeLead
  adoptado: boolean
}

type Args = {
  estado: Estado
  setEstado: Dispatch<SetStateAction<Estado>>
  layout: readonly CampoDeLead[]
  contexto: ContextoDeAlta
  zona: string
  // Lo que se sabe del teléfono: el número, el veredicto y cómo fijar lo que dice el servidor.
  telefono: {
    numero: string | null
    verificacion: Verificacion | null
    adoptar: boolean
    fijar: (numero: string, verificacion: Verificacion) => void
  }
  // Lo guardado: limpia el borrador, deja el formulario listo para el siguiente y decide qué sigue.
  alGuardado: (guardado: Guardado, origenId: string | null, despues: Despues) => void
}

type Contexto = Pick<Args, 'estado' | 'setEstado' | 'contexto' | 'zona' | 'layout' | 'telefono'>

// Los datos del lead, sus teléfonos extra y el teléfono: lo que no pasa queda dicho en el estado y no se sigue.
function validarLosDatos(args: Contexto & { locale: string }): DatosDeAlta | null {
  const { estado, setEstado, layout, contexto, zona, locale, telefono } = args
  const maximo = contexto.telefonosExtra.puede ? contexto.telefonosExtra.maximo : 0
  const validacion = validarAlta({
    valores: estado.valores,
    layout,
    contexto,
    zona,
    locale,
    extras: { lista: estado.extras, maximo },
  })
  if (!validacion.ok) {
    setEstado((antes) => trasValidacion(antes, validacion.porCampo))
    return null
  }
  const frenado = frenadoPorElTelefono(telefono.verificacion, estado.adoptar)
  if (frenado) {
    setEstado((antes) => conTelefonoFrenado(antes, frenado))
    return null
  }
  return validacion.datos
}

// Guardar: el lead y sus teléfonos extra entran juntos en una transacción. Un duplicado no es un error: se dice junto al teléfono. Sin
// red, el intento queda esperando (con su id) y sale solo al volver.
export function useEnvioDelAlta(args: Args) {
  const { estado, setEstado, telefono, alGuardado } = args
  const { locale } = useRegional()
  const envio = useCrearLead()
  // Una sola a la vez: `envio.enCurso` se prende recién al enviar, y un segundo atajo o un clic en esa ventana saldría dos veces.
  const enviando = useRef(false)
  // Lo que pidió el último intento: el reintento al volver la conexión sigue con lo mismo.
  const ultimo = useRef<Despues>('modal')

  function resolver(dato: ResultadoDeAlta, datos: DatosDeAlta, despues: Despues): boolean {
    if (!('verificacion' in dato)) {
      const adoptado = dato.resultado === 'adoptado'
      alGuardado(
        { id: dato.id, nombre: datos.nombre, numeros: dato.numeros, adoptado },
        datos.origenId,
        despues,
      )
      return true
    }
    if (telefono.numero !== null) {
      telefono.fijar(telefono.numero, dato.verificacion)
    }
    setEstado((antes) => trasDuplicado(antes, dato.verificacion))
    return false
  }

  async function enviarDatos(datos: DatosDeAlta, despues: Despues): Promise<boolean> {
    const hecho = await envio.crear({ id: estado.id, datos, adoptar: telefono.adoptar })
    if (hecho.ok) {
      return resolver(hecho.data, datos, despues)
    }
    if ('sinRed' in hecho) {
      setEstado((antes) => ({ ...antes, pendiente: true, aviso: null }))
      return false
    }
    setEstado((antes) => trasRechazo(antes, hecho.error, hecho.porCampo))
    const sinElegir = sinLoQueSeDesactivo(hecho.porCampo)
    if (sinElegir) {
      // El origen o el tipo se desactivó (o se eliminó) mientras se escribía: lo leído ya no vale y el alta vuelve a leer lo que ofrece.
      setEstado(sinElegir)
      olvidarDatosDelAlta()
    }
    return false
  }

  async function crear(despues: Despues = ultimo.current): Promise<boolean> {
    if (envio.enCurso || enviando.current) {
      return false
    }
    ultimo.current = despues
    const datos = validarLosDatos({ ...args, locale })
    if (!datos) {
      return false
    }
    enviando.current = true
    try {
      return await enviarDatos(datos, despues)
    } finally {
      enviando.current = false
    }
  }

  return { crear, enCurso: envio.enCurso }
}
