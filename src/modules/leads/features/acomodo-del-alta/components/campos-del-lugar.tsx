'use client'

import { opcionesDelLugar, type OpcionDelLugar } from '@/shared/lib/rejilla/lugar'
import { CampoSeleccion } from '@/shared/ui/campo-seleccion'
import { ALTO_MAXIMO_DEL_ACOMODO, type TarjetaDelAcomodo } from '../../../entities/acomodo-del-alta'
import { ocupantesDelAcomodo } from '../../../entities/edicion-del-acomodo'
import type { EditorDelAcomodo } from '../hooks/use-editor-del-acomodo'

const CAMPOS = { columna: 'Columna', fila: 'Fila', ancho: 'Ancho', alto: 'Alto' } as const
type Clave = keyof typeof CAMPOS

// «7» o «7 — se pisa con «Datos personales»».
const opcionDe = (o: OpcionDelLugar) => ({
  valor: String(o.valor),
  etiqueta: o.motivo === null ? String(o.valor) : `${String(o.valor)} — ${o.motivo}`,
  deshabilitada: o.motivo !== null,
})

// El lugar de la tarjeta en la rejilla: «Columna», «Fila», «Ancho» y «Alto» (hasta 6 filas). Cada opción que no entra va apagada con su motivo:
// cambiar uno nunca mueve ni achica a otra tarjeta (`opcionesDelLugar()`).
export function CamposDelLugar({
  tarjeta,
  editor,
}: {
  tarjeta: TarjetaDelAcomodo
  editor: EditorDelAcomodo
}) {
  const opciones = opcionesDelLugar(
    ocupantesDelAcomodo(editor.trabajo),
    tarjeta.id,
    editor.nombres.tarjeta,
    ALTO_MAXIMO_DEL_ACOMODO,
  )
  if (opciones === null) return null
  const elegir = (clave: Clave, valor: number) => {
    if (clave === 'columna' || clave === 'fila') {
      editor.moverTarjetaA(tarjeta.id, {
        columna: tarjeta.columna,
        fila: tarjeta.fila,
        [clave]: valor,
      })
    } else {
      editor.cambiarTamano(tarjeta.id, { [clave]: valor })
    }
  }
  return (
    <div data-lugar-de-la-pieza="" className="grid min-w-0 grid-cols-2 gap-2 @sm:grid-cols-4">
      {(Object.keys(CAMPOS) as Clave[]).map((clave) => (
        <CampoSeleccion
          key={clave}
          nombre={`acomodo-lugar-${clave}`}
          etiqueta={CAMPOS[clave]}
          opciones={opciones[clave].map(opcionDe)}
          value={String(tarjeta[clave])}
          disabled={editor.ocupado}
          onChange={(evento) => {
            elegir(clave, Number(evento.target.value))
          }}
        />
      ))}
    </div>
  )
}
