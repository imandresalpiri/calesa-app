'use client'

import { useState } from 'react'
import { capacidadesDelNavegador } from '@/shared/lib/compartir'
import { useLive } from '@/shared/ui/live'
import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { useEnLinea } from '@/shared/ui/use-en-linea'
import { useUltimo } from '@/shared/ui/use-ultimo'
import { pedirLasFotos } from '../../../areas/tarjeta/composicion-compartir.client'
import type { FormatoDelCollage } from '../../../entities/tarjeta/compartir/collage'
import type { FotoParaCompartir } from '../../../entities/tarjeta/compartir/datos-para-compartir'
import { motivosDelBoton } from '../../../entities/tarjeta/compartir/motivos-del-boton'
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
import { useAsistenteDelTexto } from './use-asistente-del-texto'
import { useAvisosDeCompartir } from './use-avisos-de-compartir'
import { useTextoDelEnvio } from './use-texto-del-envio'
import { useVistaDeCompartir } from './use-vista-de-compartir'

const SIN_FOTOS: readonly FotoParaCompartir[] = []

const datoDe = <T>(parte: ParteDeCompartir<T>): T | null =>
  parte.estado === 'listo' ? parte.dato : null

// Las fotos del vehículo: la lista sólo desde que se eligen (y queda), las marcadas en el orden en que se marcaron y, con «Collage», su
// collage en el formato elegido (por omisión Cuadrado).
function useFotosParaCompartir(cotizacionId: string, elegidas: boolean) {
  const pedir = useAbiertoAlgunaVez(elegidas)
  const fotos = useParteDeCompartir(
    (senal) => pedirLasFotos(cotizacionId, senal),
    pedir ? cotizacionId : null,
  )
  const marcadas = useFotosMarcadas(fotos.parte.estado === 'listo' ? fotos.parte.dato : SIN_FOTOS)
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
    marcadas,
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

// La ruta del PDF que se baja: el de la plantilla de arte elegida o el de la cotización; sin saber todavía, el por defecto del origen.
function plantillaDelPdf({ pdf }: LoQueSeMuestra): string | undefined {
  if (pdf.eleccion === null) return undefined
  return pdf.eleccion.tipo === 'plantilla' ? pdf.eleccion.id : PDF_DE_HOY_EN_LA_RUTA
}

// El estado de una apertura de «Compartir la cotización»: la vista (imagen, texto o PDF; abre en la vista por defecto, estado local que no va a la
// URL), lo que se muestra en cada una, lo leído, el texto del envío y el motivo del botón único. Con `activo` falso (un id que no vale) no pide
// nada. Con el Modo Live se ve sin moneda y lo que se copia, descarga o comparte sale completo.
export function useCompartirLaCotizacion(cotizacionId: string, activo: boolean) {
  // Se arma tras abrir, en el navegador (el panel es diferido): no hay hidratación que desparejar.
  const [capacidades] = useState(capacidadesDelNavegador)
  const enLinea = useEnLinea()
  const { live } = useLive()
  const lecturas = useDatosParaCompartir(cotizacionId, activo)
  useImagenAdelantada(cotizacionId, { activo, live })
  const deLaVista = useVistaDeCompartir({ datos: lecturas.datos.parte, enLinea })
  const { vista } = deLaVista
  const leidos = datoDe(lecturas.datos.parte)
  // Lo de la última lectura que llegó: mientras se vuelve a leer (tras «Actualizar datos del vehículo») queda la anterior, y el ícono no salta.
  const ultimosLeidos = useUltimo(leidos)
  const arte = datoDe(lecturas.arte.parte)
  const dibujo = useArteParaDibujar(arte)
  const dibujos = useDibujosDelArte()
  const versiones = leidos === null ? null : leidos.versiones
  const muestra = useLoQueSeMuestra({
    cotizacionId,
    vista,
    arte,
    sinArte: lecturas.arte.parte.estado === 'error',
    dibujo,
    dibujos,
    versiones,
    conFotos: leidos?.vehiculo?.hayFotos === true,
    live,
    lectura: lecturas.lectura,
  })
  const fotos = useFotosParaCompartir(cotizacionId, muestra.imagen.eleccion?.tipo === 'fotos')
  const texto = useTextoDelEnvio(arte, versiones, live)
  const asistente = useAsistenteDelTexto({
    cotizacionId,
    texto: texto.texto,
    escribir: texto.escribir,
    enLinea,
  })
  const avisos = useAvisosDeCompartir({ leidos, faltan: muestra.faltan })
  const descarga = useDescargaDelPdf(cotizacionId, leidos?.numero ?? null, plantillaDelPdf(muestra))
  const motivos = motivosDelBoton(deLaVista.lista ? vista : null, {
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
    capacidades,
    enLinea,
  })
  return {
    vista,
    vistaLista: deLaVista.lista,
    elegirVista: deLaVista.elegir,
    vistaPorDefecto: deLaVista.porDefecto,
    elegirVistaPorDefecto: deLaVista.elegirPorDefecto,
    cayoAImagen: deLaVista.cayoAImagen,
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
