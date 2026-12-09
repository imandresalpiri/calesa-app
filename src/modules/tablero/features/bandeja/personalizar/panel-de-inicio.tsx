'use client'

import { Button } from '@/shared/ui/button'
import { Modal } from '@/shared/ui/modal'
import {
  disposicionDeInicio,
  preferenciaDeInicio,
  type PreferenciaDeInicio,
} from '../../../entities/disposicion-de-inicio'
import { FalloAlGuardar } from './fallo-al-guardar'
import { ListaDeBloques } from './lista-de-bloques'
import type { BloqueOfrecido } from './tipos'
import { useGuardarInicio } from './use-guardar-inicio'

type Props = {
  abierto: boolean
  alCerrar: () => void
  focoAlCerrar: () => HTMLElement | boolean
  // Lo que la persona puede ver, en el orden del catálogo.
  bloques: readonly BloqueOfrecido[]
  // Lo elegido que se está viendo (guardado o por guardar).
  preferencia: PreferenciaDeInicio
  alElegir: (preferencia: PreferenciaDeInicio) => void
}

// Qué bloques de Inicio se ven, en qué orden y de qué ancho. Guarda al cambiar (no hay «Guardar»). Queda montado al cerrarse: lo que no se
// pudo guardar se sigue diciendo junto a «Personalizar».
export function PanelDeInicio({
  abierto,
  alCerrar,
  focoAlCerrar,
  bloques,
  preferencia,
  alElegir,
}: Props) {
  const { guardar, fallo, aviso } = useGuardarInicio(alElegir)
  const filas = disposicionDeInicio(bloques, preferencia)
  const titulos = new Map(bloques.map((bloque) => [bloque.clave, bloque.titulo]))

  const reintentar = () => {
    guardar(preferencia)
  }

  return (
    <>
      {fallo && !abierto ? <FalloAlGuardar motivo={fallo} alReintentar={reintentar} /> : null}
      <Modal
        abierto={abierto}
        alCerrar={alCerrar}
        titulo="Personalizar Inicio"
        descripcion="Elige qué bloques ves, en qué orden y de qué ancho. Se guarda al cambiar."
        ancho="amplio"
        focoAlCerrar={focoAlCerrar}
        pie={
          <>
            {fallo ? <FalloAlGuardar motivo={fallo} alReintentar={reintentar} /> : null}
            <Button
              variant="ghost"
              disabled={preferencia === null}
              title={preferencia === null ? 'Ya ves Inicio como viene de fábrica.' : undefined}
              onClick={() => {
                guardar(null)
              }}
            >
              Restablecer
            </Button>
          </>
        }
      >
        <ListaDeBloques
          filas={filas}
          tituloDe={(clave) => titulos.get(clave) ?? clave}
          alElegir={(nuevas, dicho) => {
            guardar(preferenciaDeInicio(nuevas, preferencia), dicho)
          }}
        />
        <p className="sr-only" aria-live="polite">
          {aviso}
        </p>
      </Modal>
    </>
  )
}
