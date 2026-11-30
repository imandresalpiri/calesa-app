'use client'

import { useMemo, useState } from 'react'
import { capacidadesDelNavegador, type Capacidades } from '@/shared/lib/compartir'
import { useLive } from '@/shared/ui/live'
import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { useEnLinea } from '@/shared/ui/use-en-linea'
import { useUltimo } from '@/shared/ui/use-ultimo'
import { pedirLasFotos } from '../../../areas/tarjeta/composicion-compartir.client'
import type { FormatoDelCollage } from '../../../entities/tarjeta/compartir/collage'
import { claveDeLaFuente, type FuenteDeCompartir } from '../../../entities/tarjeta/compartir/fuente'
import type {
  DatosParaCompartir,
  FotoParaCompartir,
} from '../../../entities/tarjeta/compartir/datos-para-compartir'
import {
  motivosDelBoton,
  type EstadoDelBoton,
} from '../../../entities/tarjeta/compartir/motivos-del-boton'
import { PDF_DE_HOY as PDF_DE_HOY_EN_LA_RUTA } from '../../../entities/ruta-de-la-hoja'
import type { LoQueSeComparte } from './acciones-de-compartir'
import { useArteParaDibujar } from './use-arte-para-dibujar'
import { useCollage } from './use-collage'
import { useDatosParaCompartir } from './use-datos-para-compartir'
import { useDescargaDelPdf } from './use-descarga-del-pdf'
import { useDibujosDelArte } from './use-dibujos-del-arte'
import { useFotosMarcadas } from './use-fotos-marcadas'
import { useImagenAdelantada } from './use-imagen-de-la-tarjeta'
import { useLoQueSeMuestra } from './use-lo-que-se-muestra'
import { useParteDeCompartir, type ParteDeCompartir } from './use-parte-de-compartir'
import type { ArteParaCompartir } from '@/modules/artes/client'
import { useAsistenteDelTexto } from './use-asistente-del-texto'
import { useAvisosDeCompartir } from './use-avisos-de-compartir'
import { useTextoDelEnvio } from './use-texto-del-envio'
import { useVistaDeCompartir } from './use-vista-de-compartir'

const SIN_FOTOS: readonly FotoParaCompartir[] = []
// Sin fuente (todavía no se sabe de cuál es) nada se pide: lo que lleva `fuente` va inactivo.
const SIN_FUENTE: FuenteDeCompartir = { tipo: 'cotizacion', id: '' }

const datoDe = <T>(parte: ParteDeCompartir<T>): T | null =>
  parte.estado === 'listo' ? parte.dato : null

// Las fotos del vehículo: la lista desde que se eligen o, si el vehículo las tiene, desde que abre el panel (para decir cuántas son en «Fotos (N)» y tenerlas
// al elegirlas); las marcadas en el orden en que se marcaron, la que se ve en grande (`actual`) y, con «Collage», su collage en el formato elegido (por omisión Cuadrado).
function useFotosParaCompartir(
  fuente: FuenteDeCompartir | null,
  { elegidas, hayFotos }: { elegidas: boolean; hayFotos: boolean },
) {
  const pedir = useAbiertoAlgunaVez(elegidas || hayFotos)
  const fotos = useParteDeCompartir(
    (senal) =>
      fuente === null ? Promise.reject(new Error('sin fuente')) : pedirLasFotos(fuente, senal),
    pedir && fuente !== null ? claveDeLaFuente(fuente) : null,
  )
  const marcadas = useFotosMarcadas(fotos.parte.estado === 'listo' ? fotos.parte.dato : SIN_FOTOS)
  const [actual, irA] = useState(0)
  const [conCollage, setConCollage] = useState(false)
  const [formato, setFormato] = useState<FormatoDelCollage>('cuadrado')
  const armado = useCollage({
    activo: elegidas && conCollage,
    listas: marcadas.listas,
    marcadas: marcadas.cuantas,
    formato,
  })
  return {
    ...fotos,
    marcadas: {
      ...marcadas,
      // Marcar una casilla de la tira la pone también en grande.
      alternar: (foto: FotoParaCompartir, numero: number) => {
        irA(numero - 1)
        marcadas.alternar(foto, numero)
      },
    },
    actual,
    irA,
    collage: {
      ...armado,
      activo: conCollage,
      alCambiar: setConCollage,
      formato,
      elegirFormato: setFormato,
    },
  }
}

