'use client'

import Image from 'next/image'
import { useState } from 'react'
import { cn } from 'cn'
import {
  comoSeDibuja,
  inicialDelNombre,
  type EstadoDelLogo,
  type MostrarEnElMenu,
} from '@/shared/lib/marca-del-menu'
import { GlifoNeutro } from './marca'

type Props = {
  // Nombre, logo y qué se muestra: los lee `app/` de los ajustes de la empresa y los pasa. `shared` no los busca.
  nombre: string
  mostrar: MostrarEnElMenu
  logoUrl: string | null
  // El logo para el tema oscuro: con él, cada tema dibuja el suyo por CSS (como `<Marca>`). Sin él, vale el de `logoUrl`.
  logoOscuroUrl: string | null
  // El logo es una variante elegida y no el par Principal/oscuro: lo marca `data-logo="menu"`.
  elegido?: boolean
  // La muestra de Configuración › Empresa: sin `data-logo` ni la inicial (los e2e buscan los del marco) y sin plegarse.
  muestra?: boolean
}

// El encabezado del menú lateral: el logo y el nombre que eligió la empresa (`comoSeDibuja()`). Plegado es CSS puro
// (`group-data-plegado/lateral:`, llega dibujado del servidor): sólo el logo o, sin él, la inicial en el cuadrado del glifo. Es
// cliente sólo por el `onError` del archivo: uno que no carga deja el nombre. `next/image` re-dispara el error de antes de hidratar.
export function MarcaDelMenu({ nombre, mostrar, logoUrl, logoOscuroUrl, elegido, muestra }: Props) {
  // El par que no cargó: cambiar de logo (otra URL) vuelve a intentar sin un efecto.
  const par = `${logoUrl ?? ''}|${logoOscuroUrl ?? ''}`
  const [caido, setCaido] = useState<string | null>(null)
  const dibujo = comoSeDibuja(mostrar, estadoDelLogo(caido === par, logoUrl ?? logoOscuroUrl))

  return (
    <span
      title={nombre}
      className="flex min-w-0 flex-1 items-center gap-2.5 group-data-plegado/lateral:flex-none"
    >
      {dibujo.logo === 'glifo' ? <GlifoNeutro /> : null}
      {dibujo.logo === 'propio' ? (
        <LogosPropios
          logoUrl={logoUrl}
          logoOscuroUrl={logoOscuroUrl}
          ancho={dibujo.ancho}
          marca={marcaDelLogo(muestra, elegido)}
          alCaer={() => {
            setCaido(par)
          }}
        />
      ) : null}
      {dibujo.logo === null && !muestra ? <Inicial inicial={inicialDelNombre(nombre)} /> : null}
      <span
        className={cn(
          'min-w-0 truncate text-(length:--text-base) font-semibold text-(--color-ink)',
          dibujo.nombre === 'lector' ? 'sr-only' : 'group-data-plegado/lateral:sr-only',
        )}
      >
        {nombre}
      </span>
    </span>
  )
}

function estadoDelLogo(caido: boolean, algunLogo: string | null): EstadoDelLogo {
  if (caido) return 'caido'
  return algunLogo ? 'listo' : 'ninguno'
}

function marcaDelLogo(muestra?: boolean, elegido?: boolean): 'par' | 'menu' | null {
  if (muestra) return null
  return elegido ? 'menu' : 'par'
}

// El archivo, o el par claro/oscuro que el tema elige por CSS. Sin el claro (sólo hay el oscuro), el glifo en el tema claro.
// `ancho`: alto fijo y ancho hasta el del menú con su proporción («Sólo el logo»); plegado vuelve al cuadrado.
function LogosPropios({
  logoUrl,
  logoOscuroUrl,
  ancho,
  marca,
  alCaer,
}: {
  logoUrl: string | null
  logoOscuroUrl: string | null
  ancho: boolean
  // `data-logo`: `claro`/`oscuro` para el par de siempre, `menu` para una variante elegida; nulo en la muestra.
  marca: 'par' | 'menu' | null
  alCaer: () => void
}) {
  const claro = logoOscuroUrl ? 'dark:hidden' : undefined
  const piel = ancho
    ? 'h-7 w-full max-w-full object-contain object-left group-data-plegado/lateral:w-7 group-data-plegado/lateral:object-center'
    : 'size-7 rounded-(--radius-sm) object-contain'
  const datos = (cual: 'claro' | 'oscuro') =>
    marca ? { 'data-logo': marca === 'menu' ? 'menu' : cual } : {}
  const lado = { width: ancho ? 148 : 28, height: 28 }

  return (
    <>
      {logoUrl ? (
        <Image
          src={logoUrl}
          alt=""
          {...lado}
          unoptimized
          onError={alCaer}
          className={cn('shrink-0', piel, claro)}
          {...datos('claro')}
        />
      ) : (
        <GlifoNeutro className={claro} />
      )}
      {logoOscuroUrl ? (
        <Image
          src={logoOscuroUrl}
          alt=""
          {...lado}
          unoptimized
          onError={alCaer}
          className={cn('hidden shrink-0 dark:block', piel)}
          {...datos('oscuro')}
        />
      ) : null}
    </>
  )
}

// Sin logo a la vista («Sólo el nombre» o un archivo que no cargó), plegado queda la inicial en el cuadrado del glifo; sin nombre, el glifo.
function Inicial({ inicial }: { inicial: string }) {
  if (!inicial) return <GlifoNeutro className="hidden group-data-plegado/lateral:block" />
  return (
    <span
      aria-hidden
      data-inicial={inicial}
      className="hidden size-7 shrink-0 items-center justify-center rounded-[22%] bg-(--color-primario) text-(length:--text-sm) font-semibold text-(--color-sobre-primario) group-data-plegado/lateral:flex"
    >
      {inicial}
    </span>
  )
}
