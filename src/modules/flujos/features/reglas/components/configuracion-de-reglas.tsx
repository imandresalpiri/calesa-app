'use client'

import { Aviso } from '@/shared/ui/aviso'
import { AvisoDeConflicto } from '@/shared/ui/aviso-de-conflicto'
import type { DondeSeAbreElFlujo } from '../../../entities/reglas/impacto'
import { firmaDeOferta } from '../../../entities/reglas/oferta'
import type {
  CatalogoDeTransporte,
  OfertaDeTransporte as Oferta,
} from '../../../entities/reglas/oferta'
import { useEscrituraDeReglas } from '../hooks/use-escritura-de-reglas'
import { OfertaDeTransporte } from './oferta-de-transporte'
import { ReglasDelFlujo } from './reglas-del-flujo'

type Props = {
  flujoId: string
  // El ámbito y el origen del flujo: qué reglas admite y a dónde enlaza una fase suya.
  lugar: DondeSeAbreElFlujo
  // `flujos.actualizado_en` tal cual: la versión para la próxima escritura.
  version: string
  reglas: readonly { regla: string; activa: boolean }[]
  // Por qué no se puede cambiar nada (nulo si se puede).
  motivoSinPermiso: string | null
  // Con «Transporte» encendida: lo guardado y lo que se puede marcar.
  transporte: { oferta: Oferta; catalogo: CatalogoDeTransporte } | null
  // El origen del flujo si quien mira gestiona sus catálogos (la oferta vacía enlaza a su drawer); nulo, sin enlace.
  origenParaCargar: string | null
}

// Lo que se edita en la pestaña «Reglas»: las reglas y, con «Transporte» encendida, su oferta. Comparten la versión del flujo, el envío a la vez y el
// aviso de conflicto.
export function ConfiguracionDeReglas({
  flujoId,
  lugar,
  version,
  reglas,
  motivoSinPermiso,
  transporte,
  origenParaCargar,
}: Props) {
  const escritura = useEscrituraDeReglas(version)
  const sinPermiso = motivoSinPermiso !== null
  return (
    <div className="grid gap-6">
      {escritura.conflicto !== null ? (
        <AvisoDeConflicto
          mensaje={escritura.conflicto}
          alRecargar={escritura.recargar}
          detalle="No se guardó nada. Recargar trae la versión nueva del flujo."
        />
      ) : null}
      {motivoSinPermiso !== null ? <Aviso tono="info">{motivoSinPermiso}</Aviso> : null}
      <ReglasDelFlujo
        flujoId={flujoId}
        lugar={lugar}
        reglas={reglas}
        sinPermiso={sinPermiso}
        escritura={escritura}
      />
      {transporte ? (
        <OfertaDeTransporte
          key={firmaDeOferta(transporte.oferta)}
          flujoId={flujoId}
          oferta={transporte.oferta}
          catalogo={transporte.catalogo}
          sinPermiso={sinPermiso}
          escritura={escritura}
          origenParaCargar={origenParaCargar}
          deRepuestos={lugar.ambito === 'repuestos'}
        />
      ) : null}
    </div>
  )
}