type LoQueSeMuestra = ReturnType<typeof useLoQueSeMuestra>
type Fotos = ReturnType<typeof useFotosParaCompartir>

const pngDeLasFotos = ({ collage }: Fotos) => (collage.activo ? collage.png : null)

// El estado de lo que se ve en la imagen: el arte elegido o, con las fotos, su collage.
const estadoDeLaImagen = ({ imagen }: LoQueSeMuestra, { collage }: Fotos) =>
  imagen.eleccion?.tipo === 'fotos' ? collage.estado : imagen.estado

// Lo que sale de la vista de imagen al copiar, descargar o compartir: siempre lo completo, con su moneda.
function loQueSeComparte({ imagen }: LoQueSeMuestra, fotos: Fotos): LoQueSeComparte | null {
  const png = imagen.eleccion?.tipo === 'fotos' ? pngDeLasFotos(fotos) : imagen.png
  if (imagen.eleccion?.tipo === 'fotos' && !fotos.collage.activo) {
    return { tipo: 'fotos', fotos: fotos.marcadas.listas }
  }
  return png === null ? null : { tipo: 'imagen', png }
}

// El texto del envío y el asistente que lo redacta (sólo de una cotización: sin ella no hay a qué atar el pedido).
function useElTexto({
  arte,
  versiones,
  live,
  cotizacionId,
  enLinea,
}: {
  arte: ArteParaCompartir | null
  versiones: DatosParaCompartir['versiones'] | null
  live: boolean
  cotizacionId: string | null
  enLinea: boolean
}) {
  const texto = useTextoDelEnvio(arte, versiones, live)
  const asistente = useAsistenteDelTexto({
    cotizacionId,
    texto: texto.texto,
    escribir: texto.escribir,
    enLinea,
  })
  return { texto, asistente }
}

type DeLaVista = ReturnType<typeof useVistaDeCompartir>

// Lo de la vista como lo nombra el panel.
const conLosNombresDeLaVista = (deLaVista: DeLaVista) => ({
  vistaLista: deLaVista.lista,
  elegirVista: deLaVista.elegir,
  vistaPorDefecto: deLaVista.porDefecto,
  elegirVistaPorDefecto: deLaVista.elegirPorDefecto,
  cayoAImagen: deLaVista.cayoAImagen,
})

type Entrada = {
  muestra: LoQueSeMuestra
  fotos: Fotos
  texto: ReturnType<typeof useTextoDelEnvio>
  asistente: ReturnType<typeof useAsistenteDelTexto>
  descarga: ReturnType<typeof useDescargaDelPdf>
  capacidades: Capacidades
  enLinea: boolean
  sinCotizacion: boolean
}

// Lo que mira el botón único para decir si se puede y por qué no.
function estadoDelBoton({
  muestra,
  fotos,
  texto,
  asistente,
  descarga,
  ...resto
}: Entrada): EstadoDelBoton {
  return {
    imagen: {
      de: muestra.imagen.eleccion?.tipo === 'fotos' ? 'fotos' : 'arte',
      estado: estadoDeLaImagen(muestra, fotos),
      fotos: {
        marcadas: fotos.marcadas.cuantas,
        listas: fotos.marcadas.listas.length,
        collage: fotos.collage.activo,
      },
    },
    texto: { vacio: (texto.texto ?? '').trim() === '', redactando: asistente.redactando },
    pdf: { preparando: descarga.estado.tipo === 'bajando' },
    ...resto,
  }
}

// La ruta del PDF que se baja: el de la plantilla de arte elegida o el de la cotización; sin saber todavía, el por defecto del origen.
function plantillaDelPdf({ pdf }: LoQueSeMuestra): string | undefined {
  if (pdf.eleccion === null) return undefined
  return pdf.eleccion.tipo === 'plantilla' ? pdf.eleccion.id : PDF_DE_HOY_EN_LA_RUTA
}

