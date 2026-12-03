'use client'

import { useEffect, useId, useRef } from 'react'
import { enfocarPrimerError } from '@/shared/lib/formularios'
import { AvisosDelFormulario } from '@/shared/ui/avisos-del-formulario'
import { useCambiosSinGuardar } from '@/shared/ui/cambios-del-panel'
import { PieDelPanel } from '@/shared/ui/pie-del-panel'
import { motivoParaNoCrear } from '../../../entities/proyectos/elegibles'
import type { DondePuedeDestrabar } from '../../../entities/proyectos/errores'
import {
  avisoDeOtraPestana,
  type PestanaDelAlta,
} from '../../../entities/proyectos/pestana-del-alta'
import type { LectorDelLeadDelVehiculo } from '../hooks/use-cliente-del-vehiculo'
import { useElegidosDelAlta, type FuentesDelAlta } from '../hooks/use-elegidos-del-alta'
import { useFormularioDeProyecto, type ElegidoInicial } from '../hooks/use-formulario-de-proyecto'
import { useLeadDelAlta, type LeadDeLaUrl } from '../hooks/use-lead-del-alta'
import { CamposDeProyecto } from './campos-de-proyecto'
import { ElegirCliente } from './elegir/elegir-cliente'
import { ElegirVehiculo } from './elegir/elegir-vehiculo'

export type PropsDelFormularioDeProyecto = {
  abierto: boolean
  alCerrar: () => void
  // El vehículo con que se abrió (`?vehiculo=`), ya resuelto y visible; o el aviso si no se encontró.
  vehiculoInicial: ElegidoInicial | null
  avisoDelVehiculo: string | null
  puedeVerLeads: boolean
  // De dónde salen las listas para elegir: lo compone `src/app`.
  fuentes: FuentesDelAlta
  // Con `leads.ver`: el lead vinculado al vehículo, que se propone en «De un vehículo».
  leerLeadDelVehiculo: LectorDelLeadDelVehiculo | null
  // Con `leads.ver` y `leads.crear`: deja el formulario en la URL y abre el alta del shell. Nulo, sin «Nuevo lead».
  alNuevoLead: (() => void) | null
  // El lead de `?lead=` (el que dejó el alta al guardar) y cómo lo resolvió el servidor.
  leadDelAlta: LeadDeLaUrl
  // Dónde quien mira puede cambiar «Usa repuestos» y configurar el flujo: la salida si el origen del vehículo no deja crear.
  dondePuedeDestrabar: DondePuedeDestrabar
  // La pestaña de `/repuestos` desde la que se abrió y qué hacer con la del proyecto creado (guardarla como la última).
  pestana: PestanaDelAlta
  alCrear: (clave: string) => void
}

// El estado del formulario con el lead que deja el alta, el aviso de cambios sin guardar y el foco en el primer error.
function useFormulario(p: PropsDelFormularioDeProyecto) {
  const formulario = useRef<HTMLFormElement>(null)
  const f = useFormularioDeProyecto({
    vehiculoInicial: p.vehiculoInicial,
    vehiculoQueNoSeVe: p.avisoDelVehiculo !== null,
    abierto: p.abierto,
    puedeVerLeads: p.puedeVerLeads,
    leerLeadDelVehiculo: p.puedeVerLeads ? p.leerLeadDelVehiculo : null,
    dondePuedeDestrabar: p.dondePuedeDestrabar,
    pestana: p.pestana,
    alCrear: p.alCrear,
  })
  // Después del borrador: el lead que deja el alta pisa lo que el borrador repuso.
  const delAlta = useLeadDelAlta({
    lead: p.leadDelAlta,
    puedeVerLeads: p.puedeVerLeads,
    alElegir: f.elegirLead,
  })
  // Con algo escrito, la acción de un aviso que sale de la pantalla pregunta en el pie; descartar tira el borrador.
  useCambiosSinGuardar(f.hayCambios, f.descartarBorrador)
  const hayErrores = Object.keys(f.errores).length > 0
  useEffect(() => {
    if (hayErrores) {
      enfocarPrimerError(formulario.current)
    }
  }, [f.errores, hayErrores])
  return { f, delAlta, formulario }
}

