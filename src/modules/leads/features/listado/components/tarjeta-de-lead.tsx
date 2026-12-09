'use client'

import { PhoneIcon } from 'lucide-react'
import { EnlaceDeLaFila, TarjetaDeLista } from '@/shared/ui/lista'
import { NumeroDeLead } from '@/shared/ui/numero-de-lead'
import { cn } from 'cn'
import {
  nombreDelTipo,
  tipoDelCatalogo,
  type TipoDeLeadEnCatalogo,
} from '../../../entities/catalogos'
import type { FilaDeLead } from '../../../entities/listado'
import { diasSinContacto, urgenciaDeContacto } from '../../../entities/tarjeta-de-lead'
import { InsigniasDeMarcas } from '../../marcas/components/insignias-de-marcas'
import { useMarcas } from '../../marcas/hooks/use-marcas'
import { useCambiarTipo } from '../hooks/use-cambiar-tipo'
import { BadgeDeTipo } from './badge-de-tipo'
import { CambiarTipo } from './cambiar-tipo'
import { ChipDelDueno } from './chip-del-dueno'
import { CoincidenciaDelNumero } from './coincidencia-del-numero'
import { ContactoDeTarjeta } from './contacto-de-tarjeta'
import { MenuDeLaFila } from './menu-de-la-fila'
import { MarcasDelPie } from './pie-de-la-tarjeta'
import { SeguimientoDeTarjeta } from './seguimiento-de-tarjeta'
import { telefonoDeLista } from './telefono-de-lista'
import { FilaDeLaOportunidad } from './fila-de-la-oportunidad'
import { usePistas } from './pistas-del-listado'
import type { DatosDeLaLista, ParaMarcar } from './tipos'
import { rutaDeLaFicha } from './tipos'
import type { ParaUltimoContacto } from './ultimo-contacto'
import { VistoDeLaTarjeta } from './visto-de-la-tarjeta'

type Props = DatosDeLaLista & {
  lead: FilaDeLead
  marcar: ParaMarcar
  contexto: ParaUltimoContacto
  // Quien mira: «Yo» en el chip del dueño.
  usuarioId: string
}

// Lo primero de la tarjeta: el punto de «sin ver», el nombre en grande (el enlace a la ficha; tachado si quien mira lo tachó), el tipo y el chip del dueño.
// Con el texto al 200 % (menos de 16 rem) se apila y el nombre se parte en líneas en vez de cortarse. Apilada la tarjeta, reserva a la derecha el hueco del «⋯»
// sobrepuesto (en px: el botón no crece con el texto); en dos partes, la esquina cae sobre la de la derecha.
function EncabezadoDeTarjeta({
  lead,
  tipo,
  tachado,
  usuarioId,
}: {
  lead: FilaDeLead
  tipo: TipoDeLeadEnCatalogo | null
  tachado: boolean
  usuarioId: string
}) {
  return (
    <div className="flex min-w-0 items-center gap-2 pr-[44px] @max-[16rem]:flex-col @max-[16rem]:items-start @2xl:pr-0">
      <VistoDeLaTarjeta id={lead.id} solo="punto" />
      <EnlaceDeLaFila
        href={rutaDeLaFicha(lead.id)}
        nombre={lead.nombre}
        className={cn(
          'min-w-0 truncate text-(length:--text-lg) font-medium text-(--color-ink) @max-[16rem]:[overflow-wrap:anywhere] @max-[16rem]:whitespace-normal',
          tachado && 'text-(--color-ink-soft) line-through decoration-(--color-ink-faint)',
        )}
      >
        {lead.nombre}
      </EnlaceDeLaFila>
      <BadgeDeTipo tipo={tipo} enLista />
      <ChipDelDueno
        duenoId={lead.duenoId}
        duenoNombre={lead.tarjeta?.duenoNombre ?? null}
        usuarioId={usuarioId}
      />
    </div>
  )
}

