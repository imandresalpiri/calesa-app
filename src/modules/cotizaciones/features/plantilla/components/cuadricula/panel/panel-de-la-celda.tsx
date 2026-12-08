'use client'

import type { RefObject } from 'react'
import { Button } from '@/shared/ui/button'
import {
  ANCHO_DE_COLUMNA,
  type PlantillaEnCuadricula,
} from '../../../../../entities/cuadricula-de-la-tarjeta'
import { estiloComun } from '../../../../../entities/plantilla/edicion/estilo'
import {
  contenidoDeLoElegido,
  cuadriculaDeLaMuestra,
  nombreDeLoElegido,
  NOMBRES_DEL_TIPO,
  tipoDelContenido,
  VARIAS,
} from '../../../../../entities/plantilla/edicion/lo-elegido'
import {
  celdaEn,
  type MapaDeLaGrilla,
} from '../../../../../entities/plantilla/edicion/mapa-de-la-grilla'
import type { AccionDelEditor } from '../../../../../entities/plantilla/edicion/reductor'
import {
  rangoDe,
  seleccionarColumnas,
  seleccionarFilas,
  type Seleccion,
} from '../../../../../entities/plantilla/edicion/seleccion'
import type { Rect } from '../../../../../entities/plantilla/edicion/tipos'
import type { TonoDelCatalogo } from '../../../../../entities/plantilla/lectura-de-la-plantilla'
import type { ContextoDePlantilla } from '../../../../../entities/plantilla/validar-plantilla'
import { CabezaDelPanel, type ConQueSeDibuja } from './cabeza-del-panel'
import { CampoDeBordes } from './campo-de-bordes'
import { CampoDeNumero } from './campo-de-numero'
import { CampoDelColor } from './campo-del-color'
import { CampoDelContenido } from './campo-del-contenido'
import type { LogosDelPanel } from './campo-del-logo'
import { CampoDelFormato } from './campo-del-formato'
import { SeccionDelPanel } from './seccion-del-panel'

type Props = {
  plantilla: PlantillaEnCuadricula
  mapa: MapaDeLaGrilla
  seleccion: Extract<Seleccion, { tipo: 'celdas' | 'columnas' }>
  contexto: ContextoDePlantilla
  tonos: readonly TonoDelCatalogo[]
  nombrados: ReadonlySet<string>
  enfoque: RefObject<HTMLDivElement | null>
  hacer: (accion: AccionDelEditor) => void
  logos: LogosDelPanel
  dibujo: ConQueSeDibuja
}

function SeccionDelColor(props: {
  fondo: string | null
  texto: string | null
  tonos: readonly TonoDelCatalogo[]
  alCambiar: (cambio: { fondo: string } | { texto: string }) => void
}) {
  return (
    <SeccionDelPanel titulo="Color">
      <CampoDelColor
        etiqueta="Fondo"
        valor={props.fondo}
        tonos={props.tonos}
        conAviso
        alElegir={(fondo) => {
          props.alCambiar({ fondo })
        }}
      />
      <CampoDelColor
        etiqueta="Texto"
        valor={props.texto}
        tonos={props.tonos}
        alElegir={(texto) => {
          props.alCambiar({ texto })
        }}
      />
    </SeccionDelPanel>
  )
}

function SuFilaYSuColumna({ r, hacer }: { r: Rect; hacer: (accion: AccionDelEditor) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <Button
        type="button"
        variant="outline"
        className="min-h-11 md:min-h-9"
        onClick={() => {
          hacer({ tipo: 'seleccionar', seleccion: seleccionarFilas(r.f0, r.f1) })
        }}
      >
        Seleccionar su fila
      </Button>
      <Button
        type="button"
        variant="outline"
        className="min-h-11 md:min-h-9"
        onClick={() => {
          hacer({ tipo: 'seleccionar', seleccion: seleccionarColumnas(r.k0, r.k1) })
        }}
      >
        Seleccionar su columna
      </Button>
    </div>
  )
}

function AnchoDeLaColumna({
  titulo,
  ancho,
  alCambiar,
}: {
  titulo: string
  ancho: number
  alCambiar: (ancho: number) => void
}) {
  return (
    <SeccionDelPanel titulo={titulo}>
      <CampoDeNumero
        etiqueta="Ancho"
        valor={ancho}
        minimo={ANCHO_DE_COLUMNA.minimo}
        maximo={ANCHO_DE_COLUMNA.maximo}
        alCambiar={alCambiar}
      />
    </SeccionDelPanel>
  )
}

