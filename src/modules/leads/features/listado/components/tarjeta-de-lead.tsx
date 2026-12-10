'use client'

import { PhoneIcon } from 'lucide-react'
import { TarjetaDeLista } from '@/shared/ui/lista'
import { nombreDelTipo, tipoDelCatalogo } from '../../../entities/catalogos'
import type { FilaDeLead } from '../../../entities/listado'
import {
  detalleDeContacto,
  diasSinContacto,
  motivoParaNoAnotar,
  urgenciaDeContacto,
} from '../../../entities/tarjeta-de-lead'
import { tipoDeSeguimientoDelCatalogo } from '../../../entities/ultimo-contacto'
import { useMarcas } from '../../marcas/hooks/use-marcas'
import { useCambiarTipo } from '../hooks/use-cambiar-tipo'
import { ContactoDeTarjeta } from './contacto-de-tarjeta'
import { EncabezadoDeTarjeta } from './encabezado-de-tarjeta'
import { FilaDeLaOportunidad } from './fila-de-la-oportunidad'
import { MenuDeLaFila } from './menu-de-la-fila'
import { PieDeLaTarjeta } from './pie-de-la-tarjeta'
import { usePistas } from './pistas-del-listado'
import { SeguimientoDeTarjeta } from './seguimiento-de-tarjeta'
import { telefonoDeLista } from './telefono-de-lista'
import type { DatosDeLaLista, ParaMarcar } from './tipos'
import { rutaDeLaFicha } from './tipos'
import type { ParaUltimoContacto } from './ultimo-contacto'

type Props = DatosDeLaLista & {
  lead: FilaDeLead
  marcar: ParaMarcar
  contexto: ParaUltimoContacto
  // Quien mira: «Yo» en el chip del dueño.
  usuarioId: string
}

// La tarjeta de un lead, ancha y de dos partes (`/leads` › Tarjetas): a la izquierda quién es (nombre, teléfono, último seguimiento, pista de etapas y
// un pie con lo demás) y a la derecha cuánto hace que no se le contacta, con sus oportunidades y el botón para anotar. Es la tarjeta de la lista de
// siempre (`<TarjetaDeLista>`: un clic la abre, el «⋯» sobrepuesto en su esquina, el nombre es el enlace que alcanza el teclado) con un cuerpo propio; las
// dos partes se apilan cuando mide menos de 42 rem (el celular, el texto al 200 %). Todas miden lo mismo: la línea que no tiene qué decir no se dibuja,
// las de abajo suben y su alto queda antes del pie. Todo se arma con lo que la página trajo una vez: ningún pedido por tarjeta.
export function TarjetaDeLead(props: Props) {
  const { lead, marcar, contexto, usuarioId, tipos, etiquetas, codigoDePais, numeroBuscado } = props
  const marcas = useMarcas(lead.id, lead.marcas)
  const cambio = useCambiarTipo({
    leadId: lead.id,
    tipoLeadId: lead.tipoLeadId,
    actualizadoEn: lead.actualizadoEn,
    nombreDelTipo: (id) => nombreDelTipo(tipos, id) ?? 'otro',
  })
  const dias = diasSinContacto(lead.ultimoSeguimientoEn, contexto)
  const ultimo = lead.ultimoSeguimiento
  const tipoDelUltimo = ultimo
    ? (tipoDeSeguimientoDelCatalogo(contexto.tipos, ultimo.tipoId)?.nombre ?? null)
    : null
  const pistas = usePistas()
  const conTelefono = lead.telefono !== ''
  return (
    <TarjetaDeLista
      idDeVisto={lead.id}
      href={rutaDeLaFicha(lead.id)}
      accionesSobrepuestas
      acciones={<MenuDeLaFila lead={lead} marcar={marcar} marcas={marcas} />}
    >
      <div className="grid min-w-0 gap-3 @2xl:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="flex min-w-0 flex-col gap-2">
          <EncabezadoDeTarjeta
            lead={lead}
            tipo={tipoDelCatalogo(tipos, cambio.tipoId)}
            marcas={marcas}
          />
          {conTelefono ? (
            <p className="flex h-5 min-w-0 items-center gap-1.5 text-(length:--text-sm) text-(--color-ink) tabular-nums">
              <PhoneIcon aria-hidden className="size-3.5 shrink-0 text-(--color-ink-soft)" />
              <span className="min-w-0 truncate">
                {telefonoDeLista(lead.telefono, codigoDePais)}
              </span>
            </p>
          ) : null}
          <SeguimientoDeTarjeta lead={lead} tipo={tipoDelUltimo} contexto={contexto} />
          <FilaDeLaOportunidad lead={lead} marcar={marcar} />
          {conTelefono ? null : <span aria-hidden className="h-5 shrink-0" />}
          {lead.ultimoSeguimientoEn === null ? <span aria-hidden className="h-5 shrink-0" /> : null}
          <PieDeLaTarjeta
            lead={lead}
            marcas={marcas}
            etiquetas={etiquetas}
            usuarioId={usuarioId}
            numeroBuscado={numeroBuscado ?? null}
            tipos={tipos}
            cambio={marcar.edicion.editar && lead.enCartera ? cambio : null}
          />
        </div>
        <ContactoDeTarjeta
          dias={dias}
          urgencia={urgenciaDeContacto(dias)}
          detalle={detalleDeContacto(lead.ultimoSeguimientoEn, tipoDelUltimo)}
          oportunidades={pistas.datosDe(lead)?.oportunidadesAbiertas ?? null}
          primerContacto={lead.ultimoSeguimientoEn === null}
          motivo={motivoParaNoAnotar({
            enCartera: lead.enCartera,
            puedeEditar: marcar.alAccion !== null,
          })}
          alAnotar={() => {
            marcar.alAccion?.('anotar', lead.id)
          }}
        />
      </div>
    </TarjetaDeLista>
  )
}
