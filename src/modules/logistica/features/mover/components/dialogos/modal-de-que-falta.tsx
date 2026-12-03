'use client'

import { useRef } from 'react'
import { Button } from '@/shared/ui/button'
import { ConfirmarDescarte } from '@/shared/ui/confirmar-descarte'
import { Modal } from '@/shared/ui/modal'
import { useCierreConCambios } from '@/shared/ui/use-cierre-con-cambios'
import { useUltimo } from '@/shared/ui/use-ultimo'
import {
  DIALOGO_MOVER,
  type ContenidoDelModal,
} from '../../../../entities/mover/dialogo-de-que-falta'
import {
  DESTINO_QUE_YA_NO_ESTA,
  TITULO_SIN_DESTINO,
  tituloDeLaFasePasada,
  tituloDeQueFalta,
} from '../../../../entities/mover/renglon-de-destino'
import type { UnidadAbierta } from '../../../../entities/nucleo/unidad'
import {
  useAccionesDeQueFalta,
  type AccionesDeQueFalta,
} from '../../hooks/use-acciones-de-que-falta'
import type { BorradorDeMover } from '../../hooks/use-borrador-de-mover'
import type { DialogoPorUrl } from '../../hooks/use-dialogo-de-que-falta'
import { useMoverLaUnidad } from '../../hooks/use-mover-la-unidad'
import type { useParaMover } from '../../hooks/use-para-mover'
import { PasadaDeLaFase } from '../cadena/pasada-de-la-fase'
import type { RequisitosLeidos } from '../cadena/proveedor-de-la-cadena'
import { EstadoDeLaLectura } from '../estado-de-la-lectura'
import { LineaDeEstado } from '../linea-de-estado'
import type { ListaDeQueFalta } from '../lista-de-destinos'
import { partesDeMover, partesDeQueFalta, type PartesDelModal } from './partes-del-destino'
import { RequisitosDeUnaFase } from './requisitos-de-una-fase'

type Props = {
  abierto: boolean
  contenido: ContenidoDelModal
  unidad: UnidadAbierta
  paraMover: ReturnType<typeof useParaMover>
  // Nula mientras la lectura no está.
  lista: ListaDeQueFalta | null
  borrador: BorradorDeMover
  url: DialogoPorUrl
  // Los requisitos de las fases de la cadena que no son destino (sólo en la página de la unidad).
  leidos: RequisitosLeidos | null
}

const TITULO_DE_LA_UNIDAD = '[data-slot="panel-de-la-unidad"] h2'

// El destino que el modal muestra, buscado en la última lectura. Tras un conflicto, el que se estaba moviendo se conserva a la vista (con su aviso) aunque ya no esté.
function useDestinoDelModal({ contenido, lista, borrador }: Props) {
  const faseId = contenido.tipo === 'destino' ? contenido.destino : null
  const leido = lista?.vista.destinos.find((d) => d.faseId === faseId) ?? null
  const ultimo = useUltimo(leido)
  if (leido) return leido
  return borrador.conflicto && ultimo?.faseId === faseId ? ultimo : null
}

// El estado del modal: el destino, el mover, cerrar (que pregunta si hay una nota escrita) y las acciones de los requisitos.
function useModalDeQueFalta(props: Props) {
  const { abierto, contenido, unidad, paraMover, borrador, url } = props
  const dato = paraMover.lectura.tipo === 'listo' ? paraMover.lectura.dato : null
  const destino = useDestinoDelModal(props)
  const esMover = contenido.tipo === 'destino' && contenido.vista === DIALOGO_MOVER
  const movido = useRef(false)
  const mover = useMoverLaUnidad({
    unidad,
    destino: esMover ? destino : null,
    puedeMover: dato?.puedeMover ?? false,
    borrador,
    releer: paraMover.releer,
    alMover: () => {
      movido.current = true
      return url.cerrar()
    },
  })
  const cerrar = () => {
    mover.olvidar()
    borrador.quitarConflicto()
    void url.cerrar()
  }
  const cierre = useCierreConCambios({
    hayCambios: esMover && destino !== null && borrador.nota.trim() !== '',
    alCerrar: cerrar,
    alDescartar: () => {
      borrador.escribir('')
    },
    abierto,
  })
  const base = useAccionesDeQueFalta(unidad, dato?.acciones ?? {})
  // El panel de un pago ocupa `?panel=`: el modal vuelve cuando se cierra.
  const antesDeHacer: AccionesDeQueFalta['hacer'] = (accion) => {
    if (accion.tipo === 'registrar-pago') url.volverAlSalir()
  }
  const acciones: AccionesDeQueFalta = {
    ...base,
    hacer: (accion, requisitoId) => {
      antesDeHacer(accion, requisitoId)
      base.hacer(accion, requisitoId)
    },
  }
  // A dónde vuelve el foco: apartado, lo tiene lo que quedó encima; tras mover, el renglón ya no está y va al título de la unidad.
  const focoAlCerrar = () => {
    if (url.apartado) return false
    if (!movido.current) return true
    movido.current = false
    return document.querySelector<HTMLElement>(TITULO_DE_LA_UNIDAD) ?? true
  }
  return { dato, destino, mover, cierre, acciones, antesDeHacer, focoAlCerrar }
}

