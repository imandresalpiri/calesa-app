'use client'

import { useMemo, type ComponentType } from 'react'
import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { useUltimo } from '@/shared/ui/use-ultimo'
import { caminoQueSigue } from '../../../entities/mover/camino-que-sigue'
import {
  contenidoDelModal,
  DIALOGO_MOVER,
  DIALOGO_QUE_FALTA,
  dialogoPedido,
  type ContenidoDelModal,
} from '../../../entities/mover/dialogo-de-que-falta'
import { queMostrarDeLaFase } from '../../../entities/mover/fase-vista'
import { listaDeDestinos } from '../../../entities/mover/ganada'
import { pasoSinAcciones } from '../../../entities/mover/paso-del-item'
import type { UnidadAbierta } from '../../../entities/nucleo/unidad'
import { useDestinoInicialDelMover } from '../../nucleo/destino-inicial'
import type { QueFalta as Leido } from '../actions/leer-que-falta'
import { useAbrirSolo, type LoQueSeAbreSolo } from '../hooks/use-abrir-solo'
import { useBorradorDeMover } from '../hooks/use-borrador-de-mover'
import { useDialogoDeQueFalta, type DialogoPorUrl } from '../hooks/use-dialogo-de-que-falta'
import { useModoGanada } from '../hooks/use-modo-ganada'
import type { useParaMover } from '../hooks/use-para-mover'
import type { useCadenaDeLaPagina } from './cadena/proveedor-de-la-cadena'
import { ModalDeQueFaltaDiferido } from './diferidos-de-que-falta'
import { ListaDeDestinos, type ListaDeQueFalta, type PropsDeLaLista } from './lista-de-destinos'
import { PedirloDeQueFalta } from './pedirlo-de-que-falta'
import { renglonDe } from './renglon-de'

type Cadena = ReturnType<typeof useCadenaDeLaPagina>

type Props = {
  unidad: UnidadAbierta
  paraMover: ReturnType<typeof useParaMover>
  // Nula fuera de la página de la unidad.
  cadena: Cadena
  // Cómo se dibuja lo que está a la vista: la lista de destinos de un vehículo o el renglón «Paso» de un ítem.
  Lista?: ComponentType<PropsDeLaLista>
}

// Lo que el modal muestra, según la URL y la fase que se toca en la cadena. El mismo objeto mientras nada de eso cambia (se conserva mientras el modal se va).
function useContenidoDelModal(url: DialogoPorUrl, cadena: Cadena, dato: Leido | null) {
  const nodos = cadena?.cadena.nodos
  const tipo = url.pedido?.tipo ?? null
  const destino = url.pedido?.destino ?? null
  const { faseVista } = url
  return useMemo<ContenidoDelModal | null>(
    () =>
      contenidoDelModal(
        dialogoPedido(tipo, destino),
        nodos
          ? queMostrarDeLaFase(faseVista, nodos, dato?.destinos.map((d) => d.faseId) ?? [])
          : { tipo: 'actual' },
        dato !== null,
      ),
    [tipo, destino, faseVista, nodos, dato],
  )
}

// El modal que se abre sin tocar nada: la primera fase de «La ganamos» o, fuera de ese modo, el destino que pidió el botón del siguiente (`?destino=` de un ítem), si está
// entre los leídos: los requisitos, o mover si ya está listo.
function loQueSeAbreSolo(
  unidadId: string,
  lista: ListaDeQueFalta | null,
  puedeMover: boolean,
  pedidoAlEntrar: string | null,
): LoQueSeAbreSolo | null {
  if (lista === null) return null
  const faseId = lista.vista.abiertoPorDefecto ?? (lista.modo === null ? pedidoAlEntrar : null)
  const destino = lista.vista.destinos.find((d) => d.faseId === faseId)
  if (!destino) return null
  const listo = renglonDe(destino, puedeMover).boton === 'mover'
  return {
    clave: `${unidadId}:${destino.faseId}`,
    tipo: listo ? DIALOGO_MOVER : DIALOGO_QUE_FALTA,
    destino: destino.faseId,
  }
}

