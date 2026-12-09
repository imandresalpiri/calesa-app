'use client'

import { useRef, type ReactNode, type RefObject } from 'react'
import { CLAVE_DE_CURSOR } from '@/shared/lib/filtros'
import { Button } from '@/shared/ui/button'
import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import type { ParaElegirConLector } from '../../../entities/dato-para-elegir'
import type { VehiculoElegido } from '../../../entities/panel-para-cotizar'
import type { AltaDelPanel } from '../alta-del-panel'
import { CLAVE_DE_BUSQUEDA, CLAVE_DE_LISTA, PANEL_DEL_VEHICULO } from '../claves'
import { useModalDelAlta } from '../hooks/use-modal-del-alta'
import { CAJA_DE_LA_TARJETA, CLASE_DE_LA_BARRA } from './clases-de-la-tarjeta'
import { ContenidoDeLaBarra, SIN_VER } from './contenido-de-la-barra'
import { AltaAlCotizarDiferida, PanelDelVehiculoDiferido } from './diferidos'

// Qué deja hacer la barra: `elegir` (la hoja nueva: buscar, elegir, quitar), `cambiar` (lo mismo sin «Quitar»: una preventa guardada, que no se queda sin vehículo),
// `ver_elegido` (el panel abre con lo de arriba y el elegido en sólo lectura: una final que se puede guardar) o `solo_mostrar` (la barra no es un botón y no hay panel:
// quien sólo ve una guardada).
export type ModoDeLaBarra = 'elegir' | 'cambiar' | 'ver_elegido' | 'solo_mostrar'

type Props = {
  origenId: string
  // «Cierre subasta» sólo en un origen de subasta.
  esSubasta: boolean
  // El de la hoja; null = la hoja no tiene vehículo (o lo soltó: la hoja dice por qué).
  elegido: VehiculoElegido | null
  // Para dar de alta desde el panel (4.14-2c1): lo arma la página sólo si quien mira puede crear vehículos en el origen; null = el panel sólo busca y elige.
  alta: AltaDelPanel | null
  // `vehiculos.ver` del origen (lo decide la página con `puede()`); lo que protege es la base.
  puedeVer: boolean
  // La clave de la URL donde la hoja lleva su vehículo: este módulo no la conoce.
  claveDeLaUrl: string
  // El «n» de «Cotizado (n)» («2», «20+»): cuántas cotizaciones del elegido ve quien mira, leído y escrito por la página al abrir la hoja (4.14-2b); null = no hay insignia.
  // Va como texto y no como `ConteoAcotado`: esta barra va en la carga en frío de la hoja y no importa `conteoCorto`. Sólo la insignia: no se mueve al guardar.
  cotizado: string | null
  // El historial del elegido, armado por la página (`src/app`): `vehiculos` no conoce `cotizaciones`. Va dentro del panel, en la región «Elegido».
  historial: ReactNode
  // El dato del elegido que se elige entre las filas de una tabla de la hoja (4.14-2c3), con su lector: lo arma `src/app` (`vehiculos` no conoce `cotizaciones`). null = ninguno.
  paraElegir?: ParaElegirConLector | null
  // El rol no puede guardar sin vehículo en este origen (`cotizaciones.crear.sin_vehiculo`): sin vehículo elegido, la barra dice «Obligatorio».
  obligatorio?: boolean
  // El título de lo que se cotiza, ya resuelto por `src/app` (el de la cotización, T307): la barra lo dibuja grande y el vehículo debajo; null = todavía no hay.
  // Sin la prop, la barra nombra sólo el vehículo.
  titulo?: string | null
  // Lo que va arriba del panel, antes del buscador (el campo del título, que llena `src/app`). Con él, quien no ve los vehículos del origen abre igual el panel, sólo con esto.
  arribaDelPanel?: ReactNode
  modo?: ModoDeLaBarra
  // Lo que dice sin vehículo elegido: «Selecciona o crea un vehículo» al elegir (sin permiso para crear, «Selecciona un vehículo»); en una guardada, «Sin vehículo», o nada si tiene uno que quien mira no ve.
  textoSinVehiculo?: string | null
  // Por qué el panel de `ver_elegido` no deja elegir otro (lo escribe `src/app`: «Una cotización final no cambia de vehículo.»); va bajo lo de arriba. null = nada.
  motivoSinCambiar?: string | null
  // Un aviso sobre el vehículo pedido, bajo la barra, con «Elegir otro vehículo» que abre el panel (lo escribe `src/app`: «No se puede usar ese vehículo.»). null = nada.
  avisoDelElegido?: string | null
  // El botón de los avisos del vehículo, a la derecha de la barra y dentro de su caja de alto fijo (lo arma `src/app` cuando llegan). null = nada.
  avisos?: ReactNode
}

