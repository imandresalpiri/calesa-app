'use client'

import { formatearFechaHora } from '@/shared/lib/fechas'
import { Aviso } from '@/shared/ui/aviso'
import { Dato, DatosPorGrupo } from '@/shared/ui/campos'
import { useRegional } from '@/shared/ui/regional'
import type { CampoDeLead } from '../../../entities/campo'
import type { TipoDeLeadEnCatalogo } from '../../../entities/catalogos'
import { datoDelCampo } from '../../../entities/datos-clave-del-lead'
import { lineaDeLaRazon, type ClientePorTrabajo } from '../../../entities/ficha-por-trabajo'
import { BadgeDeTipo } from '../../listado/components/badge-de-tipo'
import { OrigenDelLead } from '../../listado/components/origen-del-lead'
import { SoloLaCartera } from './solo-la-cartera'
import { TelefonosDeLaFicha } from './telefonos-de-la-ficha'

type Props = {
  cliente: ClientePorTrabajo
  // Los campos activos del layout.
  campos: readonly CampoDeLead[]
  // Los de este lead, también apagados.
  origen: { nombre: string; activo: boolean; icono: string | null } | null
  tipo: TipoDeLeadEnCatalogo | null
}

// En rem y con `minmax(0, …)`: con el texto al 200 % caen columnas en vez de ensanchar.
const REJILLA = 'grid grid-cols-[repeat(auto-fill,minmax(min(100%,10rem),1fr))] gap-x-4 gap-y-3'

// La ficha del cliente por trabajo (docs/GLOSARIO.md): la de un lead ajeno para quien trabaja su vehículo en logística o su proyecto de repuestos.
// Sólo lectura de verdad: no es `<FichaDeLead>` con todo apagado, así que ninguna acción del lead (editar, anotar, compartir) llega a montarse. Los
// teléfonos llegan completos y por eso se pueden llamar; los datos «solo la cartera» no llegan y se dicen (`enCartera` falso en `datoDelCampo()`).
export function FichaDelClientePorTrabajo({ cliente, campos, origen, tipo }: Props) {
  const { zonaHoraria } = useRegional()
  return (
    <article
      aria-label={`Ficha de ${cliente.nombre}`}
      className="grid max-w-4xl grid-cols-[minmax(0,1fr)] gap-4"
    >
      <h1 className="text-(length:--text-xl) font-semibold break-words text-(--color-ink)">
        {cliente.nombre}
      </h1>
      <Aviso tono="info">{lineaDeLaRazon(cliente.razon)}</Aviso>
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5 rounded-(--radius-card) border border-(--color-line) bg-(--color-surface) p-4">
        <h2 className="sr-only">Datos del cliente</h2>
        <dl className={REJILLA}>
          <Dato etiqueta="Tipo">
            <BadgeDeTipo tipo={tipo} />
          </Dato>
          <Dato etiqueta="Origen">
            {origen ? (
              <OrigenDelLead nombre={origen.nombre} icono={origen.icono} activo={origen.activo} />
            ) : (
              '—'
            )}
          </Dato>
          <Dato etiqueta="Lo tiene">{cliente.tieneNombre ?? 'Otra persona'}</Dato>
          <Dato etiqueta="Creado">
            {formatearFechaHora(cliente.creadoEn, { zona: zonaHoraria })}
          </Dato>
        </dl>
        <TelefonosDeLaFicha
          ficha={{
            telefono: cliente.telefono,
            telefonoCc: cliente.telefonoCc,
            telefonos: cliente.telefonos,
            // No es de su cartera, pero la base entregó los números completos: se llaman.
            enCartera: true,
          }}
        />
        <DatosPorGrupo
          campos={campos}
          atributos={cliente.atributos}
          valorDe={(campo) =>
            datoDelCampo(campo, cliente.atributos, false).tipo === 'privado' ? (
              <SoloLaCartera />
            ) : null
          }
        />
      </div>
    </article>
  )
}
