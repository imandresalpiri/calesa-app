'use client'

import { useState, type ComponentProps, type ReactNode } from 'react'
import { ActualizarDatosEnElLugar } from '@/modules/vehiculos/client'
import { Button } from '@/shared/ui/button'
import { Modal } from '@/shared/ui/modal'
import { tituloDeActualizarElVehiculo } from '../../../../entities/tarjeta/compartir/actualizacion-del-vehiculo'
import {
  FOTOS,
  PDF_DE_HOY,
  TARJETA,
} from '../../../../entities/tarjeta/compartir/lo-que-se-muestra'
import { MOTIVO_SIN_RED } from '../../../../entities/tarjeta/compartir/motivos-del-boton'
import type { useCompartirLaCotizacion } from '../../hooks/use-compartir-la-cotizacion'
import { useCompartirDelPanel, type DeQueEsElPanel } from '../../hooks/use-compartir-del-panel'
import type { useLaFuenteDelVehiculo } from '../../hooks/use-la-fuente-del-vehiculo'
import { AreaDeCompartir } from './area-de-compartir'
import { AvisoDeCompartir } from './aviso-de-compartir'
import { BarraDeCompartir } from './barra-de-compartir'
import { BotonDeCompartir, ID_DEL_MOTIVO } from './boton-de-compartir'
import { useBotonDeCotizarEncima } from './boton-de-cotizar-encima'
import { ContenidoDelArea } from './contenido-del-area'
import { DibujanteDelArte } from './dibujante-del-arte'
import { ErrorConReintentar } from './error-con-reintentar'
import { LineaDelVehiculo } from './linea-del-vehiculo'

type Comunes = {
  abierto: boolean
  alCerrar: () => void
  focoAlCerrar?: ComponentProps<typeof Modal>['focoAlCerrar']
}

// De una cotización (`cotizacionId`) o de un vehículo (`vehiculoId`): éste abre con la cotización que lee (la aprobada o la más reciente que quien mira ve) y, sin
// ninguna, en las fotos del vehículo.
export type PropsDelPanelDeCompartir = Comunes & DeQueEsElPanel

const TITULO = 'Compartir cotización'
const TITULO_DEL_VEHICULO = 'Compartir vehículo'
const SIN_ACCESO = 'No tienes acceso a esta cotización.'
const SIN_ACCESO_AL_VEHICULO = 'No tienes acceso a este vehículo.'

type Estado = ReturnType<typeof useCompartirLaCotizacion>

// El panel cuando no hay nada que compartir (sin acceso): el motivo y «Cerrar».
function PanelConAviso({
  abierto,
  alCerrar,
  focoAlCerrar,
  titulo,
  aviso,
}: Comunes & { titulo: string; aviso: string }) {
  return (
    <Modal
      abierto={abierto}
      alCerrar={alCerrar}
      titulo={titulo}
      focoAlCerrar={focoAlCerrar}
      pie={
        <Button type="button" variant="outline" onClick={alCerrar}>
          Cerrar
        </Button>
      }
    >
      <p role="status" className="text-(length:--text-sm) text-(--color-ink-soft)">
        {aviso}
      </p>
    </Modal>
  )
}

// «Actualizar datos del vehículo» como ícono a la izquierda del botón único, con la última actualización en su nombre. Sólo si se ofrece (apibara
// encendida en un origen de subasta y quien mira puede editar el vehículo); mientras se vuelve a leer queda el de la lectura anterior, que no salta.
function IconoDeActualizar({ c }: { c: Estado }) {
  const leidos = c.ultimosLeidos
  // La hora con que se dice «hace N minutos»: la de la lectura que se ve.
  const [hora, setHora] = useState(() => ({ de: leidos, ahora: new Date() }))
  if (hora.de !== leidos) {
    setHora({ de: leidos, ahora: new Date() })
  }
  const paraActualizar = leidos?.situacion.paraActualizar ?? null
  if (leidos === null || paraActualizar === null) return null
  return (
    <ActualizarDatosEnElLugar
      datos={paraActualizar}
      titulo={tituloDeActualizarElVehiculo({
        fecha: leidos.situacion.actualizacion?.fecha ?? null,
        ahora: hora.ahora,
        zona: leidos.zonaDeLaEmpresa,
        enLinea: c.enLinea,
      })}
      motivo={c.enLinea ? null : MOTIVO_SIN_RED}
      alActualizar={c.alActualizarElVehiculo}
    />
  )
}

// El pie: «Creado por <autor>» (como V1) a la izquierda y, a la derecha, «Actualizar datos del vehículo» (el ícono), el botón único con su motivo y el «+» de
// cotizar encima (sólo de una cotización y sin el Modo Live).
function PieDeCompartir({ c }: { c: Estado }) {
  const mas = useBotonDeCotizarEncima({
    // La de la última lectura: mientras se vuelve a leer (tras «Actualizar datos del vehículo») el «+» no se va.
    encima: c.ultimosLeidos?.encima,
    cotizacionId: c.fuente?.tipo === 'cotizacion' ? c.fuente.id : null,
    live: c.live,
    enLinea: c.enLinea,
    idDelRenglon: ID_DEL_MOTIVO,
  })
  return (
    <div className="grid w-full min-w-0 items-start gap-2 md:grid-cols-[minmax(0,1fr)_auto]">
      <p className="min-h-[1lh] text-(length:--text-sm) text-(--color-ink-soft) max-md:order-last">
        {c.leidos?.autor ? `Creado por ${c.leidos.autor}` : null}
      </p>
      <div className="flex min-w-0 items-start gap-2">
        <IconoDeActualizar c={c} />
        <div className="min-w-0 flex-1">
          <BotonDeCompartir
            vista={c.vista}
            motivos={c.motivos}
            numero={c.leidos?.numero ?? 0}
            lo={c.loQueSeComparte}
            texto={c.texto.texto}
            descarga={c.descarga}
            alLado={mas}
          />
        </div>
      </div>
    </div>
  )
}

