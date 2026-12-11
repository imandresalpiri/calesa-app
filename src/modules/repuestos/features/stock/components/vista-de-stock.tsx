'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import type { ReactNode } from 'react'
import { CORTE_DE_LA_TABLA } from '@/shared/lib/ancho'
import { CLAVE_DE_CURSOR, type EsquemaDeFiltros } from '@/shared/lib/filtros'
import type { VistaDeLista } from '@/shared/lib/vista-de-lista'
import { useAlMenos } from '@/shared/ui/ancho-de-pantalla'
import { buttonVariants } from '@/shared/ui/button'
import { EstadoPaginaSinFilas, EstadoSinResultados, EstadoVacio } from '@/shared/ui/estados'
import { FilterShell, useFiltrosDelListado, type GrupoDeVistaYOpciones } from '@/shared/ui/filtros'
import { ConmutadorDeVista, ListaConPie, UnaSolaVista } from '@/shared/ui/lista'
import { Paginacion } from '@/shared/ui/paginacion'
import { useEnLinea } from '@/shared/ui/use-en-linea'
import { buscaEnLaPagina, buscarEnLaPagina } from '../../../entities/stock/filtros'
import type { FilaDeStock, PaginaDeStock } from '../../../entities/stock/listado'
import { rutaDelStockDelItem } from '../../../entities/stock/vista'
import { useAccionesDeStockPorUrl } from '../hooks/use-acciones-de-stock-por-url'
import { useVistaDelStock } from '../hooks/use-vista-del-stock'
import { AccionesDeStock, menuDeStock } from './acciones-de-stock'
import type { CampoDeProyectoDestino } from './drawer-de-reasignar'
import { TablaDeStock } from './tabla-de-stock'
import { TarjetasDeStock } from './tarjetas-de-stock'

type Props = {
  pagina: PaginaDeStock
  // `repuestos.editar`: dibuja las acciones de cada fila (vale con el proyecto de origen cerrado, D3 de 8.10-1); sin él, el «⋯» dice por qué no.
  puedeEditar: boolean
  // «Proyecto destino» de reasignar, compuesto por `src/app` (D2).
  campoDeProyecto: CampoDeProyectoDestino
  esquema: EsquemaDeFiltros
  // El instante de la lectura, ISO: «hace N días» se cuenta contra él.
  ahora: string
  // Tabla o tarjetas, lo que eligió la persona (`repuestos.stock_vista`).
  vistaPreferida: VistaDeLista | null
  // «Qué ver» de «Vista y opciones» (lo arma la página) y el ⚙ «Configurar».
  opciones: readonly GrupoDeVistaYOpciones[]
  acciones: ReactNode
}

const NOMBRE_DE_LA_VISTA: Record<VistaDeLista, string> = { tabla: 'Tabla', tarjetas: 'Tarjetas' }

// Con cursor se ofrece volver al principio (la base sólo camina hacia adelante, sin «Anterior»); con una búsqueda escrita, se dice que sólo mira lo cargado.
function DondeEstas({ hayCursor, busca }: { hayCursor: boolean; busca: boolean }) {
  const ruta = usePathname()
  const parametros = new URLSearchParams(useSearchParams())
  parametros.delete(CLAVE_DE_CURSOR)
  if (!hayCursor && !busca) return null
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-(length:--text-sm) text-(--color-ink-soft)">
      {hayCursor ? (
        <>
          <span>Estás viendo lo que entró a stock antes.</span>
          <Link
            href={`${ruta}?${parametros.toString()}` as Route}
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            Volver al principio
          </Link>
        </>
      ) : null}
      {busca ? <span>La búsqueda mira sólo los repuestos de esta página.</span> : null}
    </p>
  )
}

type PropsDelResultado = Pick<Props, 'pagina' | 'puedeEditar' | 'campoDeProyecto' | 'ahora'> & {
  preferida: VistaDeLista
}

