'use client'

import { useMemo, useState } from 'react'
import { formatearNumero } from '@/shared/lib/formato'
import { TAMANO_DE_PAGINA_POR_DEFECTO } from '@/shared/lib/paginacion'
import { Aviso } from '@/shared/ui/aviso'
import { Button } from '@/shared/ui/button'
import { EstadoError } from '@/shared/ui/estados/estado-error'
import { EstadoSinResultados } from '@/shared/ui/estados/estado-sin-resultados'
import { EstadoVacio } from '@/shared/ui/estados/estado-vacio'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { useRegional } from '@/shared/ui/regional'
import type { ColumnaDelCatalogo } from '../../../../../entities/catalogo-de-tablas'
import {
  MAXIMO_DE_FILAS_OCULTAS_EN_EL_LIVE,
  MAXIMO_DE_FILAS_PARA_EL_LIVE,
  type FilaOculta,
} from '../../../../../entities/diseno'
import { TOPE_DE_FILAS_OCULTAS } from '../../../../../entities/diseno/edicion-de-la-ayuda-en-el-live'
import {
  claveDeLaFila,
  etiquetaDeLaFila,
  filaParaOcultar,
  filasQueFaltan,
  paginaDeFilas,
  type FilaConEtiqueta,
  type FilaDeLaTabla,
} from '../../../../../entities/diseno/filas-en-el-live'
import {
  columnasMostradas,
  type BloqueDeTabla,
} from '../../../../../entities/diseno/tabla-del-bloque'
import { useFilasDeLaTabla } from '../../../hooks/use-filas-de-la-tabla'
import { ALTO_DE_LAS_FILAS, EsqueletoDeLasFilas, LINEA_DEL_TOPE } from './esqueleto-de-las-filas'
import { CasillaDelLive } from './visible-en-el-live'

export type Props = {
  nombre: string
  tablaId: string
  bloque: BloqueDeTabla
  // Las columnas de la tabla en el catálogo: la casilla de cada fila dice los valores de las que muestra el bloque.
  columnas: readonly ColumnaDelCatalogo[]
  ocupado: boolean
  alCambiar: (filas: readonly FilaOculta[], visibles: boolean) => void
  alQuitarLasQueFaltan: (presentes: readonly FilaDeLaTabla[]) => void
}

export const SIN_LEER_LAS_FILAS = 'No pudimos leer las filas.'
export const TABLA_SIN_FILAS = 'Esta tabla no tiene filas.'
export const NINGUNA_FILA_COINCIDE = 'Ninguna fila coincide con la búsqueda.'
export const NO_SE_PUEDE_OCULTAR = '(no se puede ocultar)'
const sinFilasPorElegir = (n: string) =>
  `Esta tabla pasa de ${n} filas: sus filas no se eligen aquí.`
const queFaltan = (n: number, numero: string) =>
  n === 1
    ? 'Hay 1 fila oculta que ya no está en la tabla (cambió o se quitó).'
    : `Hay ${numero} filas ocultas que ya no están en la tabla (cambiaron o se quitaron).`

const caja = `${ALTO_DE_LAS_FILAS} overflow-y-auto rounded-(--radius-md) border border-(--color-line)`
const boton = 'min-h-11 md:min-h-8'

// Las filas de la página para guardarlas (las que el diseño no puede guardar quedan fuera).
const guardables = (filas: readonly FilaConEtiqueta[]) =>
  filas.map((f) => filaParaOcultar(f.fila)).filter((f): f is FilaOculta => f !== null)