// Lo que se sabe de la fuente: si es un vehículo sin cotización, el id de la cotización (si es de una) y una fuente estable por apertura (lo que la lleva en sus
// dependencias no se vuelve a pedir por un objeto nuevo).
function useLaFuente(fuente: FuenteDeCompartir | null) {
  const tipo = fuente?.tipo
  const id = fuente?.id
  const estable = useMemo<FuenteDeCompartir | null>(
    () => (tipo === undefined || id === undefined ? null : { tipo, id }),
    [tipo, id],
  )
  return {
    estable,
    sinCotizacion: tipo === 'vehiculo',
    cotizacionId: tipo === 'cotizacion' ? (id ?? null) : null,
  }
}

const conFotosElVehiculo = (leidos: DatosParaCompartir | null) =>
  leidos?.vehiculo?.hayFotos === true

// El estado de una apertura de «Compartir la cotización»: la vista (imagen, texto o PDF; abre en la vista por defecto, estado local que no va a la
// URL), lo que se muestra en cada una, lo leído, el texto del envío y el motivo del botón único. Con `activo` falso (un id que no vale) no pide
// nada. Con el Modo Live se ve sin moneda y lo que se copia, descarga o comparte sale completo.
export function useCompartirLaCotizacion(fuente: FuenteDeCompartir | null) {
  const { estable, sinCotizacion, cotizacionId } = useLaFuente(fuente)
  // Se arma tras abrir, en el navegador (el panel es diferido): no hay hidratación que desparejar.
  const [capacidades] = useState(capacidadesDelNavegador)
  const enLinea = useEnLinea()
  const { live } = useLive()
  const lecturas = useDatosParaCompartir(estable)
  useImagenAdelantada(cotizacionId ?? '', { activo: cotizacionId !== null, live })
  const deLaVista = useVistaDeCompartir({ datos: lecturas.datos.parte, enLinea, sinCotizacion })
  const { vista } = deLaVista
  const leidos = datoDe(lecturas.datos.parte)
  // Lo de la última lectura que llegó: mientras se vuelve a leer (tras «Actualizar datos del vehículo») queda la anterior, y el ícono no salta.
  const ultimosLeidos = useUltimo(leidos)
  const arte = datoDe(lecturas.arte.parte)
  const dibujo = useArteParaDibujar(arte)
  const dibujos = useDibujosDelArte()
  const versiones = leidos === null ? null : leidos.versiones
  const muestra = useLoQueSeMuestra({
    fuente: estable ?? SIN_FUENTE,
    vista,
    arte,
    sinArte: lecturas.arte.parte.estado === 'error',
    dibujo,
    dibujos,
    versiones,
    conFotos: conFotosElVehiculo(leidos),
    live,
    lectura: lecturas.lectura,
  })
  const fotos = useFotosParaCompartir(estable, {
    elegidas: muestra.imagen.eleccion?.tipo === 'fotos',
    hayFotos: conFotosElVehiculo(leidos),
  })
  const { texto, asistente } = useElTexto({ arte, versiones, live, cotizacionId, enLinea })
  const avisos = useAvisosDeCompartir({ leidos, faltan: muestra.faltan, sinCotizacion })
  const descarga = useDescargaDelPdf(
    cotizacionId ?? '',
    cotizacionId === null ? null : (leidos?.numero ?? null),
    plantillaDelPdf(muestra),
  )
  const motivos = motivosDelBoton(
    deLaVista.lista ? vista : null,
    estadoDelBoton({
      muestra,
      fotos,
      texto,
      asistente,
      descarga,
      capacidades,
      enLinea,
      sinCotizacion,
    }),
  )
  return {
    vista,
    fuente,
    sinCotizacion,
    ...conLosNombresDeLaVista(deLaVista),
    capacidades,
    enLinea,
    live,
    ...lecturas,
    leidos,
    ultimosLeidos,
    arteLeido: arte,
    dibujos,
    muestra,
    fotos,
    texto,
    asistente,
    avisos,
    // Tras «Actualizar datos del vehículo»: se vuelven a leer las dos rutas y se rearma lo que se muestra (la imagen, el texto, los avisos).
    alActualizarElVehiculo: () => {
      avisos.alActualizar()
      lecturas.releer()
    },
    descarga,
    loQueSeComparte: loQueSeComparte(muestra, fotos),
    motivos,
  }
}
