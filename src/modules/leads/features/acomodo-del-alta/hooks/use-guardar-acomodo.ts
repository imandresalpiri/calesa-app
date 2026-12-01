'use client'

import { useMemo, useState } from 'react'
import { enviarAccion, type Envio } from '@/shared/lib/enviar-accion'
import { avisarError, avisarExito } from '@/shared/ui/toasts'
import { useBorradorDeEstado } from '@/shared/ui/use-borrador-de-estado'
import { useUnEnvioALaVez } from '@/shared/ui/use-un-envio-a-la-vez'
import { olvidarDatosDelAlta } from '../../../composicion.client'
import {
  esquemaDelAcomodo,
  type AcomodoDelAlta,
  type LecturaDelAcomodo,
} from '../../../entities/acomodo-del-alta'
import type { CampoDeLead } from '../../../entities/campo'
import { completarElAcomodo, limpiarParaGuardar } from '../../../entities/completar-el-acomodo'
import { validarElAcomodo } from '../../../entities/validar-el-acomodo'
import { guardarAcomodoDelAlta } from '../actions/guardar-acomodo-del-alta'

export const SIN_CAMBIOS = 'No hay cambios por guardar.'
export const SE_GUARDO = 'Se guardó el acomodo.'
export const GUARDANDO = 'Guardando…'
export const MENSAJE_DE_VALIDACION =
  'No pudimos guardar: el acomodo no tiene la forma que se espera.'
const SI_RECARGAS = 'Si recargas, se pierde lo que no guardaste.'

// De dónde sale lo que el alta dibuja hoy: el de fábrica, uno propio o uno que no se pudo leer (el alta usa el de fábrica).
export type EstadoDelAcomodo = LecturaDelAcomodo['estado']

type Args = {
  // Lo leído y su versión (`alta_acomodo_actualizado_en`).
  estado: EstadoDelAcomodo
  actualizadoEn: string
  layout: readonly CampoDeLead[]
  // Con lo que arrancó el editor (lo leído, al día con el layout) y lo que tiene ahora.
  inicial: AcomodoDelAlta
  trabajo: AcomodoDelAlta
  // Lo editado pasa a otro: lo del borrador de la pestaña, lo guardado (al descartar) o el de fábrica (al restablecer).
  alReemplazar: (acomodo: AcomodoDelAlta) => void
}

type Fallo = Exclude<Envio<{ actualizadoEn: string }>, { ok: true }>

// Lo que dice un intento que no entró: el conflicto con el texto de la base y que recargar pierde lo no guardado («Recargar» lo suma `avisarError`);
// sin red, «Reintentar» (con la versión, repetirlo no pisa nada); lo demás, su motivo.
function avisarDelFallo(fallo: Fallo, reintentar: () => void) {
  if ('sinRed' in fallo) {
    avisarError(fallo.error, { alReintentar: reintentar })
    return
  }
  if (fallo.error.codigo === 'conflicto') {
    avisarError({ ...fallo.error, mensaje: `${fallo.error.mensaje} ${SI_RECARGAS}` })
    return
  }
  avisarError(fallo.error)
}

// «Guardar» y «Restablecer» del acomodo: la versión sobre la que se guarda (la leída y, después, la que devolvió la base, sin releer), lo guardado contra
// lo que se mide si hay cambios y lo cambiado en la pestaña con `useBorradorDeEstado` (por versión: otra no lo repone; tras guardar se limpia). Antes de
// enviar, `limpiarParaGuardar()` y `validarElAcomodo()` (lo mismo que dirá la base). Lo guardado lo verá el próximo alta (`olvidarDatosDelAlta()`).
export function useGuardadoDelAcomodo({
  estado: leido,
  actualizadoEn,
  layout,
  inicial,
  trabajo,
  alReemplazar,
}: Args) {
  const envio = useUnEnvioALaVez()
  const [version, setVersion] = useState(actualizadoEn)
  const [estado, setEstado] = useState<EstadoDelAcomodo>(leido)
  const [guardado, setGuardado] = useState<AcomodoDelAlta>(inicial)
  const [entro, setEntro] = useState(false)

  const valores = useMemo(() => ({ acomodo: trabajo as unknown }), [trabajo])
  const base = useMemo(() => ({ acomodo: guardado as unknown }), [guardado])
  const { limpiar } = useBorradorDeEstado({
    clave: `acomodo-del-alta:${version}`,
    valores,
    guardado: base,
    alReponer: (cambios) => {
      const leida = esquemaDelAcomodo.safeParse(cambios.acomodo)
      if (leida.success) {
        alReemplazar(completarElAcomodo({ estado: 'propio', acomodo: leida.data }, layout))
      }
    },
  })
  const hayCambios = useMemo(
    () => JSON.stringify(trabajo) !== JSON.stringify(guardado),
    [trabajo, guardado],
  )

  // Lo que entró pasa a ser lo guardado y lo editado.
  function quedo(acomodo: AcomodoDelAlta, nuevo: EstadoDelAcomodo, nuevaVersion: string) {
    limpiar()
    setVersion(nuevaVersion)
    setEstado(nuevo)
    setGuardado(acomodo)
    alReemplazar(acomodo)
    olvidarDatosDelAlta()
  }

  async function guardar() {
    const acomodo = limpiarParaGuardar(trabajo, layout)
    const revision = validarElAcomodo(acomodo)
    if (!revision.ok) {
      avisarError({ codigo: 'validacion', mensaje: revision.motivo })
      return
    }
    const r = await envio.mandar(() =>
      enviarAccion(
        guardarAcomodoDelAlta({ acomodo, actualizadoEnEsperado: version }),
        MENSAJE_DE_VALIDACION,
      ),
    )
    if (r === null) return
    if (!r.ok) {
      avisarDelFallo(r, () => void guardar())
      return
    }
    quedo(acomodo, 'propio', r.data.actualizadoEn)
    setEntro(true)
  }

  return {
    estado,
    version,
    hayCambios,
    enCurso: envio.enCurso,
    // La línea de estado junto a «Guardar».
    linea: envio.enCurso ? GUARDANDO : hayCambios ? '' : entro ? SE_GUARDO : SIN_CAMBIOS,
    guardar,
    // «Descartar» de la barra de los cambios sin guardar: vuelve a lo guardado y suelta el borrador de la pestaña.
    descartar: () => {
      limpiar()
      alReemplazar(guardado)
    },
    // «Restablecer» ya guardó el de fábrica (nulo) con esta versión: el editor vuelve a él.
    restablecido: (nuevaVersion: string, fabrica: AcomodoDelAlta) => {
      quedo(fabrica, 'fabrica', nuevaVersion)
      setEntro(false)
      avisarExito('El formulario volvió al acomodo de fábrica.')
    },
    mandar: envio.mandar,
  }
}

export type GuardadoDelAcomodo = ReturnType<typeof useGuardadoDelAcomodo>
