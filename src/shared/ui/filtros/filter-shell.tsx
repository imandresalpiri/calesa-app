'use client'

import { useRef, useState, type ReactNode, type RefObject } from 'react'
import { cn } from 'cn'
import { CORTE_DEL_PANEL } from '@/shared/lib/ancho'
import type { EsquemaDeFiltros } from '@/shared/lib/filtros'
import { useAlMenos } from '../ancho-de-pantalla'
import { Button } from '../button'
import { ALTO_DEL_LISTADO } from '../lista/caja-de-la-lista.estilos'
import { BotonDeFiltros } from './boton-de-filtros'
import { CuerpoDeLaLista } from './cuerpo-de-la-lista'
import { Drawer } from '../drawer'
import { ChipsDeFiltros } from './chips-de-filtros'
import { ContextoDeFiltros } from './contexto'
import { CampoDeBusqueda } from './controles-de-texto'
import { PanelDeFiltros } from './panel-de-filtros'
import { ordenarConPorPagina } from '../vista-y-opciones/grupos'
import type { GrupoDeVistaYOpciones } from '../vista-y-opciones/tipos'
import { VistaYOpciones } from '../vista-y-opciones/vista-y-opciones'
import {
  AvisosDePorPagina,
  SelectorDePorPagina,
  type PorPaginaDeLaLista,
} from './selector-de-por-pagina'
import { useFiltros } from './use-filtros'
import { usePanelAlCostado } from './use-panel-al-costado'
import { usePorPaginaDelListado, type PorPaginaDelListado } from './use-por-pagina-del-listado'

// El panel de filtros entra al costado si el contenedor del listado mide 40 rem o más (`REM_PARA_EL_PANEL_AL_COSTADO`); si no, en una hoja
// inferior. Antes el corte era `lg` (1.024 px de pantalla): con el texto al 200 % los 15 rem del panel son 480 px y dejaban 176 a la lista
//. Hasta que se mide, vale lo que supuso el servidor por el ancho de la petición (antes, una pintura de escritorio podía abrir la hoja
// un instante) y después el contenedor de verdad.
function usePanelAlLado(contenedor: RefObject<HTMLElement | null>): boolean {
  return usePanelAlCostado(contenedor, useAlMenos(CORTE_DEL_PANEL))
}

// En el celular el panel va en una hoja inferior (`?panel=filtros`), con «Limpiar» y «Ver resultados».
function HojaDeFiltros(props: {
  abierta: boolean
  hayFiltros: boolean
  alLimpiar: () => void
  alCerrar: () => void
  children: ReactNode
}) {
  return (
    <Drawer
      lado="bottom"
      titulo="Filtros"
      abierto={props.abierta}
      alCerrar={props.alCerrar}
      pie={
        <div className="flex w-full justify-between gap-2">
          <Button variant="ghost" onClick={props.alLimpiar} disabled={!props.hayFiltros}>
            Limpiar
          </Button>
          <Button onClick={props.alCerrar}>Ver resultados</Button>
        </div>
      }
    >
      {props.children}
    </Drawer>
  )
}

// El botón de filtros: en escritorio pliega el panel al costado; en el celular abre la hoja.
function useBotonDeFiltros(
  alLado: boolean,
  filtros: { panelAbierto: boolean; abrirPanel: () => void },
) {
  const [plegado, setPlegado] = useState(false)
  return {
    plegado,
    botonAbierto: alLado ? !plegado : filtros.panelAbierto,
    alPulsarFiltros: alLado ? () => setPlegado((antes) => !antes) : filtros.abrirPanel,
  }
}

// El grupo «Ítems por página» de «Vista y opciones». Sigue sin red: lo elegido queda pendiente y sale solo al volver.
function grupoDePorPagina(
  porPagina: PorPaginaDeLaLista | undefined,
  estado: PorPaginaDelListado,
): GrupoDeVistaYOpciones | null {
  if (!porPagina) {
    return null
  }
  return {
    clave: 'por-pagina',
    titulo: 'Ítems por página',
    resumen: `${estado.visto} por página`,
    sinRed: 'sigue',
    contenido: (
      <SelectorDePorPagina
        opciones={porPagina.opciones}
        estado={estado}
        etiquetaOculta
        className="justify-items-start"
      />
    ),
  }
}