// La lista de una página: una casilla «Se ve en el Live» por fila (desmarcada, en el Live no llega). Una que no se puede guardar no se apaga.
function ListaDeFilas({
  filas,
  ocultas,
  enTope,
  ocupado,
  alCambiar,
}: Pick<Props, 'ocupado' | 'alCambiar'> & {
  filas: readonly FilaConEtiqueta[]
  ocultas: ReadonlySet<string>
  enTope: boolean
}) {
  return (
    <ul className="grid grid-cols-[minmax(0,1fr)] px-2 py-1">
      {filas.map(({ fila, etiqueta }) => {
        const clave = claveDeLaFila(fila)
        const visible = !ocultas.has(clave)
        const guardable = filaParaOcultar(fila)
        const texto = etiqueta.trim() === '' ? '—' : etiqueta
        return (
          <li key={clave} className="min-w-0">
            <CasillaDelLive
              etiqueta={guardable === null ? `${texto} ${NO_SE_PUEDE_OCULTAR}` : texto}
              visible={visible}
              deshabilitada={ocupado || (visible && (guardable === null || enTope))}
              alCambiar={(marcada) => {
                if (guardable !== null) {
                  alCambiar([guardable], marcada)
                }
              }}
            />
          </li>
        )
      })}
    </ul>
  )
}

type Vista = ReturnType<typeof paginaDeFilas>

// Con más de una página: la búsqueda arriba y, abajo, Anterior y Siguiente con «Ocultar las de esta página» y «Mostrar las de esta página».
function Paginas({
  vista,
  ocultas,
  enTope,
  ocupado,
  alCambiar,
  alIr,
}: Pick<Props, 'ocupado' | 'alCambiar'> & {
  vista: Vista
  ocultas: ReadonlySet<string>
  enTope: boolean
  alIr: (pagina: number) => void
}) {
  const visibles = vista.filas.filter((f) => !ocultas.has(claveDeLaFila(f.fila)))
  const escondidas = vista.filas.filter((f) => ocultas.has(claveDeLaFila(f.fila)))
  return (
    <div className="flex min-w-0 flex-wrap gap-2">
      <Button
        variant="outline"
        className={boton}
        disabled={!vista.hayAnterior}
        onClick={() => {
          alIr(vista.pagina - 1)
        }}
      >
        Anterior
      </Button>
      <Button
        variant="outline"
        className={boton}
        disabled={!vista.haySiguiente}
        onClick={() => {
          alIr(vista.pagina + 1)
        }}
      >
        Siguiente
      </Button>
      <Button
        variant="outline"
        className={boton}
        disabled={ocupado || enTope || guardables(visibles).length === 0}
        onClick={() => {
          alCambiar(guardables(visibles), false)
        }}
      >
        Ocultar las de esta página
      </Button>
      <Button
        variant="outline"
        className={boton}
        disabled={ocupado || escondidas.length === 0}
        onClick={() => {
          alCambiar(guardables(escondidas), true)
        }}
      >
        Mostrar las de esta página
      </Button>
    </div>
  )
}

// Las columnas con que se nombra cada fila: las que muestra el bloque, en el orden del catálogo.
function columnasDeLaEtiqueta(bloque: BloqueDeTabla, columnas: readonly ColumnaDelCatalogo[]) {
  const mostradas = new Set(
    columnasMostradas(
      bloque,
      columnas.map((c) => c.clave),
    ).map((m) => m.columna),
  )
  return columnas.filter((c) => mostradas.has(c.clave))
}

