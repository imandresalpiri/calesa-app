'use client'

import type { ReactNode } from 'react'
import { EstadoError } from '@/shared/ui/estados'
import { marcaDeLaTarjeta, type DatosDeLaTarjeta } from '../../../../entities/tarjetas-de-la-ficha'
import { EsqueletoDeLasTarjetas } from '../../../fichas/components/esqueleto-de-las-tarjetas'
import { FilaConDestacada } from '../../../fichas/components/fila-con-destacada'
import { SinCotizaciones } from '../../../fichas/components/sin-cotizaciones'
import type { PropsDeLasTarjetasDeLaFicha } from '../../../fichas/components/tipos'
import { useQuitarElVisorRetirado } from '../../hooks/use-quitar-el-visor-retirado'
import { useResumenDeCotizacion } from '../../hooks/use-resumen-de-cotizacion'
import { TarjetaEnLaLista } from '../tarjeta-en-la-lista'
import type { ImagenDeLaFila, MenuDeFila } from '../tipos'

export type MenusDeLasTarjetas = { menuDeFila: MenuDeFila | undefined; dialogos: ReactNode }
export type UsarMenusDeLasTarjetas = (
  filas: readonly { id: string; numero: number }[],
  alReleer: () => void,
) => MenusDeLasTarjetas

const SIN_MENUS: UsarMenusDeLasTarjetas = () => ({ menuDeFila: undefined, dialogos: null })

export type PropsDeTarjetasDeLaFicha = PropsDeLasTarjetasDeLaFicha & {
  // La imagen de la tarjeta (del área `tarjeta`, por hueco: el área no la importa).
  Imagen: ImagenDeLaFila
  // «Compartir» de una cotización al tocar su imagen (abre su panel); nulo si no se ofrece.
  compartir: ((id: string) => void) | null
  // El «⋯» de cada tarjeta (el mismo de la lista) y los diálogos de sus acciones: un hook de `src/app` (que une lo de cada área), de nivel superior y estable, que se
  // llama siempre. Recibe las tarjetas leídas y cómo releerlas tras un cambio. Sin él, sin «⋯».
  usarMenus?: UsarMenusDeLasTarjetas
  // El diálogo de «Compartir» (`?panel=compartir&para=<id>`): se monta mientras el resumen está cerrado (abierto, lo monta el resumen). Sin él, lo trae la ficha.
  dialogos?: ReactNode
  // Lo que se dibuja sin ninguna: sin él, la frase de siempre (la ficha del lead pone la línea de su bloque con su botón).
  vacio?: ReactNode
}

type PropsDeUna = Pick<PropsDeTarjetasDeLaFicha, 'Imagen' | 'compartir' | 'porTarjeta'> & {
  fila: DatosDeLaTarjeta
  abierta: boolean
  alAbrir: (id: string) => void
  menu: ReactNode
}

// Una tarjeta de la ficha, en la fila o en la ranura: la de la lista, sin cliente y con la marca de final o aprobada.
function TarjetaDeLaFicha({
  fila,
  abierta,
  alAbrir,
  menu,
  compartir,
  Imagen,
  porTarjeta,
}: PropsDeUna) {
  const suyo = porTarjeta?.(fila.id)
  return (
    <TarjetaEnLaLista
      cotizacion={fila}
      origen={null}
      abierta={abierta}
      alAbrir={() => {
        alAbrir(fila.id)
      }}
      menu={menu}
      compartir={compartir === null ? null : () => compartir(fila.id)}
      Imagen={Imagen}
      rutaDeClientes={null}
      sinCliente
      casilla={suyo?.casilla}
      aprobar={suyo?.aprobar}
      marca={marcaDeLaTarjeta(fila)}
    />
  )
}

// La fila de tarjetas de una ficha con sus estados: esqueleto, error con «Reintentar», vacío y las tarjetas de la lista (`TarjetaEnLaLista`, sin cliente) con «Ver más» al final. Un clic
// en una tarjeta abre el resumen sobre la ficha (`?cotizacion=`, que el servidor dibuja) y deja marcada la abierta. La final y la aprobada llevan su marca y, con
// `etiquetaDeLaDestacada`, una de ellas va en la ranura fija (`separarLaDestacada()`).
export function TarjetasDeLaFicha({
  etiqueta,
  etiquetaDeLaDestacada,
  bajoLaDestacada,
  tituloDelError,
  lectura,
  filas,
  verMas,
  textoDeVerMas,
  porTarjeta,
  Imagen,
  compartir,
  usarMenus = SIN_MENUS,
  dialogos,
  vacio,
}: PropsDeTarjetasDeLaFicha) {
  const resumen = useResumenDeCotizacion({ delServidor: true })
  useQuitarElVisorRetirado()
  const menus = usarMenus(filas, lectura.alReleer ?? lectura.alReintentar)
  if (!lectura.leida) {
    return lectura.fallo ? (
      <div role="alert">
        <EstadoError titulo={tituloDelError} alReintentar={lectura.alReintentar} compacto />
      </div>
    ) : (
      <EsqueletoDeLasTarjetas
        sinPie={porTarjeta === undefined}
        sinRanura={etiquetaDeLaDestacada === undefined}
      />
    )
  }
  if (filas.length === 0) {
    return vacio ?? <SinCotizaciones />
  }
  const tarjeta = (fila: DatosDeLaTarjeta) => (
    <TarjetaDeLaFicha
      key={fila.id}
      fila={fila}
      abierta={resumen.id === fila.id}
      alAbrir={resumen.abrir}
      menu={menus.menuDeFila?.(fila, { finalArriba: true })}
      compartir={compartir}
      Imagen={Imagen}
      porTarjeta={porTarjeta}
    />
  )
  return (
    <>
      <FilaConDestacada
        etiqueta={etiqueta}
        etiquetaDeLaDestacada={etiquetaDeLaDestacada}
        bajoLaDestacada={bajoLaDestacada}
        filas={filas}
        verMas={verMas}
        textoDeVerMas={textoDeVerMas}
        tarjeta={tarjeta}
      />
      {resumen.texto === null ? (
        <>
          {dialogos}
          {menus.dialogos}
        </>
      ) : null}
    </>
  )
}
