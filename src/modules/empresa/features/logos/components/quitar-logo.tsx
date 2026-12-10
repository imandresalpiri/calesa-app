'use client'

import { useEffect, useRef, useState } from 'react'
import { Aviso } from '@/shared/ui/aviso'
import { Confirmar } from '@/shared/ui/confirmar'
import {
  textoDeTarjetas,
  textoDelMenuLateral,
  textoDeUsos,
  type UsosDelLogo,
  type VarianteDelLogo,
} from '../../../entities/logos'

type Props = {
  abierto: boolean
  alCerrar: () => void
  // La que se quita (la última que se vio, mientras el diálogo se va).
  logo: VarianteDelLogo | null
  // Cuántas ventanas de cámara y tarjetas de cotización la usan (se pide al abrir); nulo mientras llega o si no se pudo saber.
  usos: (id: string) => Promise<UsosDelLogo | null>
  enCurso: boolean
  alQuitar: (logo: VarianteDelLogo) => Promise<boolean>
}

// Lo que dice el diálogo sobre dónde se usa la variante: se pide al abrirse, con un lugar reservado para que el texto no empuje nada.
function useUsosAlAbrir(abierto: boolean, id: string | null, pedir: Props['usos']) {
  const [usos, setUsos] = useState<{ id: string; valor: UsosDelLogo | null } | null>(null)
  // La función llega nueva en cada render: sólo importa al abrir o al cambiar de variante.
  const ultima = useRef(pedir)
  useEffect(() => {
    ultima.current = pedir
  })
  useEffect(() => {
    if (!abierto || id === null) {
      return
    }
    let vigente = true
    void ultima.current(id).then((valor) => {
      if (vigente) {
        setUsos({ id, valor })
      }
    })
    return () => {
      vigente = false
    }
  }, [abierto, id])
  return usos?.id === id ? usos : null
}

// Lo que pasa con cada uso: las ventanas de cámara, las tarjetas de cotización y el menú lateral vuelven al logo principal.
function avisosDeUsos(usos: UsosDelLogo): string[] {
  const ventanas = textoDeUsos(usos)
  return [
    ventanas === null ? null : `${ventanas} Esas ventanas pasan a usar el logo principal.`,
    textoDeTarjetas(usos),
    textoDelMenuLateral(usos),
  ].filter((texto): texto is string => texto !== null)
}

function lineaSinUsos(uso: { valor: UsosDelLogo | null } | null): string {
  if (uso === null) return 'Comprobando dónde se usa…'
  if (uso.valor === null) return 'No se pudo comprobar dónde se usa.'
  return 'Ninguna ventana de cámara, tarjeta de cotización ni el menú lateral la usa.'
}

// Dónde se usa: un aviso por las ventanas de cámara, otro por las tarjetas de cotización y otro por el menú lateral; si nada la usa, mientras se comprueba
// o si no se pudo, una línea.
function DondeSeUsa({ uso }: { uso: { valor: UsosDelLogo | null } | null }) {
  const avisos = uso?.valor ? avisosDeUsos(uso.valor) : []
  if (avisos.length === 0) {
    return <p className="text-(length:--text-sm) text-(--color-ink-soft)">{lineaSinUsos(uso)}</p>
  }
  return (
    <>
      {avisos.map((aviso) => (
        <Aviso key={aviso} tono="aviso">
          {aviso}
        </Aviso>
      ))}
    </>
  )
}

// «Quitar» una variante del logo (`?panel=quitar-logo&logo=<id>`): lo irreversible pide confirmar nombrando la variante. Si una ventana de cámara o una
// tarjeta de cotización la usa, lo dice antes: vuelven al logo principal (la tarjeta no cambia: su celda dibuja el principal y su editor lo avisa). El archivo se borra de Storage sólo si ninguna otra fila lo usa.
export function QuitarLogo({ abierto, alCerrar, logo, usos, enCurso, alQuitar }: Props) {
  const uso = useUsosAlAbrir(abierto, logo?.id ?? null, usos)
  return (
    <Confirmar
      abierto={abierto}
      alCerrar={alCerrar}
      alConfirmar={async () => {
        if (logo) {
          await alQuitar(logo)
        }
        alCerrar()
      }}
      titulo={logo ? `Quitar el logo «${logo.nombre}»` : 'Quitar el logo'}
      descripcion="Se borra de la empresa y no se puede deshacer. Para cambiar el logo principal, hazlo en Identidad."
      etiquetaConfirmar="Quitar logo"
      enCurso={enCurso}
      focoAlCerrar={() => false}
    >
      <div className="grid min-h-14 content-start gap-2" aria-live="polite">
        <DondeSeUsa uso={uso} />
      </div>
    </Confirmar>
  )
}
