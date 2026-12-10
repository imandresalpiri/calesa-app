'use client'

import { useRouter } from 'next/navigation'
import type { ReactNode } from 'react'
import type {
  CompartirDe,
  MenuDeFila,
  MenuDeUnaFila,
} from '@/modules/cotizaciones/pantallas/listado'
import { DialogoDeAprobarPrivada } from '@/modules/cotizaciones/pantallas/aprobada-listado'
import { DialogosDeMarcasDeLaFila } from '@/modules/cotizaciones/pantallas/comentarios-listado'
import {
  DialogoDeMarcarFinalDeLaFila,
  DialogoDeQuitarFinalDeLaFila,
} from '@/modules/cotizaciones/pantallas/final-listado'
import {
  DialogoDeCompartirDeLaFila,
  useAbrirCompartirDeLaFila,
} from '@/modules/cotizaciones/pantallas/tarjeta-compartir'
import { ConAyudasDeLaFinal } from './final/con-ayudas-de-la-final'
import { MenuDeLaFila } from './menu-de-la-fila'
import { useAccionesDeLaLista } from './use-acciones-de-la-lista'

type Fila = { id: string; numero: number }

type Opciones = {
  // Tras aprobar, hacer privada o pública y enviar a la papelera (quien lee sus filas aparte las vuelve a leer).
  alCambiar?: () => void
  // Falso si la pantalla ya monta `DialogoDeCompartirDeLaFila` (la ficha del vehículo, en sus paneles): uno solo por pantalla.
  conDialogoDeCompartir?: boolean
}

// Lo que el listado y el resumen de una ficha comparten de las acciones de una cotización: el «⋯» de cada fila (`menuDeFila`), «Compartir» de la barra del resumen y de la imagen de la tarjeta de la lista (`compartirDe`, nulo sin
// la oferta del «⋯»), el refresco tras aprobar desde «De este vehículo» y los diálogos del «⋯» montados una vez (compartir, marcar final, reportar y moderar:
// `?panel=…&para=<id>`). `filas` son las cotizaciones sobre las que se ofrece algo; `menus`, lo que el servidor leyó de cada una.
export function useMenusDeLasFilas(
  filas: readonly Fila[],
  menus: Readonly<Record<string, MenuDeUnaFila>>,
  { alCambiar, conDialogoDeCompartir = true }: Opciones = {},
): {
  menuDeFila: MenuDeFila
  compartirDe: CompartirDe
  alCambiarLaAprobada: () => void
  dialogos: ReactNode
} {
  const acciones = useAccionesDeLaLista(filas, menus, alCambiar)
  const router = useRouter()
  const abrirCompartir = useAbrirCompartirDeLaFila()
  return {
    // «Compartir» fuera del «⋯»: lo que éste ofrece, con el mismo panel.
    compartirDe: (fila) =>
      menus[fila.id]?.ofertas.compartir === undefined
        ? null
        : () => {
            abrirCompartir(fila.id)
          },
    // Aprobar desde «De este vehículo» del resumen cambia la insignia de otras filas: la pantalla no tiene nada tipeado y se refresca (como «Aprobar» del «⋯»).
    alCambiarLaAprobada: () => {
      router.refresh()
      alCambiar?.()
    },
    menuDeFila: (fila, opciones) => {
      const menu = menus[fila.id]
      return menu === undefined ? null : (
        <MenuDeLaFila
          cotizacion={fila}
          menu={menu}
          sinCompartir={opciones?.sinCompartir === true}
          conBorde={opciones?.conBorde === true}
          finalArriba={opciones?.finalArriba === true}
          favorita={acciones.esFavorita(fila.id)}
          enCurso={acciones.enCurso(fila.id)}
          acciones={acciones.accionesDe(fila, menu)}
        />
      )
    },
    dialogos: (
      <>
        {conDialogoDeCompartir ? <DialogoDeCompartirDeLaFila /> : null}
        <ConAyudasDeLaFinal>
          <DialogoDeMarcarFinalDeLaFila
            alHecho={alCambiar}
            de={(id) => {
              const fila = filas.find((una) => una.id === id)
              return fila === undefined || menus[id]?.ofertas.final === undefined
                ? null
                : { numero: fila.numero, privada: menus[id].privada === true }
            }}
          />
          <DialogoDeQuitarFinalDeLaFila
            alHecho={alCambiar}
            de={(id) => {
              const fila = filas.find((una) => una.id === id)
              const menu = menus[id]
              return fila === undefined || menu?.ofertas['quitar-final'] === undefined
                ? null
                : { numero: fila.numero, actualizadoEn: menu.actualizadoEn }
            }}
          />
        </ConAyudasDeLaFinal>
        <DialogosDeMarcasDeLaFila datos={acciones.datosDeMarcas} />
        <DialogoDeAprobarPrivada
          desde="fila"
          de={(id) => {
            const fila = filas.find((una) => una.id === id)
            const menu = menus[id]
            return fila === undefined || menu?.ofertas.aprobar === undefined
              ? null
              : acciones.pedidoDeAprobar(fila, menu)
          }}
          focoAlCerrar={menuDeLaFila}
        />
      </>
    ),
  }
}

// El «⋯» de esa fila (la tabla y las tarjetas lo dibujan las dos: se busca el que se ve): a él vuelve el foco al cerrar la pregunta de aprobar una privada.
function menuDeLaFila(id: string): HTMLElement | boolean {
  const menus = document.querySelectorAll<HTMLElement>(`[data-mas-acciones="${id}"]`)
  return Array.from(menus).find((menu) => menu.offsetParent !== null) ?? true
}
