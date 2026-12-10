'use client'

import { useEffect, useId, useState } from 'react'
import { fallo, type Resultado } from '@/shared/lib/errores'
import { leerCursor, type Pagina } from '@/shared/lib/paginacion'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { leerListaDelPanel } from '../../../composicion.client'
import { desdeDelCierre, type VehiculoDelPanel } from '../../../entities/panel-para-cotizar'
import { leerTextoDelPanel } from '../../../entities/texto-del-panel'
import { PAUSA_AL_TIPEAR_MS } from '../claves'
import type { ListaLeida } from '../hooks/use-lista-del-panel'
import { ListaDelPanel } from './lista-del-panel'

type Props = {
  origenId: string
  // «Vehículo para la final»: qué se va a hacer con él.
  etiqueta: string
  alElegir: (vehiculo: { id: string; nombre: string }) => void
}

// La lectura que toca al texto y a la página, con su estado local: dentro de un diálogo no se escribe en la URL (sus claves son las del panel de la hoja).
function useListaEnLinea(origenId: string) {
  const [texto, setTexto] = useState('')
  const [pedido, setPedido] = useState({ busqueda: '', cursor: '', intento: 0 })
  const [desde] = useState(() => desdeDelCierre(new Date()))
  const [respuesta, setRespuesta] = useState<{
    pedido: typeof pedido
    resultado: Resultado<Pagina<VehiculoDelPanel>>
  } | null>(null)
  const leido = leerTextoDelPanel(texto)
  const busqueda = leido.busqueda ?? ''

  useEffect(() => {
    const pausa = setTimeout(() => {
      setPedido((antes) =>
        antes.busqueda === busqueda ? antes : { ...antes, busqueda, cursor: '' },
      )
    }, PAUSA_AL_TIPEAR_MS)
    return () => {
      clearTimeout(pausa)
    }
  }, [busqueda])

  useEffect(() => {
    let vigente = true
    leerListaDelPanel({
      origenId,
      lista: pedido.busqueda === '' ? 'ultima' : 'busqueda',
      desde,
      cursor: leerCursor(pedido.cursor),
      texto: pedido.busqueda === '' ? undefined : pedido.busqueda,
    })
      .catch(() => fallo('inesperado', 'No se pudieron cargar los vehículos.'))
      .then((resultado) => {
        if (vigente) {
          setRespuesta({ pedido, resultado })
        }
      })
      .catch(() => undefined)
    return () => {
      vigente = false
    }
  }, [origenId, desde, pedido])

  const leida: ListaLeida =
    respuesta?.pedido !== pedido
      ? { estado: 'cargando' }
      : respuesta.resultado.ok
        ? { estado: 'lista', pagina: respuesta.resultado.data }
        : { estado: 'error', error: respuesta.resultado.error }

  return {
    texto,
    setTexto,
    aviso: leido.aviso,
    busqueda: pedido.busqueda,
    leida,
    irA: (cursor: string) => {
      setPedido((antes) => ({ ...antes, cursor }))
    },
    reintentar: () => {
      setPedido((antes) => ({ ...antes, intento: antes.intento + 1 }))
    },
  }
}

// El buscador de un vehículo del origen dentro de un diálogo (el panel del vehículo sin su drawer): los de la última cotización y, al escribir, la búsqueda por
// título, VIN o lote. Elegir actúa al instante.
export function ElegirVehiculoEnLinea({ origenId, etiqueta, alElegir }: Props) {
  const id = useId()
  const { texto, setTexto, aviso, busqueda, leida, irA, reintentar } = useListaEnLinea(origenId)
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2">
      <Label htmlFor={id}>{etiqueta}</Label>
      <Input
        id={id}
        type="search"
        autoComplete="off"
        placeholder="Título, VIN o lote"
        value={texto}
        className="h-11 md:h-9"
        onChange={(evento) => {
          setTexto(evento.target.value)
        }}
      />
      {aviso === null ? null : (
        <p className="text-(length:--text-sm) text-(--color-ink-soft)">{aviso}</p>
      )}
      <div className="max-h-56 overflow-y-auto">
        <ListaDelPanel
          lista={busqueda === '' ? 'ultima' : 'busqueda'}
          texto={busqueda}
          leida={leida}
          elegidoId={null}
          alElegir={(vehiculoId) => {
            const fila =
              leida.estado === 'lista'
                ? leida.pagina.filas.find((una) => una.id === vehiculoId)
                : undefined
            alElegir({ id: vehiculoId, nombre: fila?.titulo ?? 'Vehículo' })
          }}
          alIr={irA}
          alReintentar={reintentar}
        />
      </div>
    </div>
  )
}
