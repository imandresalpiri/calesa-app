'use client'

import { useState } from 'react'
import { enviarAccion } from '@/shared/lib/enviar-accion'
import type { MostrarEnElMenu } from '@/shared/lib/marca-del-menu'
import { avisarExito } from '@/shared/ui/toasts'
import { useEnvioConVersion } from '@/shared/ui/use-envio-con-version'
import { ID_DE_LA_PRINCIPAL, type ListaDeLogos } from '../../../entities/logos'
import { logoElegidoDeLaLista, menuLogoDeLaVariante } from '../../../entities/menu-lateral'
import { guardarMenuLateral } from '../actions/guardar-menu-lateral'

const MENSAJE_DE_VALIDACION = 'Elige un logo y qué se ve en el menú lateral.'

type Opciones = {
  // Lo guardado: `menu_logo` (nulo = el Principal) y `menu_mostrar`.
  logo: string | null
  mostrar: MostrarEnElMenu
  logos: ListaDeLogos
  // La versión de la fila de ajustes (la comparten todas las tarjetas de Empresa): entra por props al abrir.
  actualizadoEn: string
  abierto: boolean
  alCerrar: () => void
}

type Campo = 'logo' | 'mostrar'

// El logo del menú lateral y lo que muestra, en su modal: se guardan juntos con la versión de la fila. Parte de lo que el menú dibuja hoy (la elegida con
// archivo o, si no, el Principal). Lo que la base rechaza vuelve junto a su campo (`hint`); un conflicto (`PT409`, con quién y cuándo) ofrece «Recargar» y
// lo elegido queda. Sin cambios, guardar cierra.
export function useModalDelMenuLateral({
  logo,
  mostrar,
  logos,
  actualizadoEn,
  abierto,
  alCerrar,
}: Opciones) {
  const [elegido, setElegido] = useState<string>(
    () => logoElegidoDeLaLista(logos, logo)?.id ?? ID_DE_LA_PRINCIPAL,
  )
  const [mostrarElegido, setMostrar] = useState<MostrarEnElMenu>(mostrar)
  const logoAGuardar = menuLogoDeLaVariante(elegido)
  const hayCambios = logoAGuardar !== logo || mostrarElegido !== mostrar
  const formulario = useEnvioConVersion({
    abierto,
    hayCambios,
    version: actualizadoEn,
    // Los logos y las tres opciones son los únicos que se pueden elegir: no hay nada que revisar antes de enviar.
    validar: () => null,
    pedir: async () => {
      if (!hayCambios) {
        return { ok: true, data: { actualizadoEn } }
      }
      return enviarAccion(
        guardarMenuLateral({
          logo: logoAGuardar,
          mostrar: mostrarElegido,
          actualizadoEnEsperado: actualizadoEn,
        }),
        MENSAJE_DE_VALIDACION,
      )
    },
    alGuardar: () => {
      if (hayCambios) avisarExito('Menú lateral guardado.')
      alCerrar()
    },
    campoDelRechazo: (error): Campo | null => {
      if (error.codigo !== 'regla' && error.codigo !== 'validacion') return null
      return error.causa === 'mostrar' ? 'mostrar' : 'logo'
    },
  })
  return {
    elegido,
    elegir: (id: string) => {
      setElegido(id)
      formulario.quitarMotivo('logo')
    },
    mostrar: mostrarElegido,
    elegirMostrar: (valor: MostrarEnElMenu) => {
      setMostrar(valor)
      formulario.quitarMotivo('mostrar')
    },
    motivos: {
      logo: formulario.errores['logo'] ?? null,
      mostrar: formulario.errores['mostrar'] ?? null,
    },
    formulario,
  }
}
