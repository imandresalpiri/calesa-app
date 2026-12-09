'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useId, useMemo, useRef, useState, type RefObject } from 'react'
import { enfocarPrimerError } from '@/shared/lib/formularios'
import { RUTAS } from '@/shared/lib/rutas'
import {
  elementoDelControlDelAlta,
  useFocoAlLlegarAbierto,
} from '@/shared/ui/acomodo/foco-del-alta'
import { RejillaDelAlta } from '@/shared/ui/acomodo/rejilla-del-alta'
import { AvisosDelFormulario } from '@/shared/ui/avisos-del-formulario'
import { useRegional } from '@/shared/ui/regional'
import { avisarExito } from '@/shared/ui/toasts'
import { useCierreConCambios } from '@/shared/ui/use-cierre-con-cambios'
import type { CatalogosDeEdicion } from '../../../composicion.client'
import { CONTROL_DEL_ALTA } from '../../../entities/acomodo-del-alta'
import { aplicarElAcomodo } from '../../../entities/aplicar-el-acomodo'
import { camposEditables } from '../../../entities/edicion'
import type { LeadDeFicha } from '../../../entities/ficha'
import { telefonosDeLaFicha } from '../../../entities/telefonos'
import { EnElMarco, useAjustesDelMarco } from '../../alta/components/modal-de-tarjetas'
import { PieDelAlta } from '../../alta/components/pie-del-alta'
import { useFormularioDeLead, type FormularioDeLead } from '../hooks/use-formulario-de-lead'
import { ControlDeLaEdicion } from './control-de-la-edicion'
import { ExtrasDeLaEdicion, PrincipalDeLaEdicion } from './telefonos-de-la-edicion'

// Lo que cambia cuando el modal se abre desde el «⋯» de la lista o del kanban y no desde la ficha: la ficha no está debajo para volver a
// leerla con `router.refresh()`, así que quien abre dice qué hacer.
export type SalidasFueraDeLaFicha = {
  // Otra persona cambió el lead: traer su versión (lo escrito se descarta).
  alRecargar: () => void
  // Quien edita ya no ve el lead: se cierra el modal y la lista se vuelve a leer.
  alPerderElLead: () => void
}

export type PropsDeLaEdicion = {
  ficha: LeadDeFicha
  catalogos: CatalogosDeEdicion
  abierto: boolean
  alCerrar: () => void
  fueraDeLaFicha?: SalidasFueraDeLaFicha
  // Cartera y `leads.telefonos_extra.editar`.
  puedeEditarExtras: boolean
  // `leads.configurar`: «Gestionar orígenes» y «Cambiar el máximo».
  puedeConfigurar: boolean
  // «Cambiar el principal» (cartera y `leads.editar`, sólo en la ficha): pasa al panel del cambio. Nulo, no se ofrece.
  alCambiarElPrincipal: (() => void) | null
  // «Gestionar orígenes»: el modal se va a otra pantalla.
  alIrse: () => void
}

// El control de una clave en la rejilla; en un grupo de opciones, la elegida.
function elementoDeLaEdicion(clave: string): HTMLElement | null {
  const elegida = document.querySelector<HTMLElement>(
    `[data-control-del-alta="${CSS.escape(clave)}"] input[type="radio"]:checked`,
  )
  return elegida ?? elementoDelControlDelAlta(clave)
}

// Las tarjetas del acomodo, colocadas, y el primer campo que se escribe (los teléfonos no se escriben acá).
function useTarjetas({ ficha, catalogos, puedeEditarExtras }: PropsDeLaEdicion) {
  const editables = useMemo(
    () => camposEditables(catalogos.campos, ficha.enCartera),
    [catalogos.campos, ficha.enCartera],
  )
  // Los extras que el lead ya tiene se ven aunque no se puedan administrar.
  const conExtras = ficha.telefonos.length > 0 || (puedeEditarExtras && ficha.telefonosMaximo > 0)
  const tarjetas = useMemo(
    () => aplicarElAcomodo(catalogos.acomodo, editables, { telefonosExtra: conExtras }),
    [catalogos.acomodo, editables, conExtras],
  )
  const telefonos: readonly string[] = [CONTROL_DEL_ALTA.telefono, CONTROL_DEL_ALTA.extras]
  const primero =
    tarjetas.flatMap((t) => t.controles).find((c) => !telefonos.includes(c.clave))?.clave ?? ''
  return { editables, tarjetas, primero }
}

// Lo que pasa cuando el formulario termina: se guardó (o no había nada) o quien edita ya no ve el lead.
function salidasDelFormulario(
  alCerrar: () => void,
  recargar: () => void,
  fueraDeLaFicha: SalidasFueraDeLaFicha | undefined,
) {
  return {
    alGuardar: (sinCambios: boolean) => {
      if (!sinCambios) {
        avisarExito('Cambios guardados')
      }
      alCerrar()
    },
    // Sin acceso ya no hay nada que editar: en la ficha, el servidor vuelve a leer y muestra la pantalla de lo que no se ve; fuera de ella,
    // el modal se cierra y la lista se vuelve a leer.
    alPerderElLead: fueraDeLaFicha
      ? () => {
          alCerrar()
          fueraDeLaFicha.alPerderElLead()
        }
      : recargar,
  }
}

// El foco va al primer campo con un motivo, también cuando se guarda con Ctrl/Cmd+S.
function useFocoEnElPrimerError(
  formulario: RefObject<HTMLFormElement | null>,
  errores: Record<string, string>,
) {
  const hayErrores = Object.keys(errores).length > 0
  useEffect(() => {
    if (hayErrores) {
      enfocarPrimerError(formulario.current)
    }
  }, [errores, hayErrores, formulario])
}

