'use client'

import { Button } from '@/shared/ui/button'
import { Campo } from '@/shared/ui/campo'
import {
  TOPE_DE_LA_NOTA_DE_TARJETA,
  TOPE_DEL_TITULO_DE_TARJETA,
  type TarjetaDelAcomodo,
} from '../../../entities/acomodo-del-alta'
import type { EditorDelAcomodo } from '../hooks/use-editor-del-acomodo'

type Props = {
  tarjeta: TarjetaDelAcomodo
  // Lo que se usa sin uno escrito: el título del grupo o el de fábrica, y la descripción por lo que lleva («Opcionales.»; nula: ninguna).
  tituloAutomatico: string
  notaAutomatica: string | null
  editor: EditorDelAcomodo
}

const ayudaDelTitulo = (t: TarjetaDelAcomodo, automatico: string) =>
  t.titulo === null ? `Usa el automático: «${automatico}».` : `El automático es «${automatico}».`

function ayudaDeLaNota(t: TarjetaDelAcomodo, automatica: string | null) {
  if (t.nota === '') return 'Sin descripción.'
  if (t.nota !== null)
    return automatica === null ? 'La automática es ninguna.' : `La automática es «${automatica}».`
  return automatica === null ? 'Usa la automática: ninguna.' : `Usa la automática: «${automatica}».`
}

// «Título» y «Descripción corta» de la tarjeta, aplicados al tipear. Vacío, el título es el automático; la descripción vacía es «sin descripción» y
// «Usar la automática» vuelve a la que sale de lo que lleva.
export function TextosDeLaTarjeta({ tarjeta, tituloAutomatico, notaAutomatica, editor }: Props) {
  const { ocupado } = editor
  return (
    <div className="grid min-w-0 gap-3">
      <Campo
        nombre="acomodo-titulo"
        etiqueta="Título"
        value={tarjeta.titulo ?? ''}
        placeholder={tituloAutomatico}
        maxLength={TOPE_DEL_TITULO_DE_TARJETA}
        autoComplete="off"
        disabled={ocupado}
        ayuda={ayudaDelTitulo(tarjeta, tituloAutomatico)}
        onChange={(evento) => {
          editor.cambiarTexto(tarjeta.id, { titulo: evento.target.value })
        }}
      />
      <Campo
        nombre="acomodo-nota"
        etiqueta="Descripción corta"
        value={tarjeta.nota ?? ''}
        placeholder={tarjeta.nota === null ? (notaAutomatica ?? '') : ''}
        maxLength={TOPE_DE_LA_NOTA_DE_TARJETA}
        autoComplete="off"
        disabled={ocupado}
        ayuda={ayudaDeLaNota(tarjeta, notaAutomatica)}
        onChange={(evento) => {
          editor.cambiarTexto(tarjeta.id, { nota: evento.target.value })
        }}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-[44px] md:min-h-8"
          disabled={ocupado || tarjeta.titulo === null}
          onClick={() => {
            editor.cambiarTexto(tarjeta.id, { titulo: null })
          }}
        >
          Usar el título automático
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-[44px] md:min-h-8"
          disabled={ocupado || tarjeta.nota === null}
          onClick={() => {
            editor.cambiarTexto(tarjeta.id, { nota: null })
          }}
        >
          Usar la descripción automática
        </Button>
      </div>
    </div>
  )
}
