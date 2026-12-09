'use client'

import { useRouter } from 'next/navigation'
import { z } from 'zod'
import { ok } from '@/shared/lib/errores'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'
import { useLecturaAlMontar } from '@/shared/ui/use-lectura-al-montar'
import {
  leerCatalogosDeEdicion,
  leerFichaDelLead,
  type CatalogosDeEdicion,
} from '../../../composicion.client'
import { MENSAJE_DE_LEAD_NO_DISPONIBLE, type LeadDeFicha } from '../../../entities/ficha'
import { EsperaDelAlta } from '../../alta/components/espera-del-alta'
import { DrawerDeTelefonos } from './drawer-de-telefonos'
import { ModalDeEdicion } from './modal-de-edicion'

export type PermisosDeEdicionFueraDeLaFicha = {
  // Como si el lead estuviera en la cartera: se combinan con la del lead leído.
  editar: boolean
  telefonos: boolean
  // `leads.configurar`: el enlace «Cambiar el máximo» de los teléfonos.
  configurar: boolean
}

type Props = {
  leadId: string
  // Mientras llega la ficha, el modal se llama «Editar lead» (el drawer de los teléfonos, «Editar teléfonos»).
  abierto: boolean
  alCerrar: () => void
  permisos: PermisosDeEdicionFueraDeLaFicha
}

const ES_GUID = z.guid()

// La ficha (`lead_ficha`: la versión, lo que quien mira recibe, los teléfonos) y el layout y los catálogos, en paralelo y una vez por
// apertura. Un id que no es un id no se pide: es un lead que no se ve.
async function leerLoDelPanel(leadId: string) {
  if (!ES_GUID.safeParse(leadId).success) {
    return ok(null)
  }
  const [ficha, catalogos] = await Promise.all([leerFichaDelLead(leadId), leerCatalogosDeEdicion()])
  if (!ficha.ok) {
    return ficha
  }
  if (!catalogos.ok) {
    return catalogos
  }
  return ok(ficha.data === null ? null : { ficha: ficha.data, catalogos: catalogos.data })
}

const MENSAJE_DE_FALLO = 'No se pudo cargar el lead.'
const CARGANDO = 'Cargando el lead'

type Estado = { leyendo: boolean; fallo: boolean; reintentar: () => void }

// Lo del drawer de los teléfonos cuando no hay lead que mostrar.
function SinLeadEnElDrawer({ leyendo, fallo, reintentar }: Estado) {
  if (leyendo) {
    return (
      <div aria-busy="true" aria-label={CARGANDO} className="grid gap-3">
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
    )
  }
  return (
    <div role="alert" className="grid gap-3">
      <p className="text-(length:--text-sm) text-(--color-ink)">
        {fallo ? MENSAJE_DE_FALLO : MENSAJE_DE_LEAD_NO_DISPONIBLE}
      </p>
      {fallo ? (
        <Button
          type="button"
          variant="outline"
          onClick={reintentar}
          className="min-h-11 w-fit md:min-h-9"
        >
          Reintentar
        </Button>
      ) : null}
    </div>
  )
}

type PropsDelModal = Omit<Props, 'leadId'> & {
  leido: { ficha: LeadDeFicha; catalogos: CatalogosDeEdicion } | null
  // La ficha, si se puede editar (está en la cartera).
  ficha: LeadDeFicha | null
  estado: Estado
}

function ModalFueraDeLaFicha({ abierto, alCerrar, permisos, leido, ficha, estado }: PropsDelModal) {
  const router = useRouter()
  return (
    <ModalDeEdicion
      ficha={ficha}
      catalogos={leido?.catalogos ?? null}
      abierto={abierto}
      alCerrar={alCerrar}
      puedeEditarExtras={permisos.telefonos && ficha !== null}
      puedeConfigurar={permisos.configurar}
      fueraDeLaFicha={{ alRecargar: estado.reintentar, alPerderElLead: router.refresh }}
    >
      <EsperaDelAlta
        fallo={!estado.leyendo}
        motivo={estado.fallo ? MENSAJE_DE_FALLO : MENSAJE_DE_LEAD_NO_DISPONIBLE}
        alReintentar={estado.fallo ? estado.reintentar : undefined}
        cargando={CARGANDO}
      />
    </ModalDeEdicion>
  )
}

// «Editar lead» / «Editar teléfonos» abiertos desde el «⋯» de la lista o del kanban (`?panel=editar-lead&para=<id>`): lee el lead al abrirse
// (un pedido, con los catálogos) y dibuja lo mismo que la ficha, el modal o, para quien sólo administra los extras, el drawer de teléfonos. Se
// monta de nuevo en cada apertura (`key`): cada una arranca de lo guardado. Un lead que ya no se ve, ajeno o fuera de la cartera lo dice ahí,
// igual que uno que no existe. Al guardar, la acción vuelve a leer la lista (`revalidatePath`); si quien edita lo pierde, se cierra y la lista
// se relee.
export function EdicionFueraDeLaFicha({ leadId, ...resto }: Props) {
  const { lectura, reintentar } = useLecturaAlMontar(() => leerLoDelPanel(leadId), leadId)
  const leido = lectura.estado === 'leido' ? lectura.dato : null
  // Sin la cartera no se edita, aunque el permiso esté.
  const ficha = leido?.ficha.enCartera ? leido.ficha : null
  const estado: Estado = {
    leyendo: lectura.estado === 'leyendo',
    fallo: lectura.estado === 'fallo',
    reintentar,
  }
  if (resto.permisos.editar) {
    return <ModalFueraDeLaFicha {...resto} leido={leido} ficha={ficha} estado={estado} />
  }
  return (
    <DrawerDeTelefonos
      ficha={ficha}
      abierto={resto.abierto}
      alCerrar={resto.alCerrar}
      puedeConfigurar={resto.permisos.configurar}
    >
      <SinLeadEnElDrawer {...estado} />
    </DrawerDeTelefonos>
  )
}