function listaDe(unidad: UnidadAbierta, dato: Leido, ganadaEnLaUrl: boolean): ListaDeQueFalta {
  return listaDeDestinos<Leido['destinos'][number]>({
    esVehiculo: unidad.tipo === 'vehiculo',
    ganadaEnLaUrl,
    situacion: unidad.situacion,
    faseActualId: dato.faseActualId,
    destinos: dato.destinos,
    puedeMover: dato.puedeMover,
  })
}

// «Pedirlo» necesita las acciones de la lectura y las de las fases de la cadena que se miraron.
function usePedibles(dato: Leido | null, cadena: Cadena) {
  const porFase = cadena?.requisitosLeidos.porFase
  return useMemo(
    () =>
      Object.assign(
        {},
        ...Object.values(porFase ?? {}).map((fase) => fase?.acciones),
        dato?.acciones,
      ) as Leido['acciones'],
    [dato, porFase],
  )
}

// La lista de la lectura (en «La ganamos», `?ganada=si`, sólo un vehículo: las fases que no son la subasta), el borrador con que se mueve y el modal de la URL, que a veces
// se abre solo.
function useEstadoDeQueFalta(unidad: UnidadAbierta, dato: Leido | null, quieto: boolean) {
  const modoGanada = useModoGanada()
  const lista = dato ? listaDe(unidad, dato, modoGanada.activo) : null
  const borrador = useBorradorDeMover(lista?.vista.anotaGanada ? modoGanada : null)
  const url = useDialogoDeQueFalta(unidad.tipo)
  const alEntrar = useDestinoInicialDelMover()
  useAbrirSolo(
    loQueSeAbreSolo(
      unidad.id,
      quieto ? null : lista,
      dato?.puedeMover ?? false,
      alEntrar !== null && alEntrar === url.destino ? alEntrar : null,
    ),
    url.pedido !== null || url.faseVista !== null,
    (tipo, destino) => {
      void url.reemplazar(tipo, destino)
    },
  )
  return { modoGanada, lista, borrador, url }
}

// Un ítem en su fase final o de un proyecto cerrado: su paso no ofrece nada.
function estaQuieto({ delPaso }: UnidadAbierta): boolean {
  return delPaso !== undefined && pasoSinAcciones(delPaso) !== null
}

// «Qué falta» con su lectura: los renglones a la vista y, en la URL, el modal con lo demás. Quieto, el modal no abre, ni siquiera por URL.
export function QueFalta({ unidad, paraMover, cadena, Lista = ListaDeDestinos }: Props) {
  const dato = paraMover.lectura.tipo === 'listo' ? paraMover.lectura.dato : null
  const quieto = estaQuieto(unidad)
  const { modoGanada, lista, borrador, url } = useEstadoDeQueFalta(unidad, dato, quieto)
  const contenido = useContenidoDelModal(url, cadena, dato)
  const abierto = contenido !== null && !url.apartado && !quieto
  const montado = useAbiertoAlgunaVez(abierto)
  const ultimo = useUltimo(contenido)
  const pedibles = usePedibles(dato, cadena)
  return (
    <>
      <Lista
        unidad={unidad}
        paraMover={paraMover}
        lista={lista}
        camino={cadena ? caminoQueSigue(cadena.cadena.nodos) : null}
        alElegir={(tipo, faseId) => {
          borrador.quitarConflicto()
          url.abrir(tipo, faseId)
        }}
        alGanar={modoGanada.activar}
      />
      {montado && ultimo ? (
        <ModalDeQueFaltaDiferido
          abierto={abierto}
          contenido={ultimo}
          unidad={unidad}
          paraMover={paraMover}
          lista={lista}
          borrador={borrador}
          url={url}
          leidos={cadena?.requisitosLeidos ?? null}
        />
      ) : null}
      {dato && unidad.tipo === 'vehiculo' ? (
        <PedirloDeQueFalta vehiculoId={unidad.id} acciones={pedibles} />
      ) : null}
    </>
  )
}