type Estado = ReturnType<typeof useFormulario>
type Elegidos = ReturnType<typeof useElegidosDelAlta>

function Vehiculo({
  p,
  f,
  elegidos,
}: {
  p: PropsDelFormularioDeProyecto
  f: Estado['f']
  elegidos: Elegidos
}) {
  return (
    <ElegirVehiculo
      valor={elegidos.vehiculo}
      detalle={elegidos.detalleDelVehiculo.detalle}
      reintentar={elegidos.detalleDelVehiculo.reintentar}
      vehiculos={elegidos.vehiculos}
      pestana={p.pestana}
      error={f.errores['vehiculoId']}
      disabled={f.enCurso}
      alElegir={(v) => {
        if (v) elegidos.detalleDelVehiculo.recordar(v)
        f.elegirVehiculo(v && { id: v.id, titulo: v.titulo, origenId: v.origenId })
      }}
    />
  )
}

function Cliente({
  p,
  f,
  elegidos,
  delAlta,
}: {
  p: PropsDelFormularioDeProyecto
  f: Estado['f']
  elegidos: Elegidos
  delAlta: Estado['delAlta']
}) {
  return (
    <ElegirCliente
      valor={elegidos.cliente}
      detalle={elegidos.detalleDelLead.detalle}
      reintentar={elegidos.detalleDelLead.reintentar}
      leads={p.fuentes.leads}
      error={f.errores['leadId']}
      disabled={f.enCurso}
      alNuevoLead={p.alNuevoLead}
      alElegir={(lead) => {
        if (lead) elegidos.detalleDelLead.recordar(lead)
        f.elegirLead(lead && { id: lead.id, titulo: lead.nombre })
      }}
      estado={{
        vinculado: f.valores.leadDelVehiculo,
        buscando: f.buscandoElCliente,
        sinTraer: f.clienteSinTraer,
        trayendo: delAlta.trayendo,
        aviso: delAlta.aviso,
      }}
    />
  )
}

// Los campos del alta con sus listas y, al pie, «Crear proyecto», apagado con su motivo hasta que esté lo obligatorio.
export function FormularioDeProyecto(p: PropsDelFormularioDeProyecto) {
  const idFormulario = useId()
  const { f, delAlta, formulario } = useFormulario(p)
  const elegidos = useElegidosDelAlta(f.valores, p.fuentes, p.puedeVerLeads)
  const proyectoDelElegido = elegidos.detalleDelVehiculo.detalle?.proyecto ?? null
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <form
        id={idFormulario}
        ref={formulario}
        noValidate
        className="grid grid-cols-[minmax(0,1fr)] gap-3"
        onSubmit={(evento) => {
          evento.preventDefault()
          void f.enviar()
        }}
      >
        <AvisosDelFormulario
          enLinea={f.enLinea}
          esperandoConexion={f.esperandoConexion}
          enCurso={f.enCurso}
          conflicto={null}
          aviso={f.aviso}
          alReintentar={() => void f.enviar()}
          alRecargar={p.alCerrar}
        />
        <CamposDeProyecto
          valores={f.valores}
          errores={f.errores}
          disabled={f.enCurso}
          puedeVerLeads={p.puedeVerLeads}
          avisoDelVehiculo={p.avisoDelVehiculo}
          avisoDeOtraPestana={avisoDeOtraPestana(p.pestana, f.valores)}
          salidaDelVehiculo={f.salidaDelVehiculo}
          escribir={f.escribir}
          elegirOrigen={f.elegirOrigen}
          vehiculo={<Vehiculo p={p} f={f} elegidos={elegidos} />}
          cliente={<Cliente p={p} f={f} elegidos={elegidos} delAlta={delAlta} />}
        />
      </form>
      <PieDelPanel
        idFormulario={idFormulario}
        enCurso={f.enCurso}
        alCancelar={p.alCerrar}
        etiquetaDeGuardar="Crear proyecto"
        motivo={motivoParaNoCrear(f.valores, proyectoDelElegido)}
      />
    </div>
  )
}
