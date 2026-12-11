'use client'

import { valorMostrado } from '@/shared/lib/campos'
import { Dato, ValorMostrado } from '@/shared/ui/campos'
import { useRegional } from '@/shared/ui/regional'
import type { CampoDeLead } from '../../../entities/campo'
import { campoDelPais, datoDelCampo } from '../../../entities/datos-clave-del-lead'
import type { DatoPrincipal } from '../../../entities/datos-principales'
import type { LeadDeFicha } from '../../../entities/ficha'
import { NumeroDeTelefono } from './numero-de-telefono'
import { PaisDelLead } from './pais-del-lead'
import { SoloLaCartera } from './solo-la-cartera'

type Props = {
  dato: DatoPrincipal
  ficha: LeadDeFicha
  campos: readonly CampoDeLead[]
}

// Un dato principal de la ficha (`datosPrincipalesDeLaFicha()`), debajo de las notas. Los fijos se dibujan con sus reglas: el país (el campo, o el del teléfono; uno privado no se adivina) y el teléfono principal, enmascarado y
// con su aviso fuera de la cartera. Un campo del layout dice su valor, «Solo la cartera» si es privado y no llegó, o «—» si está vacío.
export function DatoPrincipalDeLaFicha({ dato, ficha, campos }: Props) {
  const { locale, zonaHoraria } = useRegional()
  if (dato.tipo === 'campo') {
    const { campo } = dato.dato
    return (
      <Dato etiqueta={campo.etiqueta}>
        {dato.dato.tipo === 'valor' ? (
          <ValorMostrado
            valor={valorMostrado(campo, dato.dato.valor, { locale, zona: zonaHoraria })}
          />
        ) : dato.dato.tipo === 'privado' ? (
          <SoloLaCartera />
        ) : (
          '—'
        )}
      </Dato>
    )
  }
  switch (dato.clave) {
    case 'pais':
      return (
        <Dato etiqueta={dato.etiqueta}>
          <PaisDelLead
            dato={datoDelCampo(campoDelPais(campos), ficha.atributos, ficha.enCartera)}
            numero={ficha.telefono}
          />
        </Dato>
      )
    case 'telefono':
      return (
        <Dato etiqueta={dato.etiqueta}>
          <NumeroDeTelefono
            numero={ficha.telefono}
            codigoDePais={ficha.telefonoCc}
            llamable={ficha.enCartera}
            sinPais
          />
          {ficha.enCartera ? null : (
            <span className="block text-(length:--text-xs) text-(--color-ink-soft)">
              Completo solo para su cartera.
            </span>
          )}
        </Dato>
      )
  }
}
