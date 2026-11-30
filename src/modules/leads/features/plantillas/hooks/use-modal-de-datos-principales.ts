'use client'

import { useState } from 'react'
import { enviarAccion } from '@/shared/lib/enviar-accion'
import type { Movimiento } from '@/shared/ui/lista-de-catalogo/use-foco-tras-mover'
import type { Direccion } from '@/shared/ui/lista-de-catalogo/tipos'
import { avisarExito } from '@/shared/ui/toasts'
import { useEnvioConVersion } from '@/shared/ui/use-envio-con-version'
import type { AjustesDeLeads } from '../../../entities/ajustes-de-leads'
import {
  mismosPrincipales,
  moverPrincipal,
  principalesVigentes,
  quitarPrincipal,
  sumarPrincipal,
  type OpcionDePrincipal,
} from '../../../entities/datos-principales'
import { MENSAJE_DE_VALIDACION } from '../../ficha/resultado'
import { guardarDatosPrincipales } from '../actions/guardar-datos-principales'

type Opciones = {
  datosPrincipales: AjustesDeLeads['datosPrincipales']
  opciones: readonly OpcionDePrincipal[]
  abierto: boolean
  alCerrar: () => void
}

// Los datos principales en su modal: lo elegido (hasta 4, en orden) parte de lo guardado que sigue vigente; sumar va al final, quitar saca
// uno y Subir/Bajar lo cambia de lugar. Guardar manda la lista entera con la versión; un conflicto ofrece «Recargar» y lo elegido queda.
// Sin cambios, guardar cierra.
export function useModalDeDatosPrincipales({
  datosPrincipales,
  opciones,
  abierto,
  alCerrar,
}: Opciones) {
  const [guardados] = useState(() => principalesVigentes(datosPrincipales.claves, opciones))
  const [elegidos, setElegidos] = useState<readonly string[]>(guardados)
  const [movimiento, setMovimiento] = useState<Movimiento | null>(null)
  // Contra lo guardado que sigue vigente: una clave que ya no está (un campo borrado o apagado) no cuenta como cambio al abrir; se limpia
  // cuando se guarda otra cosa.
  const hayCambios = !mismosPrincipales(elegidos, guardados)
  const formulario = useEnvioConVersion({
    abierto,
    hayCambios,
    version: datosPrincipales.actualizadoEn,
    validar: () => null,
    pedir: async () => {
      if (!hayCambios) {
        return { ok: true, data: { actualizadoEn: datosPrincipales.actualizadoEn } }
      }
      return enviarAccion(
        guardarDatosPrincipales({
          actualizadoEnEsperado: datosPrincipales.actualizadoEn,
          claves: [...elegidos],
        }),
        MENSAJE_DE_VALIDACION,
      )
    },
    alGuardar: () => {
      avisarExito('Datos principales guardados.')
      alCerrar()
    },
    campoDelRechazo: (error) =>
      error.codigo === 'regla' || error.codigo === 'validacion' ? 'claves' : null,
  })
  const cambiar = (siguiente: readonly string[]) => {
    setElegidos(siguiente)
    formulario.quitarMotivo('claves')
  }
  const etiquetas = new Map(opciones.map((opcion) => [opcion.clave, opcion.etiqueta]))
  return {
    elegidos: elegidos.map((clave) => ({ clave, etiqueta: etiquetas.get(clave) ?? clave })),
    paraElegir: opciones.filter((opcion) => !elegidos.includes(opcion.clave)),
    movimiento,
    sumar: (clave: string) => {
      cambiar(sumarPrincipal(elegidos, clave))
    },
    quitar: (clave: string) => {
      cambiar(quitarPrincipal(elegidos, clave))
    },
    mover: (clave: string, direccion: Direccion) => {
      cambiar(moverPrincipal(elegidos, clave, direccion === 'subir' ? -1 : 1))
      setMovimiento((anterior) => ({ id: clave, direccion, veces: (anterior?.veces ?? 0) + 1 }))
    },
    motivo: formulario.errores['claves'] ?? null,
    formulario,
  }
}
