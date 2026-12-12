'use client'

import { CifraQueLlena } from '@/shared/ui/cifra-que-llena'
import { Monto } from '@/shared/ui/monto'
import { useMontoEnTexto } from '@/shared/ui/monto-en-texto'
import type { OrigenDeLaCifra } from '../../../../entities/cotizador/destino-de-la-cifra'

// Lo que hace falta para que una cifra se pueda tocar (sólo en la hoja editable, fuera del Modo Live). `apagada`: por qué no ahora («Guardando…»);
// `idDeLaLinea`: el de «Se pone en: …», que describe a cada cifra.
export type UsoDeLaCifra = {
  alUsar: (origen: OrigenDeLaCifra, monto: string) => void
  apagada: string | null
  idDeLaLinea: string
}

type Props = {
  monto: string
  moneda: string
  origen: OrigenDeLaCifra
  uso: UsoDeLaCifra | null
}

// Una cifra de la ayuda al cotizar: con `uso`, un botón que la pone en la celda elegida (lo que se ve no cambia; el nombre dice «Usar 70,00 US$»); sin él
// (lectura o Modo Live), el monto tal cual.
export function CifraDeLaAyuda({ monto, moneda, origen, uso }: Props) {
  const montoEnTexto = useMontoEnTexto()
  const contenido = <Monto valor={Number(monto)} moneda={moneda} />
  if (uso === null) return <span className="tabular-nums">{contenido}</span>
  return (
    <CifraQueLlena
      nombre={`Usar ${montoEnTexto(Number(monto), { moneda })}`}
      alElegir={() => {
        uso.alUsar(origen, monto)
      }}
      apagada={uso.apagada}
      descritaPor={uso.idDeLaLinea}
    >
      <span className="tabular-nums">{contenido}</span>
    </CifraQueLlena>
  )
}
