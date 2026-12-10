'use client'

import type { ReactNode } from 'react'
import type {
  CambioQueRestaura,
  EfectosDeRestaurar,
  ValorEscrito,
} from '../../../entities/restaurar-revision'
import { ValorDeNodo } from '../../hoja/components/valor-de-nodo'

// Sin nada escrito, una celda pisada vuelve a la fórmula y un campo queda vacío.
function Lado({ cambio, valor }: { cambio: CambioQueRestaura; valor: ValorEscrito }) {
  if (typeof valor === 'boolean') {
    return valor ? 'Sí' : 'No'
  }
  if (valor === null) {
    return cambio.parte === 'overrides' ? 'automático' : 'sin valor'
  }
  return <ValorDeNodo valor={valor} formato={cambio.formato} decimales={cambio.decimales} />
}

function Renglon({ etiqueta, de, a }: { etiqueta: string; de: ReactNode; a: ReactNode }) {
  return (
    <li className="[overflow-wrap:anywhere]">
      {etiqueta}: {de} → {a}
    </li>
  )
}

// Lo que no es de una celda: la variante, el modo y el título, cada uno de un texto a otro (o a «—»).
function RenglonDeTexto({
  etiqueta,
  cambio,
}: {
  etiqueta: string
  cambio: { de: string | null; a: string | null } | null
}) {
  return cambio === null ? null : (
    <Renglon etiqueta={etiqueta} de={cambio.de ?? '—'} a={cambio.a ?? '—'} />
  )
}

function Renglones({ efectos }: { efectos: EfectosDeRestaurar }) {
  const { cambios, variante, titulo, modo, verTotalBs, notas } = efectos
  return (
    <>
      <RenglonDeTexto etiqueta={variante?.etiqueta ?? ''} cambio={variante} />
      {cambios.map((cambio) => (
        <Renglon
          key={`${cambio.parte}:${cambio.nodo}`}
          etiqueta={cambio.etiqueta}
          de={<Lado cambio={cambio} valor={cambio.de} />}
          a={<Lado cambio={cambio} valor={cambio.a} />}
        />
      ))}
      <RenglonDeTexto etiqueta="Modo de tipo de cambio" cambio={modo} />
      {verTotalBs === null ? null : (
        <li>«Ver total Bs»: {verTotalBs ? 'se enciende' : 'se apaga'}</li>
      )}
      <RenglonDeTexto etiqueta="Título" cambio={titulo} />
      {notas ? <li>Las notas vuelven a las de entonces</li> : null}
    </>
  )
}

// Lo que restaurar cambiaría, como «antes → después»: sólo lo que quien mira edita (lo recorta la base).
export function LoQueCambia({ efectos }: { efectos: EfectosDeRestaurar }) {
  return (
    <div className="grid min-w-0 gap-2 text-(length:--text-sm)">
      <p className="font-medium">Lo que cambia</p>
      <ul className="grid min-w-0 gap-1">
        <Renglones efectos={efectos} />
      </ul>
      <p className="text-(--color-ink-soft)">El total se vuelve a calcular.</p>
      {efectos.parcial ? (
        <p className="text-(--color-ink-soft)">
          Algo que no puedes editar era distinto: eso se queda como está.
        </p>
      ) : null}
    </div>
  )
}
