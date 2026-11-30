'use client'

import { valorMostrado } from '@/shared/lib/campos'
import { Dato, ValorMostrado } from '@/shared/ui/campos'
import { useRegional } from '@/shared/ui/regional'
import type { TipoDeLeadEnCatalogo } from '../../../entities/catalogos'
import type { CampoDeLead } from '../../../entities/campo'
import { campoDelPais, datoDelCampo } from '../../../entities/datos-clave-del-lead'
import type { DatoPrincipal } from '../../../entities/datos-principales'
import type { LeadDeFicha } from '../../../entities/ficha'
import { BadgeDeTipo } from '../../listado/components/badge-de-tipo'
import { OrigenDelLead } from '../../listado/components/origen-del-lead'
import { NumeroDeTelefono } from './numero-de-telefono'
import { PaisDelLead } from './pais-del-lead'
import { SoloLaCartera } from './solo-la-cartera'

type Props = {
  dato: DatoPrincipal
  ficha: LeadDeFicha
  campos: readonly CampoDeLead[]
  origen: { nombre: string; activo: boolean; icono: string | null } | null
  tipo: TipoDeLeadEnCatalogo | null
}

// Un dato principal de la ficha (`datosPrincipalesDeLaFicha()`), debajo de las notas. Los fijos se dibujan con sus reglas: el tipo con su
// insignia, el origen con su estado, el país (el campo, o el del teléfono; uno privado no se adivina) y el teléfono principal, enmascarado y
// con su aviso fuera de la cartera. Un campo del layout dice su valor, «Solo la cartera» si es privado y no llegó, o «—» si está vacío.
export function DatoPrincipalDeLaFicha({ dato, ficha, campos, origen, tipo }: Props) {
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
    case 'tipo':
      return (
        <Dato etiqueta={dato.etiqueta}>
          <BadgeDeTipo tipo={tipo} />
        </Dato>
      )
    case 'origen':
      return (
        <Dato etiqueta={dato.etiqueta}>
          {origen ? (
            <OrigenDelLead nombre={origen.nombre} icono={origen.icono} activo={origen.activo} />
          ) : (
            '—'
          )}
        </Dato>
      )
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
