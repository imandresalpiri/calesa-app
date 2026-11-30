'use client'

import type { ComponentProps, ReactNode } from 'react'
import { Button } from '@/shared/ui/button'
import { Modal } from '@/shared/ui/modal'
import { PDF_DE_HOY, TARJETA } from '../../../../entities/tarjeta/compartir/lo-que-se-muestra'
import { esIdDeCotizacion } from '../../../../entities/tarjeta/compartir/url'
import { useCompartirLaCotizacion } from '../../hooks/use-compartir-la-cotizacion'
import { AreaDeCompartir } from './area-de-compartir'
import { AvisoDeCompartir } from './aviso-de-compartir'
import { BarraDeCompartir } from './barra-de-compartir'
import { BotonDeCompartir } from './boton-de-compartir'
import { ContenidoDelArea } from './contenido-del-area'
import { DibujanteDelArte } from './dibujante-del-arte'
import { ErrorConReintentar } from './error-con-reintentar'
import { LineaDelVehiculo } from './linea-del-vehiculo'

export type PropsDelPanelDeCompartir = {
  abierto: boolean
  alCerrar: () => void
  cotizacionId: string
  focoAlCerrar?: ComponentProps<typeof Modal>['focoAlCerrar']
}

const TITULO = 'Compartir cotización'
const SIN_ACCESO = 'No tienes acceso a esta cotización.'

type Estado = ReturnType<typeof useCompartirLaCotizacion>

// El panel cuando no hay nada que compartir (sin acceso): el motivo y «Cerrar».
function PanelConAviso({
  abierto,
  alCerrar,
  focoAlCerrar,
  aviso,
}: PropsDelPanelDeCompartir & { aviso: string }) {
  return (
    <Modal
      abierto={abierto}
      alCerrar={alCerrar}
      titulo={TITULO}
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

// El pie: «Creado por <autor>» (como V1) a la izquierda y el botón único con su motivo a la derecha.
function PieDeCompartir({ c }: { c: Estado }) {
  return (
    <div className="grid w-full min-w-0 items-start gap-2 md:grid-cols-[minmax(0,1fr)_auto]">
      <p className="min-h-[1lh] text-(length:--text-sm) text-(--color-ink-soft) max-md:order-last">
        {c.leidos?.autor ? `Creado por ${c.leidos.autor}` : null}
      </p>
      <BotonDeCompartir
        vista={c.vista}
        motivos={c.motivos}
        numero={c.leidos?.numero ?? 0}
        lo={c.loQueSeComparte}
        texto={c.texto.texto}
        descarga={c.descarga}
      />
    </div>
  )
}

function ElArea({ c }: { c: Estado }) {
  const { parte, reintentar } = c.datos
  if (parte.estado === 'error') {
    return (
      <AreaDeCompartir>
        <ErrorConReintentar
          enElArea
          titulo="No se pudo leer la cotización."
          mensaje={parte.error.mensaje}
          alReintentar={reintentar}
        />
      </AreaDeCompartir>
    )
  }
  return <ContenidoDelArea c={c} />
}

// El aviso que toca va sobre el borde de arriba de la caja de la vista (sin lugar propio: sin avisos no hay hueco); debajo del área, la línea del
// vehículo. «Actualizar datos del vehículo» va en un solo lugar: en el aviso de la subasta pasada si lo ofrece, o en la línea.
function AvisoYLinea({ c, children }: { c: Estado; children: ReactNode }) {
  const situacion = c.leidos?.situacion ?? null
  const { aviso } = c.avisos
  const enElAviso = aviso?.acciones.some((a) => a.tipo === 'actualizar_datos') === true
  const paraActualizar = situacion?.paraActualizar ?? null
  return (
    <>
      <div className="relative grid min-w-0">
        <AvisoDeCompartir
          aviso={aviso}
          enLinea={c.enLinea}
          cayoAImagen={c.cayoAImagen}
          paraActualizar={paraActualizar}
          alDescartar={c.avisos.descartar}
          alUsarLaTarjeta={() => {
            if (c.vista === 'pdf') c.muestra.pdf.elegir(PDF_DE_HOY)
            else c.muestra.imagen.elegir(TARJETA)
          }}
          alActualizar={c.alActualizarElVehiculo}
        />
        {children}
      </div>
      <LineaDelVehiculo
        key={c.lectura}
        actualizacion={situacion?.actualizacion ?? null}
        paraActualizar={enElAviso ? null : paraActualizar}
        zona={c.leidos?.zonaDeLaEmpresa ?? 'UTC'}
        enLinea={c.enLinea}
        alActualizar={c.alActualizarElVehiculo}
      />
    </>
  )
}

// «Compartir cotización» (`docs/GLOSARIO.md` › «Compartir la cotización»): tres vistas en la misma área (la imagen, el texto y el PDF, con el
// interruptor de arriba a la derecha y su tuerca; abre en la vista por defecto), lo que se muestra en cada una (la plantilla de arte por defecto del origen o, sin ella, la tarjeta de la
// cotización) y un solo botón abajo. Lo abre su URL (`?panel=compartir`, y `&para=<id>` fuera del detalle); la vista no va a la URL. Se pide con
// `diferido()` y cada apertura empieza de cero (`key`). Con el Modo Live se ve sin moneda y lo que se copia, descarga o comparte va completo.
export function PanelDeCompartir(props: PropsDelPanelDeCompartir) {
  const valido = esIdDeCotizacion(props.cotizacionId)
  const c = useCompartirLaCotizacion(props.cotizacionId, valido)
  if (
    !valido ||
    (c.datos.parte.estado === 'error' && c.datos.parte.error.codigo === 'no_encontrado')
  ) {
    return <PanelConAviso {...props} aviso={SIN_ACCESO} />
  }
  return (
    <Modal
      abierto={props.abierto}
      alCerrar={props.alCerrar}
      titulo={TITULO}
      ancho="grande"
      focoAlCerrar={props.focoAlCerrar}
      pie={<PieDeCompartir c={c} />}
    >
      <div className="grid min-w-0 gap-3">
        <BarraDeCompartir c={c} cotizacionId={props.cotizacionId} />
        <AvisoYLinea c={c}>
          <ElArea c={c} />
        </AvisoYLinea>
      </div>
      <DibujanteDelArte pedidos={c.muestra.pedidos} alDibujar={c.dibujos.guardar} />
    </Modal>
  )
}
