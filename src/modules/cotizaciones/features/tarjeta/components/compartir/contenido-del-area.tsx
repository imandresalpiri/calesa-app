'use client'

import {
  FOTOS,
  PDF_DE_HOY,
  TARJETA,
} from '../../../../entities/tarjeta/compartir/lo-que-se-muestra'
import type { useCompartirLaCotizacion } from '../../hooks/use-compartir-la-cotizacion'
import { LEYENDO } from '../../hooks/use-arte-elegido'
import { AreaDeCompartir } from './area-de-compartir'
import { AsistenteDelTexto } from './asistente-del-texto'
import { LaminaEnElArea } from './lamina-en-el-area'
import { VistaDeLasFotos } from './vista-de-las-fotos'
import { VistaDelTexto } from './vista-del-texto'

type Estado = ReturnType<typeof useCompartirLaCotizacion>

// Lo que dice la imagen para quien no la ve: la de la cotización o, sin cotización, la del vehículo.
const altDeLaImagen = (c: Estado, numero: number) =>
  c.sinCotizacion
    ? `Imagen de ${c.leidos?.vehiculo?.titulo ?? 'el vehículo'}`
    : `Imagen de la cotización n.º ${String(numero)}`

function DeLaImagen({ c, numero }: { c: Estado; numero: number }) {
  const { eleccion, lamina, elegir } = c.muestra.imagen
  if (eleccion?.tipo === 'fotos') {
    const vehiculo = c.leidos?.vehiculo ?? null
    return (
      <VistaDeLasFotos
        fotos={c.fotos}
        vehiculo={vehiculo}
        titulo={vehiculo?.titulo ?? 'el vehículo'}
      />
    )
  }
  // La salida si falla una plantilla de arte: la tarjeta o, sin cotización (no hay tarjeta), las fotos.
  const salida = c.sinCotizacion ? FOTOS : TARJETA
  return (
    <AreaDeCompartir>
      <LaminaEnElArea
        lamina={lamina}
        alt={() => altDeLaImagen(c, numero)}
        otra={
          eleccion?.tipo === 'plantilla'
            ? {
                etiqueta: c.sinCotizacion ? 'Ver las fotos' : 'Usar la tarjeta',
                alHacer: () => {
                  elegir(salida)
                },
              }
            : undefined
        }
      />
    </AreaDeCompartir>
  )
}

function DelPdf({ c, numero }: { c: Estado; numero: number }) {
  const { eleccion, lamina, elegir } = c.muestra.pdf
  return (
    <AreaDeCompartir desplazable={lamina.estado === 'listo' && lamina.paginas.length > 1}>
      <LaminaEnElArea
        lamina={lamina}
        alt={(pagina) => `Página ${String(pagina)} del PDF de la cotización n.º ${String(numero)}`}
        otra={
          eleccion?.tipo === 'plantilla'
            ? {
                etiqueta: 'Usar el PDF de la cotización',
                alHacer: () => {
                  elegir(PDF_DE_HOY)
                },
              }
            : undefined
        }
      />
    </AreaDeCompartir>
  )
}

function DelTexto({ c }: { c: Estado }) {
  const situacion = c.leidos?.situacion
  return (
    <AreaDeCompartir>
      <VistaDelTexto
        arte={c.arte.parte}
        alReintentar={c.arte.reintentar}
        texto={c.texto}
        live={c.live}
        redactando={c.asistente.redactando}
        asistente={
          situacion === undefined || c.sinCotizacion
            ? undefined
            : (antes) => (
                <AsistenteDelTexto
                  asistente={situacion.asistente}
                  puedeConfigurar={situacion.puedeConfigurar}
                  estado={c.asistente}
                  antes={antes}
                />
              )
        }
      />
    </AreaDeCompartir>
  )
}

// Lo que va en el área según la vista: la imagen (una plantilla de arte, la tarjeta o las fotos para marcar), el texto del envío o la vista
// previa del PDF (las páginas de la plantilla de arte dibujadas en el navegador o, con el PDF de la cotización, la imagen de su tarjeta). La caja
// es la misma en las tres.
export function ContenidoDelArea({ c }: { c: Estado }) {
  const numero = c.leidos?.numero ?? 0
  // Sin saber todavía en qué vista abre: la misma lámina que mientras se lee lo que se muestra.
  if (!c.vistaLista) {
    return (
      <AreaDeCompartir>
        <LaminaEnElArea lamina={LEYENDO} alt={() => ''} />
      </AreaDeCompartir>
    )
  }
  if (c.vista === 'imagen') return <DeLaImagen c={c} numero={numero} />
  if (c.vista === 'pdf') return <DelPdf c={c} numero={numero} />
  return <DelTexto c={c} />
}
