'use client'

import {
  leerTextoDelPanel,
  queSePuedeTraer,
  type ContextoDeTraer,
  type TextoDelPanel,
} from '../../../entities/texto-del-panel'
import type { AltaDelPanel } from '../alta-del-panel'
import type { ListaLeida } from './use-lista-del-panel'
import type { PedidoDeAlta } from './use-modal-del-alta'

type Opciones = {
  alta: AltaDelPanel | null
  esSubasta: boolean
  // Lo que dice `?buscar=`, lo que se entiende de eso y lo que devolvió la búsqueda.
  texto: string
  leido: TextoDelPanel
  leida: ListaLeida
  // Abre el alta; null = desde este panel no se crea.
  alCrear: ((pedido: PedidoDeAlta) => void) | null
}

// Lo que el buscador del panel del vehículo ofrece crear: «+» abre el alta con lo tipeado puesto, y «Traer» (o Enter) la abre consultando la
// subasta.
export function useCrearDesdeElBuscador(opciones: Opciones) {
  const { alta, esSubasta, texto, leido, leida, alCrear } = opciones
  const contexto: ContextoDeTraer = {
    puedeCargar: alta !== null,
    esSubasta,
    apibaraActiva: alta?.apibara.activa ?? false,
  }
  const delTexto = queSePuedeTraer(leido.traer, contexto)
  // Enter trae un enlace; un VIN o un lote, sólo si su búsqueda ya volvió vacía: las repetidas se marcan después de consultar a apibara y cada
  // consulta gasta cuota. El botón «Traer» sigue ahí para quien lo quiera igual. Lo tipeado va adelante de la URL: se lee de nuevo.
  function traerDe(tipeado: string, porEnter: boolean) {
    const ahora = leerTextoDelPanel(tipeado).traer
    if (!queSePuedeTraer(ahora, contexto).puede) {
      return
    }
    const sinCoincidencias =
      tipeado.trim() === texto.trim() && leida.estado === 'lista' && leida.pagina.filas.length === 0
    if (!porEnter || ahora?.tipo === 'enlace' || sinCoincidencias) {
      alCrear?.({ texto: tipeado, traer: true })
    }
  }
  return {
    // Lo que el buscador muestra: el aviso de un enlace que no se puede traer, el botón y si el campo ofrece traer.
    avisoDelEnlace: delTexto.aviso,
    etiquetaDeTraer: delTexto.etiqueta,
    conTraer: contexto.puedeCargar && contexto.esSubasta && contexto.apibaraActiva,
    traerDe,
    // El «+» («Crear vehículo»); null = no se dibuja.
    crear:
      alta === null || alCrear === null
        ? null
        : {
            etiqueta: `Crear ${alta.origen.sustantivo}`,
            abrir: (tipeado: string) => {
              alCrear({ texto: tipeado, traer: false })
            },
          },
  }
}
