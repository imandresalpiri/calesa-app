'use client'

import { Modal } from '@/shared/ui/modal'
import { secundariosDelResumen, sumaDelResumen } from '../../../entities/binding'
import type { ConceptoDeLaSuma } from '../../../entities/binding-resumen'
import type { AyudaDelTotal, NodoDeTarjeta } from '../../../entities/hoja'
import type { RespuestaDeRecalculo } from '../../../entities/recalculo'
import { ValorDeNodo } from './valor-de-nodo'

// Una lista de la ayuda: cada concepto con su valor (el dinero por `<Monto>`: en el Modo Live, sin moneda) o «—» si todavía no lo tiene.
function Conceptos({ titulo, conceptos }: { titulo: string; conceptos: ConceptoDeLaSuma[] }) {
  return (
    <div className="grid gap-1">
      <h3 className="font-semibold">{titulo}</h3>
      <ul aria-label={titulo} className="grid gap-1">
        {conceptos.map((c) => (
          <li key={c.nodo} className="flex flex-wrap items-baseline justify-between gap-x-4">
            <span className="[overflow-wrap:anywhere] text-(--color-ink-soft)">{c.etiqueta}</span>
            <ValorDeNodo valor={c.valor} formato={c.formato} decimales={c.decimales} />
          </li>
        ))}
      </ul>
    </div>
  )
}

// «El total» (glosario: «Ayuda del total»): el texto de la fórmula y, si la tarjeta tiene nodos aparte, qué suma y qué va aparte, con lo que la hoja calcula ahora.
export function ModalDeAyudaDelTotal({
  abierto,
  alCerrar,
  ayuda,
  aparte,
  respuesta,
}: {
  abierto: boolean
  alCerrar: () => void
  ayuda: AyudaDelTotal
  aparte: readonly NodoDeTarjeta[]
  respuesta: RespuestaDeRecalculo | null
}) {
  const suma = sumaDelResumen(ayuda.suma ?? [], respuesta)
  const vaAparte = secundariosDelResumen(aparte, respuesta)
  return (
    <Modal abierto={abierto} alCerrar={alCerrar} titulo="El total">
      <div className="grid gap-4 text-(length:--text-sm)">
        <p className="[overflow-wrap:anywhere] whitespace-pre-line">{ayuda.texto}</p>
        {suma.length > 0 ? <Conceptos titulo="Qué suma" conceptos={suma} /> : null}
        {ayuda.parcial ? (
          <p className="text-(--color-ink-soft)">
            El total suma además conceptos que no se detallan aquí.
          </p>
        ) : null}
        {vaAparte.length > 0 ? <Conceptos titulo="Va aparte" conceptos={vaAparte} /> : null}
      </div>
    </Modal>
  )
}