function motivoDe(enLinea: boolean, extraEscrito: boolean): string | null {
  if (!enLinea) {
    return 'Sin conexión: se puede guardar cuando vuelva la red.'
  }
  return extraEscrito ? 'Agrega o cancela el teléfono extra que escribiste.' : null
}

type PropsDelFormulario = PropsDeLaEdicion & {
  idFormulario: string
  ref: RefObject<HTMLFormElement | null>
  estado: FormularioDeLead
  tarjetas: ReturnType<typeof useTarjetas>['tarjetas']
  hayCambios: boolean
  alEscribirExtra: (hayAlgo: boolean) => void
}

function Avisos({ ficha, estado, fueraDeLaFicha }: Omit<PropsDelFormulario, 'ref'>) {
  const router = useRouter()
  return (
    <AvisosDelFormulario
      // Sin conexión y sin nada esperando, el motivo va junto al botón: arriba no se promete que se guarda solo.
      enLinea={estado.enLinea || !estado.esperandoConexion}
      esperandoConexion={estado.esperandoConexion}
      enCurso={estado.enCurso}
      conflicto={estado.conflicto}
      aviso={estado.aviso}
      hrefVer={`${RUTAS.leads}/${ficha.id}`}
      alReintentar={() => void estado.enviar()}
      alRecargar={() => {
        // Trae la versión de la otra persona: lo escrito acá se descarta a propósito.
        estado.descartarBorrador()
        if (fueraDeLaFicha) {
          fueraDeLaFicha.alRecargar()
        } else {
          router.refresh()
        }
      }}
    />
  )
}

// El `<form>` del modal: los avisos y las tarjetas con cada control.
function Formulario({ ref, ...props }: PropsDelFormulario) {
  const { ficha, catalogos, estado, puedeEditarExtras, puedeConfigurar } = props
  const { alCambiarElPrincipal, hayCambios } = props
  const router = useRouter()
  const telefonos = telefonosDeLaFicha(ficha)
  const principal = (
    <PrincipalDeLaEdicion
      lead={telefonos}
      cambiar={alCambiarElPrincipal ? { hayCambios, alCambiar: alCambiarElPrincipal } : null}
    />
  )
  const extras = (
    <ExtrasDeLaEdicion
      lead={telefonos}
      puedeEditarExtras={puedeEditarExtras}
      puedeConfigurar={puedeConfigurar}
      alCambiar={router.refresh}
      alEscribir={props.alEscribirExtra}
    />
  )
  return (
    <form
      id={props.idFormulario}
      ref={ref}
      noValidate
      className="@container/alta grid min-w-0 gap-4"
      onSubmit={(evento) => {
        evento.preventDefault()
        void estado.enviar()
      }}
    >
      <Avisos {...props} />
      <RejillaDelAlta
        tarjetas={props.tarjetas}
        dibujarControl={(control) => (
          <ControlDeLaEdicion
            control={control}
            ficha={ficha}
            origenes={catalogos.origenes}
            tipos={catalogos.tipos}
            estado={estado}
            alGestionarOrigenes={puedeConfigurar ? props.alIrse : null}
            telefonoPrincipal={principal}
            telefonosExtra={extras}
          />
        )}
      />
    </form>
  )
}

// «Editar lead» con todo leído: las tarjetas del acomodo de «Nuevo lead» con lo guardado, «Guardar cambios» y «Cancelar» en el pie del modal. Se
// monta al abrirlo (y de nuevo si cambia la versión de lo que se edita, por ejemplo tras «Recargar»): así cada apertura arranca de lo guardado.
export function EdicionCargada(props: PropsDeLaEdicion) {
  const { ficha, catalogos, abierto, alCerrar, fueraDeLaFicha } = props
  const idFormulario = useId()
  const router = useRouter()
  const { zonaHoraria } = useRegional()
  const formulario = useRef<HTMLFormElement>(null)
  const { editables, tarjetas, primero } = useTarjetas(props)
  const [extraEscrito, setExtraEscrito] = useState(false)
  const estado = useFormularioDeLead({
    ficha,
    campos: editables,
    origenes: catalogos.origenes,
    tipos: catalogos.tipos,
    zona: zonaHoraria,
    abierto,
    enEspera: extraEscrito,
    ...salidasDelFormulario(alCerrar, router.refresh, fueraDeLaFicha),
  })
  const hayCambios = estado.hayCambios || extraEscrito
  // Esc, la ✕ y «Cancelar»: sin nada escrito cierra; con algo, pregunta en el pie. «Descartar» tira también el borrador.
  const salida = useCierreConCambios({
    hayCambios,
    alCerrar,
    alDescartar: estado.descartarBorrador,
    abierto,
  })
  useFocoEnElPrimerError(formulario, estado.errores)
  useFocoAlLlegarAbierto(abierto, primero, elementoDeLaEdicion)
  useAjustesDelMarco({
    alCerrar: salida.intentarCerrar,
    bloqueado: estado.enCurso,
    campoActivo: () => elementoDeLaEdicion(primero),
  })

  return (
    <>
      <EnElMarco donde="cuerpo">
        <Formulario
          {...props}
          idFormulario={idFormulario}
          ref={formulario}
          estado={estado}
          tarjetas={tarjetas}
          hayCambios={hayCambios}
          alEscribirExtra={setExtraEscrito}
        />
      </EnElMarco>
      <EnElMarco donde="pie">
        <PieDelAlta
          etiqueta="Guardar cambios"
          idFormulario={idFormulario}
          enCurso={estado.enCurso}
          salida={salida}
          motivo={motivoDe(estado.enLinea, extraEscrito)}
        />
      </EnElMarco>
    </>
  )
}