// Las filas leídas: el aviso de las ocultas que ya no están, la búsqueda y las páginas si pasan de una, la lista y la línea del tope.
function FilasLeidas(props: Props & { filas: readonly FilaDeLaTabla[] }) {
  const { nombre, bloque, columnas, filas, alQuitarLasQueFaltan } = props
  const { locale } = useRegional()
  const [filtro, setFiltro] = useState('')
  const [pagina, setPagina] = useState(0)
  const etiquetadas = useMemo(() => {
    const deLaEtiqueta = columnasDeLaEtiqueta(bloque, columnas)
    return filas.map((fila) => ({ fila, etiqueta: etiquetaDeLaFila(fila, deLaEtiqueta, locale) }))
  }, [bloque, columnas, filas, locale])
  const lista = bloque.filas_ocultas_en_live ?? []
  const ocultas = new Set(lista.map(claveDeLaFila))
  const faltan = filasQueFaltan(lista, filas).length
  const enTope = lista.length >= MAXIMO_DE_FILAS_OCULTAS_EN_EL_LIVE
  const conPaginas = filas.length > TAMANO_DE_PAGINA_POR_DEFECTO
  const vista = paginaDeFilas(etiquetadas, filtro, pagina, TAMANO_DE_PAGINA_POR_DEFECTO)
  const comun = { ocultas, enTope, ocupado: props.ocupado, alCambiar: props.alCambiar }
  return (
    <div className="grid min-w-0 gap-2">
      {faltan === 0 ? null : (
        <Aviso tono="aviso">
          <p>{queFaltan(faltan, formatearNumero(faltan, { locale, decimales: 0 }))}</p>
          <Button
            variant="outline"
            className={`${boton} mt-2`}
            disabled={props.ocupado}
            onClick={() => {
              alQuitarLasQueFaltan(filas)
            }}
          >
            Quitarlas de la lista
          </Button>
        </Aviso>
      )}
      {conPaginas ? (
        <div className="grid min-w-0 gap-1.5">
          <Label htmlFor={`${nombre}-buscar-fila`}>Buscar una fila</Label>
          <Input
            id={`${nombre}-buscar-fila`}
            type="search"
            className="h-11 md:h-9"
            value={filtro}
            onChange={(e) => {
              setFiltro(e.target.value)
              setPagina(0)
            }}
          />
        </div>
      ) : null}
      <div className={caja}>
        {filas.length === 0 ? (
          <EstadoVacio compacto titulo={TABLA_SIN_FILAS} />
        ) : vista.filas.length === 0 ? (
          <EstadoSinResultados
            descripcion={NINGUNA_FILA_COINCIDE}
            etiquetaDeLimpiar="Limpiar búsqueda"
            alLimpiar={() => {
              setFiltro('')
            }}
          />
        ) : (
          <ListaDeFilas {...comun} filas={vista.filas} />
        )}
      </div>
      {conPaginas ? <Paginas {...comun} vista={vista} alIr={setPagina} /> : null}
      <p
        role="status"
        className={`${LINEA_DEL_TOPE} text-(length:--text-sm) text-(--color-ink-soft)`}
      >
        {enTope ? TOPE_DE_FILAS_OCULTAS : ''}
      </p>
    </div>
  )
}

// Las filas de la tabla del bloque, para elegir las que esconde en el Live: se leen al montar (el código llega diferido, con el inspector de la tabla).
// Más de 2.000 no se eligen aquí; las que ya estaban ocultas se pueden volver a mostrar todas.
export function FilasEnElLive(props: Props) {
  const { lectura, reintentar } = useFilasDeLaTabla(props.tablaId)
  const { locale } = useRegional()
  if (lectura.estado === 'leyendo') return <EsqueletoDeLasFilas />
  if (lectura.estado === 'fallo') {
    return (
      <div className={`${caja} grid place-items-center`}>
        <EstadoError compacto titulo={SIN_LEER_LAS_FILAS} alReintentar={reintentar} />
      </div>
    )
  }
  if (!lectura.dato.hayMas) return <FilasLeidas {...props} filas={lectura.dato.filas} />
  const tope = formatearNumero(MAXIMO_DE_FILAS_PARA_EL_LIVE, { locale, decimales: 0 })
  return (
    <div className="grid min-w-0 gap-2">
      <p className="text-(length:--text-sm) text-(--color-ink-soft)">{sinFilasPorElegir(tope)}</p>
      {(props.bloque.filas_ocultas_en_live ?? []).length === 0 ? null : (
        <Button
          variant="outline"
          className={`${boton} w-fit`}
          disabled={props.ocupado}
          onClick={() => {
            props.alQuitarLasQueFaltan([])
          }}
        >
          Volver a mostrar todas
        </Button>
      )}
    </div>
  )
}
