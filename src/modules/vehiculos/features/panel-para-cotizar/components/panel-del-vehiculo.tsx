'use client'

import { useState, type ComponentProps, type ReactNode } from 'react'
import { useAtajo } from '@/shared/ui/atajos'
import { Drawer } from '@/shared/ui/drawer'
import { PestanasConDesborde } from '@/shared/ui/pestanas-con-desborde'
import type { ParaElegirConLector } from '../../../entities/dato-para-elegir'
import {
  desdeDelCierre,
  listaDelPanel,
  type VehiculoElegido,
} from '../../../entities/panel-para-cotizar'
import type { AltaDelPanel } from '../alta-del-panel'
import { useCrearDesdeElBuscador } from '../hooks/use-crear-desde-el-buscador'
import { useElegirVehiculo } from '../hooks/use-elegir-vehiculo'
import { useListaDelPanel } from '../hooks/use-lista-del-panel'
import type { PedidoDeAlta } from '../hooks/use-modal-del-alta'
import { BuscadorDelPanel } from './buscador-del-panel'
import { ElegidoDelPanel } from './elegido-del-panel'
import { ListaDelPanel } from './lista-del-panel'

type Props = {
  abierto: boolean
  alCerrar: () => void
  origenId: string
  esSubasta: boolean
  elegido: VehiculoElegido | null
  // Para dar de alta desde el panel («+», «Traer»); null = quien mira no puede crear vehículos en el origen.
  alta: AltaDelPanel | null
  // Abre el modal del alta con lo buscado; sin él, el panel sólo busca y elige.
  alCrear?: ((pedido: PedidoDeAlta) => void) | null
  claveDeLaUrl: string
  // El historial del elegido (lo arma la página; `vehiculos` no conoce `cotizaciones`): va dentro de «Elegido», debajo de su título. Sin elegido no se dibuja.
  historial?: ReactNode
  focoAlCerrar?: ComponentProps<typeof Drawer>['focoAlCerrar']
  // El dato del elegido que se elige entre las filas de una tabla de la hoja (4.14-2c3); null = ninguno.
  paraElegir?: ParaElegirConLector | null
  // Lo que va arriba, antes del buscador (el campo del título de la cotización, que llena `src/app`); null = nada.
  arriba?: ReactNode
  // Sólo lo de arriba y el elegido en sólo lectura, sin buscar, listas, «Quitar» ni dato: quien no ve los vehículos del origen o una final que se puede guardar. No lee
  // ninguna lista.
  soloElegido?: boolean
  // Buscar y elegir como siempre, sin «Quitar»: una preventa guardada cambia de vehículo pero no se queda sin él.
  sinQuitar?: boolean
  // Con `soloElegido`, por qué no se elige otro (bajo lo de arriba); null = nada.
  motivo?: string | null
}

// El panel del vehículo de la hoja de cotizar (`?panel=vehiculo`): el elegido arriba y, en pestañas, los vehículos del origen por
// «Últ. cotización» o «Cierre subasta», por cursor. Elegir o quitar escribe el vehículo de la hoja y cierra el panel (`useElegirVehiculo`).
// Mientras está abierto, Ctrl+S no guarda la hoja que quedó detrás.
export function PanelDelVehiculo(props: Props) {
  const {
    abierto,
    alCerrar,
    origenId,
    esSubasta,
    elegido,
    alta,
    alCrear = null,
    claveDeLaUrl,
    historial,
    focoAlCerrar,
    paraElegir = null,
    arriba = null,
    soloElegido = false,
    sinQuitar = false,
    motivo = null,
  } = props
  // El último registro responde: el de la hoja queda tapado mientras el panel está abierto.
  useAtajo('guardar', () => undefined, abierto)
  const ir = useElegirVehiculo(claveDeLaUrl)
  return (
    <Drawer abierto={abierto} alCerrar={alCerrar} titulo="Vehículo" focoAlCerrar={focoAlCerrar}>
      {!abierto ? null : soloElegido ? (
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
          {arriba}
          {motivo === null ? null : (
            <p className="text-(length:--text-sm) text-(--color-ink-soft)">{motivo}</p>
          )}
          {elegido ? (
            <ElegidoDelPanel
              elegido={elegido}
              historial={historial}
              paraElegir={null}
              alGuardado={() => undefined}
            />
          ) : null}
        </div>
      ) : (
        <ContenidoDelPanel
          origenId={origenId}
          esSubasta={esSubasta}
          elegido={elegido}
          alta={alta}
          alCrear={alCrear}
          historial={historial}
          paraElegir={paraElegir}
          alElegir={ir}
          arriba={arriba}
          sinQuitar={sinQuitar}
        />
      )}
    </Drawer>
  )
}