// La lista o el estado que corresponda: sin stock, una página que se quedó sin filas, sin resultados por un filtro o la búsqueda, o los repuestos en una sola vista (la tabla desde
// `md` y tarjetas por debajo). Los paneles de las acciones salen siempre con la página entera: el ítem de un panel abierto no se pierde por lo que filtra la búsqueda.
function ResultadoDeStock({
  pagina,
  puedeEditar,
  campoDeProyecto,
  ahora,
  preferida,
}: PropsDelResultado) {
  const router = useRouter()
  const url = useAccionesDeStockPorUrl()
  const enLinea = useEnLinea()
  const hayCursor = useSearchParams().has(CLAVE_DE_CURSOR)
  const filtros = useFiltrosDelListado()
  const busca = buscaEnLaPagina(filtros.valores.busqueda)
  const filas = buscarEnLaPagina(pagina.filas, filtros.valores.busqueda)
  const abrir = (fila: FilaDeStock) => {
    router.push(rutaDelStockDelItem(fila) as Route)
  }
  const paneles = (
    <AccionesDeStock url={url} filas={pagina.filas} campoDeProyecto={campoDeProyecto} />
  )
  if (filas.length === 0) {
    return (
      <>
        <ListaConPie>
          {hayCursor && pagina.filas.length === 0 ? (
            <EstadoPaginaSinFilas />
          ) : filtros.hayFiltros ? (
            <EstadoSinResultados alLimpiar={filtros.limpiar} etiquetaDeLimpiar="Quitar filtros" />
          ) : (
            <EstadoVacio
              titulo="No hay repuestos en stock."
              descripcion="Lo que sobra de un ítem se pasa a stock desde la hoja de su proyecto."
            />
          )}
        </ListaConPie>
        {paneles}
      </>
    )
  }
  const lista = {
    filas,
    alAbrir: abrir,
    menu: (fila: FilaDeStock) => menuDeStock(fila, url, { puedeEditar, enLinea }),
    alReasignar:
      puedeEditar && enLinea
        ? (fila: FilaDeStock) => {
            url.reasignar.abrir(fila.id)
          }
        : null,
    ahora,
  }
  return (
    <>
      <ListaConPie
        arriba={<DondeEstas hayCursor={hayCursor} busca={busca} />}
        pie={<Paginacion siguiente={pagina.siguiente} anterior={null} />}
      >
        <UnaSolaVista
          preferida={preferida}
          tabla={() => <TablaDeStock {...lista} />}
          tarjetas={() => <TarjetasDeStock {...lista} />}
        />
      </ListaConPie>
      {paneles}
    </>
  )
}

// La vista «Stock» de `/repuestos` (`?vista=stock`, 8.10-3, C8): lo que sobró de los ítems, lo más nuevo primero, de a una página por cursor, con su buscador y sus filtros
// («Dónde está» y «Antigüedad») en la URL. La fila abre el ítem en la hoja de su proyecto con su panel de stock (D5). Ningún total: la base no cuenta.
export function VistaDeStock({ esquema, vistaPreferida, opciones, acciones, ...resto }: Props) {
  const vista = useVistaDelStock(vistaPreferida)
  const enEscritorio = useAlMenos(CORTE_DE_LA_TABLA)
  const grupos: GrupoDeVistaYOpciones[] = enEscritorio
    ? [
        ...opciones,
        {
          clave: 'vista',
          titulo: 'Vista',
          contenido: <ConmutadorDeVista vista={vista.vista} alCambiar={vista.cambiar} />,
          resumen: NOMBRE_DE_LA_VISTA[vista.vista],
          sinRed: 'sigue',
        },
      ]
    : [...opciones]
  return (
    <FilterShell esquema={esquema} opciones={grupos} acciones={acciones}>
      <ResultadoDeStock {...resto} preferida={vista.vista} />
    </FilterShell>
  )
}
