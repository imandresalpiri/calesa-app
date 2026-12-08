'use client'

import { useState } from 'react'
import type { ContenidoDeLaCelda } from '../../../../../entities/cuadricula-de-la-tarjeta'
import { primerDato } from '../../../../../entities/plantilla/edicion/condiciones'
import type { ContextoDePlantilla } from '../../../../../entities/plantilla/validar-plantilla'
import { ArmadorDeCondicionesDiferido, ListaDeRespaldoDiferida } from './diferidos'
import { ElegirDato } from './elegir-dato'
import { OpcionesDeCualDato, type CualDato } from './opciones-de-cual-dato'

type Props = {
  contenido: ContenidoDeLaCelda | null
  clave: string
  contexto: ContextoDePlantilla
  nombrados: ReadonlySet<string>
  alCambiar: (contenido: ContenidoDeLaCelda, clave?: string) => void
}

const cualDe = (c: ContenidoDeLaCelda | null): CualDato =>
  c?.tipo === 'respaldo' || c?.tipo === 'condiciones' ? c.tipo : 'uno'

// «Dato»: «Cuál dato» (Uno | El primero con valor | Según condiciones) y lo suyo. Pasar a la lista o a las condiciones arma desde el dato de la celda y no la cambia
// hasta completarlas; volver a «Uno» deja su primer dato.
export function CampoDelDato({ contenido, clave, contexto, nombrados, alCambiar }: Props) {
  const deLaCelda = cualDe(contenido)
  const [cual, setCual] = useState<CualDato>(deLaCelda)
  const [previo, setPrevio] = useState(deLaCelda)
  if (deLaCelda !== previo) {
    setPrevio(deLaCelda)
    setCual(deLaCelda)
  }
  return (
    <div className="grid min-w-0 gap-2">
      <OpcionesDeCualDato
        valor={cual}
        alElegir={(c) => {
          setCual(c)
          const primero = primerDato(contenido)
          if (c === 'uno' && deLaCelda !== 'uno' && primero !== null) alCambiar(primero)
        }}
      />
      {cual === 'uno' ? (
        <ElegirDato
          actual={contenido?.tipo === 'dato' ? contenido : null}
          contexto={contexto}
          nombrados={nombrados}
          alElegir={alCambiar}
        />
      ) : null}
      {cual === 'respaldo' ? (
        <ListaDeRespaldoDiferida
          contenido={contenido}
          contexto={contexto}
          nombrados={nombrados}
          alCambiar={alCambiar}
        />
      ) : null}
      {cual === 'condiciones' ? (
        <ArmadorDeCondicionesDiferido
          contenido={contenido}
          clave={clave}
          contexto={contexto}
          nombrados={nombrados}
          alCambiar={alCambiar}
        />
      ) : null}
    </div>
  )
}
