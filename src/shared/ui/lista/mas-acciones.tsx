'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { useState, type ReactNode, type Ref } from 'react'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLinkItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../dropdown-menu'
import type { AccionDeMenu } from './acciones'
import { ID_DEL_ICONO_MAS_ACCIONES, IconoDeLista } from './simbolos-de-lista'

// Alto de un renglón del menú: cómodo para el dedo en el celular, compacto con mouse.
const RENGLON = 'min-h-11 md:min-h-8'

type Props = {
  // De qué: «Más acciones de Ana Rojas». Es el nombre accesible del botón, igual en toda la app.
  nombre: string
  // El nombre accesible entero, sólo para un «⋯» que no es de una fila ni de una ficha (el del menú lateral): lo que cuenta «⋯ de la lista» por su
  // nombre («Más acciones de …») no lo toma por uno de la pantalla.
  rotulo?: string
  // Las líneas, ya filtradas por lo que la persona puede hacer y en su orden (la lista es del módulo, en `entities/`).
  acciones: readonly AccionDeMenu[]
  // Identifica este botón en el DOM (`data-mas-acciones`): un modal que se abre desde el menú le devuelve el foco al que se ve.
  id?: string
  // Para anclar contra el botón lo que se abre después (el selector de etiquetas).
  botonRef?: Ref<HTMLButtonElement>
  // El «⋯» de una cabecera (el resumen, la ficha), al lado de botones con borde: con borde y de 44 px en el celular, como ellos.
  conBorde?: boolean
  // Se abrió el menú: el kanban lee el lead a pedido, no una vez por tarjeta.
  alAbrir?: () => void
  // Lo que se abre desde el menú, junto al botón (un selector que se ancla a él).
  children?: ReactNode
}

function Linea({ accion, alElegir }: { accion: AccionDeMenu; alElegir: (clave: string) => void }) {
  switch (accion.tipo) {
    case 'separador':
      return <DropdownMenuSeparator />
    case 'nota':
      // Un párrafo y no una etiqueta de menú: esas sólo valen dentro de un grupo.
      return (
        <p className="px-1.5 py-1.5 text-(length:--text-xs) text-(--color-ink-faint)">
          {accion.texto}
        </p>
      )
    case 'enlace':
      // Un `<a href>` de Next: un clic navega sin recargar y cierra el menú; Ctrl, Cmd o el botón del medio abren otra pestaña, como cualquier enlace.
      return (
        <DropdownMenuLinkItem
          className={RENGLON}
          closeOnClick
          render={<Link href={accion.href as Route} />}
        >
          {accion.icono}
          {accion.etiqueta}
        </DropdownMenuLinkItem>
      )
    case 'casilla':
      return (
        <DropdownMenuCheckboxItem
          className={RENGLON}
          checked={accion.marcada}
          disabled={accion.deshabilitada ?? false}
          closeOnClick={accion.cierra ?? false}
          onCheckedChange={accion.alCambiar}
        >
          {accion.etiqueta}
        </DropdownMenuCheckboxItem>
      )
    case 'accion':
      return (
        <DropdownMenuItem
          className={accion.principal ? `${RENGLON} font-semibold` : RENGLON}
          data-principal={accion.principal ? '' : undefined}
          variant={accion.destructiva ? 'destructive' : 'default'}
          disabled={accion.deshabilitada ?? false}
          onClick={() => {
            alElegir(accion.clave)
          }}
        >
          {accion.icono}
          {accion.etiqueta}
        </DropdownMenuItem>
      )
  }
}

// El «⋯» de una fila, una tarjeta, un resumen o una ficha (3 nodos: el botón, su `<svg>` y el `<use>` del símbolo que monta el layout,
// `simbolos-de-lista.tsx`; sin envoltorio: el botón se pega a la derecha con `ml-auto`): un botón de 44 px en el celular y en una tarjeta de la lista (la
// `<EsquinaDeAcciones>` define `--tamano-del-mas`), 32 en una fila desde `md`, y sus líneas en el
// orden que dice el módulo. Nada de lo que pasa adentro abre la fila de la lista (los clics no suben: `esClicPropio` ve el botón, y
// el menú se dibuja en un portal). Lo que abre algo encima (`despuesDeCerrar`) espera a que el menú termine de cerrarse: si no, el
// foco que vuelve al botón lo cierra.
export function MasAcciones({
  nombre,
  rotulo,
  acciones,
  id,
  botonRef,
  alAbrir,
  conBorde = false,
  children,
}: Props) {
  const [pendiente, setPendiente] = useState<string | null>(null)

  function elegir(clave: string) {
    const accion = acciones.find((a) => a.tipo === 'accion' && a.clave === clave)
    if (accion?.tipo !== 'accion') {
      return
    }
    if (accion.despuesDeCerrar) {
      setPendiente(clave)
    } else {
      accion.alElegir()
    }
  }

  return (
    <>
      <DropdownMenu
        onOpenChange={(abierto) => {
          if (abierto) {
            alAbrir?.()
          }
        }}
        onOpenChangeComplete={(abierto) => {
          if (abierto || pendiente === null) {
            return
          }
          setPendiente(null)
          const accion = acciones.find((a) => a.tipo === 'accion' && a.clave === pendiente)
          if (accion?.tipo === 'accion') {
            accion.alElegir()
          }
        }}
      >
        <DropdownMenuTrigger
          ref={botonRef}
          aria-label={rotulo ?? `Más acciones de ${nombre}`}
          data-mas-acciones={id}
          className={`flex size-[44px] items-center justify-center rounded-(--radius-md) outline-none hover:bg-(--color-surface-3) focus-visible:shadow-(--shadow-focus) ${conBorde ? 'border border-(--color-line) md:size-9' : 'ml-auto md:size-[var(--tamano-del-mas,2rem)]'}`}
        >
          <IconoDeLista id={ID_DEL_ICONO_MAS_ACCIONES} />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          {acciones.map((accion) => (
            <Linea key={accion.clave} accion={accion} alElegir={elegir} />
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {children}
    </>
  )
}
