'use client'

import { useId } from 'react'
import { Button } from './button'
import { useSalidaDelDrawer, type SalidaPendiente } from './cambios-del-panel'
import { ConfirmarDescarte } from './confirmar-descarte'

export type { SalidaPendiente }

type Props = {
  // El `id` del <form> que envía el botón «Guardar».
  idFormulario: string
  // Un alta ofrece «Guardar y cargar otro».
  esAlta?: boolean
  enCurso: boolean
  alCancelar: () => void
  alGuardarYSeguir?: () => void
  // Un panel de una sola acción la nombra («Cambiar teléfono»). Con `sinPuedeEnviar` el botón no
  // envía (hay algo que corregir antes), sin esconderlo.
  etiquetaDeGuardar?: string
  etiquetaEnCurso?: string
  sinPuedeEnviar?: boolean
  // Por qué no se puede enviar todavía: apaga el botón y se lee junto a él. Con la propiedad puesta (también en nulo), su línea queda reservada.
  motivo?: string | null
  // Con algo escrito, la acción de un aviso que sale de la pantalla pregunta acá. Sin esto lo toma el `<Drawer>` que lo contiene.
  salida?: SalidaPendiente
}

// La línea del motivo: reservada desde que el pie lo usa, para que no cambie de alto cuando se destraba.
function Motivo({ id, texto }: { id: string; texto: string | null | undefined }) {
  if (texto === undefined) return null
  return (
    <p
      id={id}
      aria-live="polite"
      className="min-h-5 w-full text-right text-(length:--text-sm) text-(--color-ink-soft)"
    >
      {texto}
    </p>
  )
}

// Los botones de un panel de edición, siempre a la vista al pie aunque el formulario sea largo. El
// panel desplaza su contenido con un relleno de 1rem y «pegajoso» se mide contra el borde de
// adentro: `-bottom-4` lo lleva hasta el borde de verdad, para que no se vea contenido por debajo.
export function PieDelPanel({
  idFormulario,
  esAlta = false,
  enCurso,
  alCancelar,
  alGuardarYSeguir,
  etiquetaDeGuardar = 'Guardar',
  etiquetaEnCurso = 'Guardando…',
  sinPuedeEnviar = false,
  motivo,
  salida: salidaPropia,
}: Props) {
  const idDelMotivo = useId()
  const delDrawer = useSalidaDelDrawer()
  const salida = salidaPropia ?? delDrawer
  return (
    <div
      data-pie-de-panel=""
      className="sticky -bottom-4 -mx-4 -mb-4 flex flex-wrap justify-end gap-2 border-t border-(--color-line) bg-(--color-surface) p-4"
    >
      {salida?.confirmando ? (
        <ConfirmarDescarte alSeguir={salida.seguir} alDescartar={salida.descartar} />
      ) : (
        <>
          <Motivo id={idDelMotivo} texto={motivo} />
          <Button variant="ghost" onClick={alCancelar} disabled={enCurso}>
            Cancelar
          </Button>
          {esAlta && alGuardarYSeguir ? (
            <Button variant="outline" onClick={alGuardarYSeguir} disabled={enCurso}>
              Guardar y cargar otro
            </Button>
          ) : null}
          <Button
            type="submit"
            form={idFormulario}
            disabled={[enCurso, sinPuedeEnviar, !!motivo].includes(true)}
            aria-describedby={motivo ? idDelMotivo : undefined}
          >
            {enCurso ? etiquetaEnCurso : etiquetaDeGuardar}
          </Button>
        </>
      )}
    </div>
  )
}