// Lo opcional, con su valor por omisión.
function opcionesDe(props: Props) {
  return {
    paraElegir: props.paraElegir ?? null,
    modo: props.modo ?? 'elegir',
    arriba: props.arribaDelPanel ?? null,
    motivo: props.motivoSinCambiar ?? null,
    aviso: props.avisoDelElegido ?? null,
    avisos: props.avisos ?? null,
  }
}

// El aviso de bajo la barra y su salida: abrir el panel para elegir otro. En el celular el botón va a lo ancho, a 44 px.
function AvisoDelElegido({ texto, alElegir }: { texto: string; alElegir: () => void }) {
  return (
    <div className="mt-2 grid min-w-0 gap-2 md:flex md:items-center md:gap-3">
      <p
        role="alert"
        className="min-w-0 text-(length:--text-sm) font-medium text-(--color-peligro-ink)"
      >
        {texto}
      </p>
      <Button
        type="button"
        variant="outline"
        className="h-11 w-full md:h-9 md:w-auto"
        onClick={alElegir}
      >
        Elegir otro vehículo
      </Button>
    </div>
  )
}

// El panel y el modal del alta que sale de él (`?panel=nuevo-vehiculo`). El panel se cierra al abrir el modal; una URL que pide el alta a quien
// desde esta hoja no puede darla abre el panel.
function usePanelYAlta({ alta, puedeVer, modo = 'elegir' }: Props) {
  const puedeCrear = alta !== null && puedeVer && (modo === 'elegir' || modo === 'cambiar')
  const panel = usePanelPorUrl(PANEL_DEL_VEHICULO, [
    CLAVE_DE_LISTA,
    CLAVE_DE_BUSQUEDA,
    CLAVE_DE_CURSOR,
  ])
  const modal = useModalDelAlta()
  const altaAbierta = modal.abierto && puedeCrear
  const panelAbierto = panel.abierto || (modal.abierto && !puedeCrear)
  return {
    panel,
    modal,
    puedeCrear,
    altaAbierta,
    panelAbierto,
    panelMontado: useAbiertoAlgunaVez(panelAbierto),
    altaMontada: useAbiertoAlgunaVez(altaAbierta),
  }
}

