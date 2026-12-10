'use client'

import type { ReactNode } from 'react'
import { EstadoError } from '@/shared/ui/estados'
import { EsqueletoDeLasTarjetas } from '../../../fichas/components/esqueleto-de-las-tarjetas'
import { FilaDeTarjetas } from '../../../fichas/components/fila-de-tarjetas'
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
  // «Compartir» de una cotización (abre su panel); nulo si no se ofrece.
  compartir: ((id: string) => void) | null
  // El «⋯» de cada tarjeta (el mismo de la lista, sin «Compartir») y los diálogos de sus acciones: un hook de `src/app` (que une lo de cada área), de nivel superior y estable, que se
  // llama siempre. Recibe las tarjetas leídas y cómo releerlas tras un cambio. Sin él, sin «⋯».
  usarMenus?: UsarMenusDeLasTarjetas
  // El diálogo de «Compartir» (`?panel=compartir&para=<id>`): se monta mientras el resumen está cerrado (abierto, lo monta el resumen). Sin él, lo trae la ficha.
  dialogos?: ReactNode
  // Lo que se dibuja sin ninguna: sin él, la frase de siempre (la ficha del lead pone la línea de su bloque con su botón).
  vacio?: ReactNode
}

// La fila de tarjetas de una ficha con sus estados: esqueleto, error con «Reintentar», vacío y las tarjetas de la lista (`TarjetaEnLaLista`, sin cliente) con «Ver más» al final. Un clic
// en una tarjeta abre el resumen sobre la ficha (`?cotizacion=`, que el servidor dibuja) y deja marcada la abierta.
export function TarjetasDeLaFicha({
  etiqueta,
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
      <EsqueletoDeLasTarjetas />
    )
  }
  if (filas.length === 0) {
    return vacio ?? <SinCotizaciones />
  }
  return (
    <>
      <FilaDeTarjetas etiqueta={etiqueta} verMas={verMas} textoDeVerMas={textoDeVerMas}>
        {filas.map((fila) => (
          <TarjetaEnLaLista
            key={fila.id}
            cotizacion={fila}
            origen={null}
            abierta={resumen.id === fila.id}
            alAbrir={() => {
              resumen.abrir(fila.id)
            }}
            menu={menus.menuDeFila?.(fila, { sinCompartir: true })}
            compartir={compartir === null ? null : () => compartir(fila.id)}
            compartirEn="boton"
            Imagen={Imagen}
            rutaDeClientes={null}
            sinCliente
            casilla={porTarjeta?.(fila.id).casilla}
            aprobar={porTarjeta?.(fila.id).aprobar}
          />
        ))}
      </FilaDeTarjetas>
      {resumen.texto === null ? (
        <>
          {dialogos}
          {menus.dialogos}
        </>
      ) : null}
    </>
  )
}
