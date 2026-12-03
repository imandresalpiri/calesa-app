'use client'

import { useState, type ReactNode } from 'react'
import { copiarTexto } from '@/shared/lib/compartir'
import { diferido } from './diferido'
import { avisarExito } from './toasts'
import { useAbiertoAlgunaVez } from './use-abierto-alguna-vez'

// El modal de respaldo se pide sólo si el portapapeles falla.
const ModalDelEnlaceDiferido = diferido(
  () => import('./modal-del-enlace').then((modulo) => modulo.ModalDelEnlace),
  { aviso: 'pantalla' },
)

// «Copiar el enlace de esta página» (un acceso del menú del perfil): `copiar()` copia la URL de ahora (con su consulta) y avisa «Enlace copiado.»; si el navegador no
// deja (portapapeles bloqueado o sin él), `modal` es el diálogo con el enlace seleccionado. Quien lo usa dibuja `modal` fuera del menú, que se desmonta al cerrarse.
export function useCopiarElEnlaceDeLaPagina(): { copiar: () => void; modal: ReactNode } {
  const [enlace, setEnlace] = useState<string | null>(null)
  const [abierto, setAbierto] = useState(false)
  const montado = useAbiertoAlgunaVez(abierto)

  const copiar = () => {
    const url = window.location.href
    void copiarTexto(url).then(
      () => {
        avisarExito('Enlace copiado.')
      },
      () => {
        setEnlace(url)
        setAbierto(true)
      },
    )
  }

  const modal =
    montado && enlace !== null ? (
      <ModalDelEnlaceDiferido
        abierto={abierto}
        alCerrar={() => {
          setAbierto(false)
        }}
        enlace={enlace}
      />
    ) : null

  return { copiar, modal }
}