// El panel y el modal del alta de la barra, cada uno desde que se abre por primera vez.
function DialogosDeLaBarra({
  barra,
  estado,
  boton,
}: {
  barra: Props
  estado: ReturnType<typeof usePanelYAlta>
  boton: RefObject<HTMLButtonElement | null>
}) {
  const { origenId, esSubasta, elegido, alta, puedeVer, claveDeLaUrl, historial } = barra
  const { paraElegir, modo, arriba, motivo } = opcionesDe(barra)
  const { panel, modal, puedeCrear, altaAbierta, panelAbierto } = estado
  return (
    <>
      {estado.panelMontado ? (
        <PanelDelVehiculoDiferido
          abierto={panelAbierto}
          alCerrar={panel.cerrar}
          origenId={origenId}
          esSubasta={esSubasta}
          elegido={puedeVer ? elegido : null}
          alta={alta}
          alCrear={puedeCrear ? modal.abrir : null}
          claveDeLaUrl={claveDeLaUrl}
          historial={historial}
          paraElegir={paraElegir}
          // Al pasar al alta, el foco lo toma el modal.
          focoAlCerrar={() => (altaAbierta ? false : (boton.current ?? true))}
          arriba={arriba}
          // Sin ver los vehículos, o en una final: sólo lo de arriba y el elegido, sin buscar ni elegir.
          soloElegido={!puedeVer || modo === 'ver_elegido'}
          sinQuitar={modo === 'cambiar'}
          motivo={motivo}
        />
      ) : null}
      {estado.altaMontada && alta !== null ? (
        <AltaAlCotizarDiferida
          abierto={altaAbierta}
          alta={alta}
          consultar={modal.consultar}
          alConsultado={modal.consultado}
          alCerrar={modal.cerrar}
          // De vuelta al panel, el foco lo toma él; si el alta eligió un vehículo, vuelve a la tarjeta.
          focoAlCerrar={() => (panelAbierto ? false : (boton.current ?? true))}
          claveDeLaUrl={claveDeLaUrl}
        />
      ) : null}
    </>
  )
}

// La tarjeta del vehículo de la hoja de cotizar (`data-tarjeta-del-vehiculo`, docs/GLOSARIO.md › «Tarjeta del vehículo»): la barra, una sola parada de Tab que abre el
// panel del vehículo (`?panel=vehiculo`), y a su derecha los avisos. `src/app` la pone fuera del componente que se vuelve a montar al cambiar de vehículo y la baja a su
// lugar en la hoja por un portal estable: elegir otro no la desmonta y el foco vuelve a ella.
export function BarraDelVehiculo(props: Props) {
  const { elegido, alta, puedeVer, cotizado } = props
  const { modo, arriba, aviso, avisos } = opcionesDe(props)
  const estado = usePanelYAlta(props)
  const { panel } = estado
  const boton = useRef<HTMLButtonElement>(null)
  const contenido = (
    <ContenidoDeLaBarra
      elegido={puedeVer ? elegido : null}
      puedeVer={puedeVer}
      cotizado={cotizado}
      obligatorio={props.obligatorio ?? false}
      titulo={props.titulo}
      textoSinVehiculo={props.textoSinVehiculo}
      puedeCrear={alta !== null}
      conFlecha={modo !== 'solo_mostrar'}
    />
  )
  // Sin ver los vehículos del origen y sin nada que escribir arriba, no hay panel que abrir.
  if (!puedeVer && arriba === null && modo !== 'solo_mostrar') {
    return (
      <div data-tarjeta-del-vehiculo="" className={`${CAJA_DE_LA_TARJETA} items-center`}>
        <p className="text-(length:--text-sm) text-(--color-ink-soft)">{SIN_VER}</p>
      </div>
    )
  }
  if (modo === 'solo_mostrar') {
    return (
      <div data-tarjeta-del-vehiculo="" className={CAJA_DE_LA_TARJETA}>
        <div data-barra-del-vehiculo="" className={CLASE_DE_LA_BARRA}>
          {contenido}
        </div>
        {avisos}
      </div>
    )
  }
  return (
    <div className="min-w-0">
      <div data-tarjeta-del-vehiculo="" className={CAJA_DE_LA_TARJETA}>
        <button
          ref={boton}
          type="button"
          data-barra-del-vehiculo=""
          aria-haspopup="dialog"
          onClick={() => {
            panel.abrir()
          }}
          className={`${CLASE_DE_LA_BARRA} transition hover:border-(--color-primario) focus-visible:shadow-(--shadow-focus) focus-visible:outline-none`}
        >
          {contenido}
        </button>
        {avisos}
      </div>
      {aviso === null ? null : <AvisoDelElegido texto={aviso} alElegir={panel.abrir} />}
      <DialogosDeLaBarra barra={props} estado={estado} boton={boton} />
    </div>
  )
}