type DelVehiculo = ReturnType<typeof useLaFuenteDelVehiculo>

function ElArea({ c, deVehiculo }: { c: Estado; deVehiculo: DelVehiculo | null }) {
  const { parte, reintentar } = c.datos
  // Un vehículo cuya cotización no se pudo leer: no se sabe con qué abrir.
  if (deVehiculo?.parte.estado === 'error') {
    return (
      <AreaDeCompartir>
        <ErrorConReintentar
          enElArea
          titulo="No se pudo leer el vehículo."
          mensaje={deVehiculo.parte.error.mensaje}
          alReintentar={deVehiculo.reintentar}
        />
      </AreaDeCompartir>
    )
  }
  if (parte.estado === 'error') {
    return (
      <AreaDeCompartir>
        <ErrorConReintentar
          enElArea
          titulo={
            c.sinCotizacion ? 'No se pudo leer el vehículo.' : 'No se pudo leer la cotización.'
          }
          mensaje={parte.error.mensaje}
          alReintentar={reintentar}
        />
      </AreaDeCompartir>
    )
  }
  return <ContenidoDelArea c={c} />
}

// «Fotos (N)» de la línea del vehículo: no se ofrece sin fotos ni mientras ya se están viendo; sin las fotos leídas todavía, sin el número.
function fotosDeLaLinea(c: Estado) {
  const enLasFotos = c.vista === 'imagen' && c.muestra.imagen.eleccion?.tipo === 'fotos'
  if (c.leidos?.vehiculo?.hayFotos !== true || !c.vistaLista || enLasFotos) return null
  return {
    cuantas: c.fotos.parte.estado === 'listo' ? c.fotos.parte.dato.length : null,
    alVer: () => {
      c.elegirVista('imagen')
      c.muestra.imagen.elegir(FOTOS)
    },
  }
}

// El aviso que toca va sobre el borde de arriba de la caja de la vista (sin lugar propio: sin avisos no hay hueco); debajo del área, la línea del
// vehículo.
function AvisoYLinea({ c, children }: { c: Estado; children: ReactNode }) {
  const situacion = c.leidos?.situacion ?? null
  const { aviso } = c.avisos
  return (
    <>
      <div className="relative grid min-w-0">
        <AvisoDeCompartir
          aviso={aviso}
          enLinea={c.enLinea}
          cayoAImagen={c.cayoAImagen}
          alDescartar={c.avisos.descartar}
          alUsarLaTarjeta={() => {
            if (c.vista === 'pdf') c.muestra.pdf.elegir(PDF_DE_HOY)
            else c.muestra.imagen.elegir(TARJETA)
          }}
        />
        {children}
      </div>
      <LineaDelVehiculo
        key={c.lectura}
        actualizacion={situacion?.actualizacion ?? null}
        zona={c.leidos?.zonaDeLaEmpresa ?? 'UTC'}
        fotos={fotosDeLaLinea(c)}
      />
    </>
  )
}

// «Compartir cotización» (`docs/GLOSARIO.md` › «Compartir la cotización»): tres vistas en la misma área (la imagen, el texto y el PDF, con el
// interruptor de arriba a la derecha y su tuerca; abre en la vista por defecto), lo que se muestra en cada una (la plantilla de arte por defecto del origen o, sin ella, la tarjeta de la
// cotización) y un solo botón abajo. Lo abre su URL (`?panel=compartir`, y `&para=<id>` fuera del detalle); la vista no va a la URL. Se pide con
// `diferido()` y cada apertura empieza de cero (`key`). Con el Modo Live se ve sin moneda y lo que se copia, descarga o comparte va completo.
export function PanelDeCompartir(props: PropsDelPanelDeCompartir) {
  const { abierto, alCerrar, focoAlCerrar } = props
  const { c, deVehiculo, sinAcceso } = useCompartirDelPanel(props)
  if (sinAcceso !== null) {
    return (
      <PanelConAviso
        abierto={abierto}
        alCerrar={alCerrar}
        focoAlCerrar={focoAlCerrar}
        titulo={sinAcceso === 'vehiculo' ? TITULO_DEL_VEHICULO : TITULO}
        aviso={sinAcceso === 'vehiculo' ? SIN_ACCESO_AL_VEHICULO : SIN_ACCESO}
      />
    )
  }
  return (
    <Modal
      abierto={abierto}
      alCerrar={alCerrar}
      titulo={c.sinCotizacion ? TITULO_DEL_VEHICULO : TITULO}
      ancho="grande"
      focoAlCerrar={focoAlCerrar}
      pie={<PieDeCompartir c={c} />}
    >
      <div className="grid min-w-0 gap-3">
        <BarraDeCompartir
          c={c}
          cotizacionId={c.fuente?.tipo === 'cotizacion' ? c.fuente.id : null}
        />
        <AvisoYLinea c={c}>
          <ElArea c={c} deVehiculo={deVehiculo} />
        </AvisoYLinea>
      </div>
      <DibujanteDelArte pedidos={c.muestra.pedidos} alDibujar={c.dibujos.guardar} />
    </Modal>
  )
}
