'use client'

import { Button } from '@/shared/ui/button'
import { Aviso } from '@/shared/ui/aviso'
import { TOPE_DE_TARJETAS } from '../../../entities/acomodo-del-alta'
import { HASTA_20_TARJETAS } from '../../../entities/edicion-del-acomodo'
import type { EditorDelAcomodo } from '../hooks/use-editor-del-acomodo'
import { GUARDANDO } from '../hooks/use-guardar-acomodo'
import type { RestablecerElAcomodo } from '../hooks/use-restablecer-el-acomodo'
import type { VistaDelAcomodo } from '../hooks/use-vista-del-acomodo'
import { SelectorDeLaVista } from './selector-de-la-vista'

export const ILEGIBLE = 'El acomodo guardado no se puede leer: el alta usa el de fábrica.'

type Props = {
  editor: EditorDelAcomodo
  restablecer: RestablecerElAcomodo
  vista: VistaDelAcomodo
  alElegirLaVista: (vista: VistaDelAcomodo) => void
}

const BOTON = 'min-h-11 md:min-h-9'

// La barra del editor, sobre el lienzo: «Vista», «Agregar tarjeta» (apagado con «Hasta 20 tarjetas.»), «Restablecer» (apagado si ya es el de fábrica)
// y «Guardar» con su línea de estado. Parte en líneas con el texto al 200 % (`flex-wrap`). Si lo guardado no se puede leer, un aviso arriba lo dice y
// ofrece «Restablecer el acomodo» (guardar otro también lo arregla).
export function BarraDelAcomodo({ editor, restablecer, vista, alElegirLaVista }: Props) {
  const { guardado } = editor
  const lleno = editor.trabajo.tarjetas.length >= TOPE_DE_TARJETAS
  return (
    <div className="grid min-w-0 gap-2" data-barra-del-acomodo="">
      {guardado.estado === 'ilegible' ? (
        <Aviso tono="aviso">
          <div className="grid gap-2">
            <p>{ILEGIBLE}</p>
            <div>
              <Button
                type="button"
                variant="outline"
                className={BOTON}
                disabled={editor.ocupado}
                aria-haspopup="dialog"
                onClick={restablecer.abrir}
              >
                Restablecer el acomodo
              </Button>
            </div>
          </div>
        </Aviso>
      ) : null}
      <div
        role="toolbar"
        aria-label="Barra del acomodo"
        className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2"
      >
        <SelectorDeLaVista vista={vista} alElegir={alElegirLaVista} />
        <Button
          type="button"
          variant="outline"
          className={BOTON}
          disabled={lleno || editor.ocupado}
          aria-describedby={lleno ? 'acomodo-lleno' : undefined}
          onClick={editor.agregar}
        >
          Agregar tarjeta
        </Button>
        {lleno ? (
          <p id="acomodo-lleno" className="text-(length:--text-sm) text-(--color-ink-soft)">
            {HASTA_20_TARJETAS}
          </p>
        ) : null}
        <Button
          type="button"
          variant="outline"
          className={BOTON}
          disabled={restablecer.motivo !== null || editor.ocupado}
          aria-describedby={restablecer.motivo === null ? undefined : 'acomodo-de-fabrica'}
          aria-haspopup="dialog"
          onClick={restablecer.abrir}
          data-restablecer-acomodo=""
        >
          Restablecer
        </Button>
        {restablecer.motivo === null ? null : (
          <p id="acomodo-de-fabrica" className="text-(length:--text-sm) text-(--color-ink-soft)">
            {restablecer.motivo}
          </p>
        )}
        <div className="flex min-w-0 items-center gap-2 md:ml-auto">
          <p role="status" className="min-w-0 text-(length:--text-sm) text-(--color-ink-soft)">
            {guardado.linea}
          </p>
          <Button
            type="button"
            className={BOTON}
            disabled={!guardado.hayCambios || guardado.enCurso}
            onClick={() => void guardado.guardar()}
          >
            {guardado.enCurso ? GUARDANDO : 'Guardar'}
          </Button>
        </div>
      </div>
    </div>
  )
}
