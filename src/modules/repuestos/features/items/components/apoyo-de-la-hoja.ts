import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useEliminarItemPorUrl } from '../hooks/use-eliminar-item-por-url'
import { useImagenesPorUrl } from '../hooks/use-imagenes-por-url'
import { useNuevoItemPorUrl } from '../hooks/use-nuevo-item-por-url'
import type { AccionDeMenu } from '@/shared/ui/lista'
import { accionesDelItem } from '../../../entities/items/acciones'
import type { FilaDeLaHoja } from '../../../entities/items/hoja'
import type { useHojaDeItems } from '../hooks/use-hoja-de-items'
import type { ApoyoDeLaLista } from './apoyo-de-la-tabla'
import type { ContextoDeLaHoja } from './contexto-de-la-hoja'
import type { Url } from './drawers-de-la-hoja'
import type { HuecoDeLaHoja } from './hueco-de-la-hoja'
import type { PropsDeLaHoja } from './props-de-la-hoja'

export const ignorar = () => undefined

// Las acciones del «⋯» de cada fila: Imágenes, las del hueco (Stock, Mover a…) y Eliminar.
export function useAccionesDeLaFila(url: Url, editable: boolean, hueco: HuecoDeLaHoja | undefined) {
  const { imagenes, eliminacion } = url
  return (fila: FilaDeLaHoja): readonly AccionDeMenu[] =>
    accionesDelItem(
      {
        editable,
        alImagenes: () => {
          imagenes.abrir(fila.id)
        },
        alEliminar: () => {
          eliminacion.abrir(fila.id)
        },
      },
      hueco?.accionesDeFila(fila) ?? [],
    )
}

// El «⋯» del panel del ítem repite el de la tarjeta, sin «Mover a…» (el panel ya trae el botón del siguiente).
export function useAccionesDelPanel(url: Url, editable: boolean, hueco: HuecoDeLaHoja | undefined) {
  const accionesDeLaFila = useAccionesDeLaFila(url, editable, hueco)
  return (fila: FilaDeLaHoja): readonly AccionDeMenu[] =>
    accionesDeLaFila(fila).filter((accion) => accion.tipo !== 'accion' || accion.clave !== 'mover')
}

type Abierto = { id: string; ancla: HTMLElement }

type Hoja = ReturnType<typeof useHojaDeItems>

// El popover «Transporte del repuesto» de la celda que se tocó: qué ítem y qué botón lo ancla, y cómo se dibuja.
export function useTransporteAbierto(
  hoja: Hoja,
  hueco: HuecoDeLaHoja | undefined,
  editable: boolean,
) {
  const router = useRouter()
  const [abierto, setAbierto] = useState<Abierto | null>(null)
  const fila = hoja.filas.find((f) => f.id === abierto?.id)
  const abrir = hueco?.transporte
    ? (f: FilaDeLaHoja, ancla: HTMLElement) => {
        setAbierto({ id: f.id, ancla })
      }
    : null
  const popover =
    hueco?.transporte && abierto && fila
      ? hueco.transporte({
          fila,
          ancla: abierto.ancla,
          editable,
          alCerrar: () => {
            setAbierto(null)
          },
          alGuardar: () => {
            router.refresh()
          },
        })
      : null
  return { abrir, popover }
}

type Entorno = {
  props: PropsDeLaHoja
  hoja: Hoja
  url: Url
  editable: boolean
  editableAhora: boolean
  monedaPorDefecto: string | null
  alAbrirTransporte: ApoyoDeLaLista['alAbrirTransporte']
}

// Lo que cada celda necesita de la hoja (`contexto`) y de lo que la rodea (`apoyo`): proveedores, fechas del proyecto, abrir el ítem y su «⋯».
export function useApoyoDeLaHoja(e: Entorno): {
  contexto: ContextoDeLaHoja
  apoyo: ApoyoDeLaLista
} {
  const { props, hoja, hueco } = { ...e, hueco: e.props.hueco }
  const contexto: ContextoDeLaHoja = {
    editable: e.editableAhora,
    catalogos: props.catalogos,
    monedas: props.monedas,
    monedaPorDefecto: e.monedaPorDefecto,
    errores: hoja.errores,
    guardar: hoja.guardar,
    alConfirmarNumero: hoja.alConfirmarNumero,
    alReiniciar: hoja.alReiniciar,
  }
  const acciones = useAccionesDeLaFila(e.url, e.editable, hueco)
  const apoyo: ApoyoDeLaLista = {
    contexto,
    proveedores: props.proveedores,
    ahora: props.ahora,
    zona: props.zona,
    apVenceEl: props.apVenceEl,
    llegadaDelVehiculo: props.llegadaDelVehiculo,
    alAbrir: hueco?.item.abrir ?? ignorar,
    acciones,
    siguiente: (fila) => hueco?.pasoDeFila?.(fila) ?? null,
    alAbrirTransporte: e.alAbrirTransporte,
  }
  return { contexto, apoyo }
}

// Lo que la hoja guarda en la URL: el ítem que se elimina, el de sus imágenes, el formulario de uno nuevo y el panel abierto (`?item=`).
export function useUrlDeLaHoja(
  hoja: Hoja,
  {
    editable,
    llena,
    hueco,
  }: { editable: boolean; llena: boolean; hueco: HuecoDeLaHoja | undefined },
): Url {
  return {
    eliminacion: useEliminarItemPorUrl(hoja.filas, editable),
    imagenes: useImagenesPorUrl(hoja.filas),
    nuevo: useNuevoItemPorUrl({ editable, llena }),
    idAbierto: hueco?.item.abierto ?? null,
  }
}