type Estado = ReturnType<typeof useModalDeQueFalta>

function partesDelContenido(props: Props, estado: Estado): PartesDelModal {
  const { contenido, unidad, paraMover, borrador, url, leidos } = props
  const { dato, destino, mover, cierre, acciones, antesDeHacer } = estado
  const pieDeCerrar = (
    <Button type="button" variant="ghost" onClick={cierre.intentarCerrar}>
      Cerrar
    </Button>
  )
  const sinLectura =
    paraMover.lectura.tipo === 'listo' ? null : (
      <EstadoDeLaLectura lectura={paraMover.lectura} reintentar={paraMover.reintentar} />
    )
  switch (contenido.tipo) {
    case 'sin_saber':
      return { titulo: tituloDeQueFalta(contenido.nombre), cuerpo: sinLectura, pie: pieDeCerrar }
    case 'pasada':
      return {
        titulo: tituloDeLaFasePasada(contenido.nodo.nombre),
        cuerpo: <PasadaDeLaFase nodo={contenido.nodo} />,
        pie: pieDeCerrar,
      }
    case 'indirecta':
      return {
        titulo: tituloDeQueFalta(contenido.nodo.nombre),
        cuerpo: leidos ? (
          <RequisitosDeUnaFase
            key={contenido.nodo.faseId}
            unidad={unidad}
            nodo={contenido.nodo}
            primero={contenido.primero}
            leidos={leidos}
            delModal={{ idSinConexion: acciones.idSinConexion, antesDeHacer }}
          />
        ) : null,
        pie: pieDeCerrar,
      }
    case 'destino': {
      if (dato === null) return { titulo: TITULO_SIN_DESTINO, cuerpo: sinLectura, pie: pieDeCerrar }
      if (destino === null) {
        const cuerpo = <p className="text-(length:--text-sm)">{DESTINO_QUE_YA_NO_ESTA}</p>
        return { titulo: TITULO_SIN_DESTINO, cuerpo, pie: pieDeCerrar }
      }
      if (contenido.vista === DIALOGO_MOVER) {
        const alCancelar = cierre.intentarCerrar
        return partesDeMover({ unidad, destino, borrador, mover, acciones, alCancelar })
      }
      return partesDeQueFalta({
        unidad,
        destino,
        puedeMover: dato.puedeMover,
        acciones,
        releer: paraMover.releer,
        alCerrar: cierre.intentarCerrar,
        alMover: () => {
          void url.reemplazar(DIALOGO_MOVER, destino.faseId)
        },
      })
    }
  }
}

// El modal de «Qué falta» (uno solo, que cambia lo que muestra; nunca uno sobre otro): los requisitos de un destino, mover, o una fase de la cadena. Vive en la URL; con otra
// capa encima (el drawer de una tarjeta, «Pedirlo», un pago) se aparta y vuelve al cerrarse esa, con lo releído.
export function ModalDeQueFalta(props: Props) {
  const estado = useModalDeQueFalta(props)
  const { cierre, mover, acciones } = estado
  const { titulo, cuerpo, pie } = partesDelContenido(props, estado)
  return (
    <Modal
      abierto={props.abierto}
      alCerrar={cierre.intentarCerrar}
      titulo={titulo}
      ancho="amplio"
      completoEnCelular
      bloqueado={mover.enCurso}
      focoAlCerrar={estado.focoAlCerrar}
      pie={
        cierre.confirmando ? (
          <ConfirmarDescarte alSeguir={cierre.seguir} alDescartar={cierre.descartar} />
        ) : (
          pie
        )
      }
    >
      <div className="grid min-w-0 gap-3" data-modal-de-que-falta>
        <LineaDeEstado
          id={acciones.idSinConexion}
          enLinea={acciones.enLinea}
          actualizando={props.paraMover.actualizando}
        />
        {cuerpo}
      </div>
    </Modal>
  )
}