type Props = {
  esquema: EsquemaDeFiltros
  // Los grupos de «Vista y opciones» (vista, alcance, vistas guardadas, «Más»…), ya filtrados por permisos. Sin ellos ni `porPagina`, no hay botón.
  opciones?: readonly GrupoDeVistaYOpciones[]
  // Al final de la barra: «Nuevo». Lo que no se usa a cada rato va en `opciones`.
  acciones?: ReactNode
  // Al pie del panel de filtros.
  pieDelPanel?: ReactNode
  // Al pie de una sección del panel (por su clave).
  accionesDeSeccion?: Readonly<Record<string, ReactNode>>
  // «Ítems por página» de este listado: lo que dibuja la página y los tamaños que ofrece (hasta su máximo). Sin esto, el
  // listado no lo ofrece. Va en «Vista y opciones»; su estado vive acá, así lo elegido sin red sale solo con el panel cerrado.
  porPagina?: PorPaginaDeLaLista
  // Arriba de la barra, dentro del listado: las pestañas de origen, la intro y las vistas de la pantalla. Así la caja de la lista descuenta su
  // alto sola, exacto desde el servidor.
  encabezado?: ReactNode
  // La lista, en su `<CajaDeLaLista>` (cada envoltorio hasta ella con `HASTA_LA_CAJA`). Adentro puede usar `useFiltrosDelListado()`.
  children: ReactNode
}

// El armazón de un listado con filtros: el botón de filtros, la búsqueda (ocupa el ancho libre), «Vista y opciones», «Nuevo», chips de lo
// que está activo y «Limpiar»; el panel al costado en escritorio (plegable) y en una hoja inferior en el celular. Desde 768 px de ancho, 600 de
// alto y 40 rem de listado (variante `caja:`) la página no se desplaza: el listado llena la ventana y la lista lo hace por dentro de su caja.
// Todo el estado vive en la URL. No sabe de ningún módulo: cada listado le pasa su esquema y sus opciones.
export function FilterShell(props: Props) {
  const {
    esquema,
    opciones = [],
    acciones,
    pieDelPanel,
    accionesDeSeccion,
    porPagina,
    encabezado,
    children,
  } = props
  const filtros = useFiltros(esquema)
  const raiz = useRef<HTMLDivElement>(null)
  const alLado = usePanelAlLado(raiz)
  const porPaginaEstado = usePorPaginaDelListado(porPagina?.valor ?? 0, filtros.aplicarPorPagina)
  const grupos = ordenarConPorPagina(opciones, grupoDePorPagina(porPagina, porPaginaEstado))
  const [opcionesAbiertas, setOpcionesAbiertas] = useState(false)
  const { plegado, botonAbierto, alPulsarFiltros } = useBotonDeFiltros(alLado, filtros)
  const hayPanel = esquema.filtros.length > 0 || pieDelPanel !== undefined
  const panel = (
    <PanelDeFiltros
      filtros={esquema.filtros}
      conModo={esquema.ordenable === true}
      secciones={esquema.secciones}
      accionesDeSeccion={accionesDeSeccion}
      pie={pieDelPanel}
    />
  )

  return (
    <ContextoDeFiltros value={filtros}>
      {/* Columna `minmax(0, 1fr)`: con una `auto` el texto sin cortar de un chip (una búsqueda de 22 letras, 403 px) fija el mínimo de la grilla y
          ensancha la página al 200 % (5a-23). */}
      <div ref={raiz} className="@container/lista">
        <div className={cn('grid grid-cols-[minmax(0,1fr)] gap-3', ALTO_DEL_LISTADO)}>
          {encabezado}
          {/* Una barra plana: cada pieza envuelve por su cuenta, a la izquierda y en el orden en que se leen (el botón de filtros, el
            buscador, «Vista y opciones», «Nuevo»); el buscador crece y llena el resto de la fila. */}
          <div data-barra-de-filtros className="flex flex-wrap items-center gap-2">
            {hayPanel ? (
              <BotonDeFiltros
                cantidad={Object.keys(filtros.valores.porClave).length}
                abierto={botonAbierto}
                alPulsar={alPulsarFiltros}
              />
            ) : null}
            {esquema.busqueda ? (
              <CampoDeBusqueda
                etiqueta={esquema.busqueda.etiqueta}
                marcador={esquema.busqueda.marcador}
                minimo={esquema.busqueda.minimo}
                valor={filtros.valores.busqueda}
                alBuscar={filtros.buscar}
              />
            ) : null}
            <VistaYOpciones grupos={grupos} alCambiarAbierto={setOpcionesAbiertas} />
            {acciones}
          </div>
          {opcionesAbiertas || !porPagina ? null : <AvisosDePorPagina estado={porPaginaEstado} />}
          <ChipsDeFiltros esquema={esquema} />
          <CuerpoDeLaLista
            conPanel={hayPanel && !plegado}
            panel={panel}
            pendiente={filtros.pendiente}
          >
            {children}
          </CuerpoDeLaLista>
        </div>
      </div>
      <HojaDeFiltros
        abierta={filtros.panelAbierto && !alLado}
        hayFiltros={filtros.hayFiltros}
        alLimpiar={filtros.limpiar}
        alCerrar={filtros.cerrarPanel}
      >
        {panel}
      </HojaDeFiltros>
    </ContextoDeFiltros>
  )
}
