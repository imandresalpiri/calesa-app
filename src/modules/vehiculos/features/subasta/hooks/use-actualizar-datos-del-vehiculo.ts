'use client'

import { useEffect, useRef, useState } from 'react'
import type { AccionDelAviso } from '@/shared/lib/acciones-del-aviso'
import { avisar, avisarError, avisarExito } from '@/shared/ui/toasts'
import { resumenDeActualizarLosDatos } from '../../../entities/actualizar-datos-del-vehiculo'
import { PEDIDO_DE_LA_INTEGRACION } from '../../../entities/apibara'
import { RUTA_DE_INTEGRACIONES } from '../ruta'
import type { EntradaDelRefresco } from './use-refresco-en-el-lugar'
import { useRefrescoDeSubasta, type ResultadoDelRefresco } from './use-refresco-de-subasta'

// Consultar a apibara gasta cuota: `confirmando` es el toque que se pide antes.
export type FaseDelIcono = 'reposo' | 'confirmando' | 'consultando'

type Fallo = Extract<ResultadoDelRefresco, { ok: false }>

const IR_A_INTEGRACIONES: AccionDelAviso = {
  tipo: 'ir',
  etiqueta: 'Ir a Integraciones',
  ruta: RUTA_DE_INTEGRACIONES,
}

// Lo que trajo la consulta: un éxito si escribió algo; si no trajo nada nuevo, un aviso con «Reintentar».
function avisarLoQueTrajo(
  resultado: Extract<ResultadoDelRefresco, { ok: true }>,
  reintentar: () => void,
) {
  const texto = resumenDeActualizarLosDatos(resultado.actualizados, resultado.conservados)
  if (resultado.actualizados > 0) {
    avisarExito(texto)
  } else {
    avisar(texto, { etiqueta: 'Reintentar', alHacer: reintentar })
  }
}

// El fallo con su salida: «Reintentar» si es del momento; si lo frena la clave o la cuota, «Ir a Integraciones» a quien puede configurarlas y a
// quién pedírselo al resto. El conflicto trae su «Recargar» (`avisarError`).
function avisarDelFallo(fallo: Fallo, puedeConfigurar: boolean, reintentar: () => void) {
  const error = fallo.error ?? { codigo: 'inesperado' as const, mensaje: fallo.mensaje }
  const deLaIntegracion = puedeConfigurar
    ? { acciones: [IR_A_INTEGRACIONES], pedido: null }
    : { acciones: [], pedido: PEDIDO_DE_LA_INTEGRACION }
  avisarError(error, {
    alReintentar: fallo.reintentable && !fallo.conflicto ? reintentar : undefined,
    acciones: fallo.revisarIntegracion ? deLaIntegracion : undefined,
  })
}

// La versión que dejó una consulta y sobre cuál se veía entonces.
type Escrita = { sobre: string; nueva: string }

// «Actualizar datos del vehículo» como ícono (docs/GLOSARIO.md): pide el toque, consulta con la misma action que «Refrescar la subasta» y dice cómo
// terminó con un aviso. Toda consulta que escribe (también la que no trajo nada nuevo: la base mueve la versión y la última actualización) y todo
// conflicto avisan `alTerminar` para que quien lo monta vuelva a leer. Hasta que llega lo releído, la próxima consulta (el ícono o el «Reintentar» de
// un aviso) espera la versión que dejó la anterior, no la que todavía se ve.
export function useActualizarDatosDelVehiculo(datos: EntradaDelRefresco, alTerminar: () => void) {
  const [fase, setFase] = useState<FaseDelIcono>('reposo')
  const { consultar } = useRefrescoDeSubasta(datos)
  const enCurso = useRef(false)
  const escrita = useRef<Escrita | null>(null)
  const vigente = useRef(datos.actualizadoEn)
  useEffect(() => {
    vigente.current = datos.actualizadoEn
  })

  function versionEsperada(): string {
    const ultima = escrita.current
    return ultima !== null && ultima.sobre === vigente.current ? ultima.nueva : vigente.current
  }

  async function consultarAhora(): Promise<void> {
    if (enCurso.current) {
      return
    }
    enCurso.current = true
    setFase('consultando')
    let resultado: ResultadoDelRefresco | null
    try {
      resultado = await consultar(versionEsperada())
    } finally {
      enCurso.current = false
      setFase('reposo')
    }
    if (resultado === null) {
      return
    }
    const reintentar = () => void consultarAhora()
    if (resultado.ok) {
      escrita.current = { sobre: vigente.current, nueva: resultado.actualizadoEn }
      avisarLoQueTrajo(resultado, reintentar)
    } else {
      avisarDelFallo(resultado, datos.puedeConfigurar, reintentar)
    }
    if (resultado.ok || resultado.conflicto) {
      alTerminar()
    }
  }

  return {
    fase,
    pedir: () => {
      if (!enCurso.current) setFase('confirmando')
    },
    cancelar: () => {
      if (!enCurso.current) setFase('reposo')
    },
    consultar: consultarAhora,
  }
}
