'use client'

import { SearchIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useAtajo } from '@/shared/ui/atajos'
import { Button } from '@/shared/ui/button'
import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import type { AccionDeLaPaleta } from '../../../entities/acciones-de-la-paleta'
import { TIPOS_DEL_BUSCADOR, type TipoDelBuscador } from '../../../entities/ranking'
import { PaletaDiferida, adelantarLaPaleta } from './diferidos'

type Props = {
  acciones: readonly AccionDeLaPaleta[]
  // Lo que la paleta busca y muestra en «Últimos abiertos»; por defecto, todo (con el Modo Live, el layout manda sólo lo que muestra).
  tipos?: readonly TipoDelBuscador[]
  alAbrirNuevoLead: () => void
  alVerAtajos: () => void
}

// Los tipos llegan del servidor en cada dibujo como un arreglo nuevo: se fijan por su contenido, para que la paleta abierta no vuelva a pedir al refrescar.
function useTiposEstables(tipos: readonly TipoDelBuscador[]): readonly TipoDelBuscador[] {
  const clave = tipos.join(' ')
  return useMemo(
    () => TIPOS_DEL_BUSCADOR.filter((tipo) => clave.split(' ').includes(tipo)),
    [clave],
  )
}

// El botón del buscador global de la barra y la paleta que abre (`Ctrl/Cmd+K`). Es sólo el ícono, a la derecha de la barra, en un blanco de 44 px en el celular y de 36 en
// escritorio (en px, no en rem: en rem se duplicaba con el texto); el atajo va en su `title`. La paleta va diferida: no viaja hasta que alguien pulsa el botón o lo toca con el puntero.
export function Buscador({
  acciones,
  tipos = TIPOS_DEL_BUSCADOR,
  alAbrirNuevoLead,
  alVerAtajos,
}: Props) {
  const [abierta, setAbierta] = useState(false)
  const estables = useTiposEstables(tipos)
  // Con la paleta abierta, otro `Ctrl+K` no la cierra (se cierra con Esc, que atiende Base UI).
  useAtajo('buscar', () => {
    setAbierta(true)
  })
  const montada = useAbiertoAlgunaVez(abierta)
  return (
    <>
      <Button
        variant="ghost"
        size="icon-lg"
        className="size-[44px] md:size-9"
        aria-label="Buscar"
        title="Buscar (Ctrl/Cmd+K)"
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+K Meta+K"
        onPointerEnter={adelantarLaPaleta}
        onFocus={adelantarLaPaleta}
        onClick={() => {
          setAbierta(true)
        }}
      >
        <SearchIcon aria-hidden />
      </Button>
      {montada && (
        <PaletaDiferida
          abierta={abierta}
          alCambiar={setAbierta}
          acciones={acciones}
          tipos={estables}
          alAbrirNuevoLead={alAbrirNuevoLead}
          alVerAtajos={alVerAtajos}
        />
      )}
    </>
  )
}
