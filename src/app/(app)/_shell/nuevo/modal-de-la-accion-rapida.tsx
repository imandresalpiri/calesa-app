'use client'

import { useId } from 'react'
import { useAccionRapida } from '@/modules/equipo/shell.client'
import { accionRapidaEfectiva } from '@/shared/lib/claves-de-nuevo'
import { Button } from '@/shared/ui/button'
import { Modal } from '@/shared/ui/modal'
import { useEnLinea } from '@/shared/ui/use-en-linea'
import { CATALOGO_DE_NUEVO, type ClaveDeNuevo } from './catalogo'
import { ICONO_DE_NUEVO } from './iconos'

export type PropsDelModalDeLaAccionRapida = {
  abierto: boolean
  alCerrar: () => void
  // Lo que quien mira puede crear (`opcionesDeNuevo`), en el orden de «Nuevo».
  opciones: readonly ClaveDeNuevo[]
}

type PropsDeLaFila = {
  clave: ClaveDeNuevo
  grupo: string
  marcada: boolean
  // Por qué no se puede elegir (o `null`).
  motivo: string | null
  alElegir: () => void
}

function Fila({ clave, grupo, marcada, motivo, alElegir }: PropsDeLaFila) {
  const opcion = CATALOGO_DE_NUEVO[clave]
  const Icono = ICONO_DE_NUEVO[clave]
  return (
    <li>
      <label
        className={`flex min-h-11 w-full items-center gap-3 rounded-(--radius-md) border border-(--color-line) bg-(--color-surface) px-3 py-2 has-[:checked]:border-(--color-primario) has-[:checked]:bg-(--color-primario-soft) has-[:focus-visible]:shadow-(--shadow-focus) md:min-h-10 ${motivo === null ? 'cursor-pointer hover:bg-(--color-surface-2)' : 'opacity-60'}`}
      >
        <input
          type="radio"
          name={grupo}
          value={clave}
          checked={marcada}
          disabled={motivo !== null}
          onChange={alElegir}
          className="size-4 shrink-0 accent-(--color-primario)"
        />
        <Icono aria-hidden className="size-4 shrink-0 text-(--color-ink-soft)" />
        <span className="grid min-w-0">
          <span className="text-(length:--text-sm) font-medium text-(--color-ink)">
            {opcion.accionRapida}
          </span>
          <span className="text-(length:--text-xs) text-(--color-ink-soft)">
            {motivo ?? opcion.descripcion}
          </span>
        </span>
      </label>
    </li>
  )
}

// «Acción rápida» (`?panel=accion-rapida`, docs/GLOSARIO.md › «Acción rápida»): las opciones de «Nuevo» que quien mira puede, a elegir una (radio). Elegir la aplica
// al botón del menú al instante y la guarda (`useAccionRapida`); si no se pudo guardar, el modal queda abierto con lo elegido y avisa, y sin conexión se guarda al
// volver. Una guardada que ya no puede se muestra apagada con su motivo y el botón usa la primera que puede. El renglón de estado reserva su alto: nada salta.
export function ModalDeLaAccionRapida({
  abierto,
  alCerrar,
  opciones,
}: PropsDelModalDeLaAccionRapida) {
  const grupo = useId()
  const { guardada, elegir, sinGuardar } = useAccionRapida()
  const enLinea = useEnLinea()
  const efectiva = accionRapidaEfectiva(opciones, guardada)
  const perdida = guardada !== null && !opciones.includes(guardada) ? guardada : null
  const estado = !sinGuardar ? '' : enLinea ? 'Guardando…' : 'Sin conexión: se guardará al volver.'

  return (
    <Modal
      abierto={abierto}
      alCerrar={alCerrar}
      titulo="Acción rápida"
      descripcion="El botón de arriba del menú hace esto en un toque. Es solo tuyo y se guarda en tu cuenta."
      pie={<Button onClick={alCerrar}>Listo</Button>}
    >
      <fieldset className="grid gap-2">
        <legend className="sr-only">Qué hace el botón</legend>
        <ul className="grid gap-1">
          {opciones.map((clave) => (
            <Fila
              key={clave}
              clave={clave}
              grupo={grupo}
              marcada={clave === efectiva}
              motivo={null}
              alElegir={() => {
                elegir(clave)
              }}
            />
          ))}
          {perdida === null ? null : (
            <Fila
              clave={perdida}
              grupo={grupo}
              marcada={false}
              motivo="Con tu rol de ahora ya no puedes hacerla. Se usa la primera de la lista."
              alElegir={() => undefined}
            />
          )}
        </ul>
        <p role="status" className="min-h-5 text-(length:--text-sm) text-(--color-ink-faint)">
          {estado}
        </p>
      </fieldset>
    </Modal>
  )
}