const PESTANAS = [
  { clave: 'ultima', titulo: 'Últ. cotización' },
  { clave: 'cierre', titulo: 'Cierre subasta' },
] as const

// Lo que va sobre la lista: «Resultados» al buscar; en subasta, las dos pestañas; si no, «Últ. cotización».
function TituloDeLaLista({
  lista,
  esSubasta,
  pestana,
  alElegir,
}: {
  lista: string
  esSubasta: boolean
  pestana: string
  alElegir: (clave: string) => void
}) {
  if (lista === 'busqueda') {
    return <h3 className="text-(length:--text-sm) font-medium text-(--color-ink)">Resultados</h3>
  }
  return esSubasta ? (
    // Al 200 % en el celular no entran las dos: la barra se desplaza dentro de su ancho y dice por dónde sigue.
    <PestanasConDesborde pestanas={PESTANAS} valor={pestana} alElegir={alElegir} />
  ) : (
    <h3 className="text-(length:--text-sm) font-medium text-(--color-ink)">Últ. cotización</h3>
  )
}

// Se monta en cada apertura: el borde de «Cierre subasta» se toma al abrir y queda fijo mientras el panel está abierto.
function ContenidoDelPanel(props: {
  origenId: string
  esSubasta: boolean
  elegido: VehiculoElegido | null
  alta: AltaDelPanel | null
  alCrear: ((pedido: PedidoDeAlta) => void) | null
  historial: ReactNode
  paraElegir: ParaElegirConLector | null
  alElegir: (id: string | null) => void
  arriba: ReactNode
  sinQuitar: boolean
}) {
  const { origenId, esSubasta, elegido, alta, historial, paraElegir, alElegir, arriba, sinQuitar } =
    props
  const { alCrear } = props
  const [desde] = useState(() => desdeDelCierre(new Date()))
  const { lista, pestana, texto, leido, leida, cambiarLista, cambiarTexto, irA, reintentar } =
    useListaDelPanel({ origenId, esSubasta, desde })
  const crear = useCrearDesdeElBuscador({ alta, esSubasta, texto, leido, leida, alCrear })
  return (
    // Una sola columna que no crece con lo de adentro: al 200 % en el celular, las pestañas no ensanchan las tarjetas.
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
      {arriba}
      <BuscadorDelPanel
        textoDeUrl={texto}
        aviso={leido.aviso ?? crear.avisoDelEnlace}
        alCambiar={cambiarTexto}
        crear={crear.crear}
        conTraer={crear.conTraer}
        etiquetaDeTraer={crear.etiquetaDeTraer}
        alTraer={crear.traerDe}
      />
      {elegido ? (
        <ElegidoDelPanel
          elegido={elegido}
          historial={historial}
          alQuitar={
            sinQuitar
              ? undefined
              : () => {
                  alElegir(null)
                }
          }
          paraElegir={paraElegir}
          // Guardado el dato, lo mismo que elegir este vehículo: la hoja se vuelve a abrir con él.
          alGuardado={() => {
            alElegir(elegido.id)
          }}
        />
      ) : null}
      <TituloDeLaLista
        lista={lista}
        esSubasta={esSubasta}
        pestana={pestana}
        alElegir={(clave) => {
          cambiarLista(listaDelPanel(clave, true))
        }}
      />
      <ListaDelPanel
        lista={lista}
        texto={leido.busqueda ?? ''}
        leida={leida}
        elegidoId={elegido?.id ?? null}
        alElegir={alElegir}
        alIr={irA}
        alReintentar={reintentar}
      />
    </div>
  )
}