// «Contenido» de lo elegido; lo que se elija vale para todas.
function SeccionDelContenido({
  plantilla,
  mapa,
  r,
  contexto,
  nombrados,
  enfoque,
  hacer,
  logos,
}: Omit<Props, 'seleccion' | 'tonos' | 'dibujo'> & { r: Rect }) {
  const { varias, contenido } = contenidoDeLoElegido(plantilla, mapa, r)
  const celda = celdaEn(mapa, plantilla, { f: r.f0, k: r.k0 })?.celda
  return (
    <SeccionDelPanel titulo="Contenido">
      <CampoDelContenido
        key={`${String(r.f0)}:${String(r.k0)}:${String(r.f1)}:${String(r.k1)}`}
        contenido={contenido}
        varias={varias}
        clave={`texto:${celda?.id ?? `${String(r.f0)}:${String(r.k0)}`}`}
        contexto={contexto}
        nombrados={nombrados}
        enfoque={enfoque}
        alCambiar={(nuevo, clave) => {
          hacer({ tipo: 'contenido', contenido: nuevo, ...(clave === undefined ? {} : { clave }) })
        }}
        alDeshacer={() => {
          hacer({ tipo: 'deshacer' })
        }}
        alRehacer={() => {
          hacer({ tipo: 'rehacer' })
        }}
        logos={logos}
      />
    </SeccionDelPanel>
  )
}

// La línea de arriba («B4 · Texto») y la muestra de lo elegido.
function CabezaDeLaCelda({
  plantilla,
  mapa,
  seleccion,
  r,
  contexto,
  tonos,
  dibujo,
}: Pick<Props, 'plantilla' | 'mapa' | 'seleccion' | 'contexto' | 'tonos' | 'dibujo'> & {
  r: Rect
}) {
  const { varias, contenido } = contenidoDeLoElegido(plantilla, mapa, r)
  const que = varias ? VARIAS : NOMBRES_DEL_TIPO[tipoDelContenido(contenido)]
  return (
    <CabezaDelPanel
      titulo={`${nombreDeLoElegido(seleccion, r, mapa, plantilla)} · ${que}`}
      recorte={varias ? null : cuadriculaDeLaMuestra(plantilla, mapa, r, false)}
      contexto={contexto}
      tonos={tonos}
      dibujo={dibujo}
    />
  )
}

// Con una celda (o un rango, o columnas) elegida: qué es y su muestra, «Contenido», «Color», «Formato» y «Bordes», aplicados a todas; con una columna, además el grupo
// de la columna con su ancho; con celdas, «Seleccionar su fila» y «Seleccionar su columna».
export function PanelDeLaCelda(props: Props) {
  const { plantilla, mapa, seleccion, tonos, hacer } = props
  const r = rangoDe(seleccion, mapa, plantilla)
  const comun = estiloComun(plantilla, r)
  const columna = seleccion.tipo === 'columnas' ? plantilla.columnas[r.k0] : undefined
  return (
    <div className="grid min-w-0 gap-4" data-panel-de-la-celda="">
      <CabezaDeLaCelda {...props} r={r} />
      <SeccionDelContenido {...props} r={r} />
      <SeccionDelColor
        fondo={comun.fondo ?? null}
        texto={comun.texto ?? null}
        tonos={tonos}
        alCambiar={(cambio) => {
          hacer({ tipo: 'estilo', cambio })
        }}
      />
      <SeccionDelPanel titulo="Formato">
        <CampoDelFormato
          comun={comun}
          alCambiar={(cambio) => {
            hacer({ tipo: 'estilo', cambio })
          }}
        />
      </SeccionDelPanel>
      <SeccionDelPanel titulo="Bordes">
        <CampoDeBordes
          comun={comun}
          alCambiar={(cambio) => {
            hacer({ tipo: 'estilo', cambio })
          }}
        />
      </SeccionDelPanel>
      {columna === undefined ? null : (
        <AnchoDeLaColumna
          titulo={nombreDeLoElegido(seleccion, { ...r, k1: r.k0 }, mapa, plantilla)}
          ancho={columna.ancho}
          alCambiar={(ancho) => {
            hacer({ tipo: 'ancho', columna: r.k0, ancho })
          }}
        />
      )}
      {seleccion.tipo === 'celdas' ? <SuFilaYSuColumna r={r} hacer={hacer} /> : null}
    </div>
  )
}