// La tarjeta de un lead, ancha y de dos partes (`/leads` › Tarjetas): a la izquierda quién es (nombre, tipo, dueño, número, teléfono, último seguimiento y
// su pie: cambiar tipo, tachar, favorito) y a la derecha cuánto hace que no se le contacta, con sus oportunidades y el botón para anotar. Es la tarjeta de la
// lista de siempre (`<TarjetaDeLista>`: un clic la abre, el «⋯» sobrepuesto en su esquina, el nombre es el enlace que alcanza el teclado) con un cuerpo propio; las
// dos partes se apilan cuando mide menos de 42 rem (el celular, el texto al 200 %). Todo se arma con lo que la página trajo una vez: ningún pedido por tarjeta.
export function TarjetaDeLead(props: Props) {
  const { lead, marcar, contexto, usuarioId, tipos, etiquetas, codigoDePais, numeroBuscado } = props
  const marcas = useMarcas(lead.id, lead.marcas)
  const cambio = useCambiarTipo({
    leadId: lead.id,
    tipoLeadId: lead.tipoLeadId,
    actualizadoEn: lead.actualizadoEn,
    nombreDelTipo: (id) => nombreDelTipo(tipos, id) ?? 'otro',
  })
  const dias = diasSinContacto(lead.ultimoSeguimientoEn, contexto.ahora)
  const tachado = marcas.marcas.estaTachado
  const puedeEditar = marcar.edicion.editar && lead.enCartera
  const puedeAnotar = marcar.alAccion !== null && lead.enCartera
  const alAccion = marcar.alAccion
  const pistas = usePistas()
  return (
    <TarjetaDeLista
      idDeVisto={lead.id}
      href={rutaDeLaFicha(lead.id)}
      accionesSobrepuestas
      acciones={<MenuDeLaFila lead={lead} marcar={marcar} marcas={marcas} />}
    >
      <div className="grid min-w-0 gap-3 @2xl:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="grid min-w-0 content-start gap-2">
          <EncabezadoDeTarjeta
            lead={lead}
            tipo={tipoDelCatalogo(tipos, cambio.tipoId)}
            tachado={tachado}
            usuarioId={usuarioId}
          />
          <div className="flex min-h-5 flex-wrap items-center gap-x-2 gap-y-1">
            <NumeroDeLead
              numeros={lead.numeros}
              className="text-(length:--text-xs) text-(--color-ink-soft) tabular-nums"
            />
            <CoincidenciaDelNumero
              numeros={lead.numeros}
              buscado={numeroBuscado ?? null}
              className="text-(length:--text-xs) text-(--color-ink-soft)"
            />
            <VistoDeLaTarjeta id={lead.id} solo="texto" />
            <InsigniasDeMarcas marcas={marcas.marcas} etiquetas={etiquetas} conFavorito={false} />
          </div>
          <p className="flex min-w-0 items-center gap-1.5 text-(length:--text-sm) text-(--color-ink) tabular-nums">
            <PhoneIcon aria-hidden className="size-3.5 shrink-0 text-(--color-ink-soft)" />
            <span className="min-w-0 truncate">{telefonoDeLista(lead.telefono, codigoDePais)}</span>
          </p>
          <div className="border-t border-dashed border-(--color-line-strong) pt-2">
            <SeguimientoDeTarjeta lead={lead} contexto={contexto} />
          </div>
          <FilaDeLaOportunidad lead={lead} marcar={marcar} />
          <div className="flex min-h-[44px] flex-wrap items-center gap-1 md:min-h-8">
            {puedeEditar ? <CambiarTipo lead={lead} tipos={tipos} cambio={cambio} /> : null}
            <span className="ml-auto flex items-center gap-1">
              <MarcasDelPie marcas={marcas} nombre={lead.nombre} />
            </span>
          </div>
        </div>
        <ContactoDeTarjeta
          dias={dias}
          urgencia={urgenciaDeContacto(dias)}
          oportunidades={pistas.datosDe(lead)?.oportunidadesAbiertas ?? null}
          primerContacto={lead.ultimoSeguimientoEn === null}
          alAnotar={
            puedeAnotar && alAccion !== null
              ? () => {
                  alAccion('anotar', lead.id)
                }
              : null
          }
        />
      </div>
    </TarjetaDeLista>
  )
}
