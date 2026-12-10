'use client'

import { CarFrontIcon, ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import Image from 'next/image'
import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { cn } from 'cn'
import { contador, vecina, type ImagenDelVisor } from './tipos'
import { useCarrusel, type PedidoDelCarrusel } from './use-carrusel'
import { VisorDeImagenes } from './visor-de-imagenes'

const UMBRAL_DEL_GESTO = 40

type Props = PedidoDelCarrusel & {
  // `carrusel`: flechas, puntos y gesto en el lugar (tarjeta, cabecera). `abrir`: un lugar chico (la fila de una tabla) que sólo abre el visor.
  modo?: 'carrusel' | 'abrir'
  vacio: ReactNode
  // Qué hace tocar la foto en vez de abrir el visor (la ficha completa del vehículo).
  alTocar?: AlTocarLaFoto | undefined
  className?: string
}

// `etiqueta` es el nombre del botón de la foto; `abrir` abre un diálogo.
export type AlTocarLaFoto = { etiqueta: string; abrir: () => void }

// `z-10`: siempre encima de lo que quien usa la foto le ponga a todo el marco (`sobre` de `FotoEnGrande`).
const FLECHA_CHICA =
  'absolute top-1/2 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-full text-(--color-ink) opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100'

function Puntos({ total, actual }: { total: number; actual: number }) {
  if (total < 2) return null
  return (
    <span aria-hidden className="absolute inset-x-0 bottom-1.5 flex justify-center gap-1">
      {Array.from({ length: Math.min(total, 8) }, (_, indice) => (
        <span
          key={indice}
          className={cn(
            'size-1.5 rounded-full bg-(--color-surface) shadow-sm',
            indice === Math.min(actual, 7) ? 'opacity-100' : 'opacity-50',
          )}
        />
      ))}
    </span>
  )
}

function Flecha({ paso, alMover }: { paso: 1 | -1; alMover: (paso: 1 | -1) => void }) {
  return (
    <button
      type="button"
      aria-label={paso === 1 ? 'Foto siguiente' : 'Foto anterior'}
      className={cn(FLECHA_CHICA, paso === 1 ? 'right-0' : 'left-0')}
      onClick={() => {
        alMover(paso)
      }}
    >
      <span className="flex size-7 items-center justify-center rounded-full bg-(--color-surface)/85 shadow-sm">
        {paso === 1 ? (
          <ChevronRightIcon aria-hidden className="size-4" />
        ) : (
          <ChevronLeftIcon aria-hidden className="size-4" />
        )}
      </span>
    </button>
  )
}

function textoDelBoton(titulo: string, indice: number, total: number): string {
  return total > 1
    ? `Ver las fotos de ${titulo} (${contador(indice, total)})`
    : `Ver la foto de ${titulo}`
}

type Carrusel = ReturnType<typeof useCarrusel>

// La foto del lugar como botón: abre el visor en ella o, con `alTocar`, lo que diga quien la usa.
function BotonDeLaFoto({
  c,
  titulo,
  src,
  vacio,
  alTocar,
}: {
  c: Carrusel
  titulo: string
  // Nulo: no hay foto y el botón dibuja `vacio`.
  src: string | null
  vacio: ReactNode
  alTocar: AlTocarLaFoto | undefined
}) {
  return (
    <button
      type="button"
      aria-label={alTocar?.etiqueta ?? textoDelBoton(titulo, c.indice, c.total)}
      aria-haspopup={alTocar ? 'dialog' : undefined}
      className={cn(
        'absolute inset-0 block size-full',
        alTocar ? 'cursor-pointer' : 'cursor-zoom-in',
      )}
      onClick={alTocar?.abrir ?? c.abrir}
    >
      {src === null ? (
        <span aria-hidden className="flex size-full items-center justify-center">
          {vacio}
        </span>
      ) : (
        <Image
          src={src}
          alt=""
          fill
          unoptimized
          loading="lazy"
          sizes="(min-width: 768px) 320px, 100vw"
          className="object-cover"
        />
      )}
    </button>
  )
}

// Lo que se ve en el lugar, ya con su estado (`useCarrusel`): la foto (el clic abre el visor, o `alTocar`), las flechas, los puntos y el gesto. Lo comparten el
// carrusel de una lista y el de la ficha con su tira (`CarruselConTira`).
export function EscenarioDelCarrusel({
  c,
  titulo,
  modo = 'carrusel',
  vacio,
  className,
  conPuntos = true,
  alTocar,
  tocableSinFoto = false,
}: {
  c: Carrusel
  titulo: string
  modo?: 'carrusel' | 'abrir'
  vacio: ReactNode
  className?: string
  // Con la tira debajo, los puntos sobran.
  conPuntos?: boolean
  alTocar?: AlTocarLaFoto | undefined
  // Con `alTocar`, el marco vacío (sin fotos) es el mismo botón: lo que abre no depende de que haya foto.
  tocableSinFoto?: boolean
}) {
  const inicio = useRef<number | null>(null)
  const conGesto = modo === 'carrusel'
  return (
    <span
      data-no-abre=""
      className={cn('group relative block shrink-0 overflow-hidden', className)}
      onPointerEnter={c.acercarse}
      onFocus={c.acercarse}
      onPointerDown={(evento) => {
        inicio.current = evento.clientX
      }}
      onPointerUp={(evento) => {
        const dx = inicio.current === null ? 0 : evento.clientX - inicio.current
        inicio.current = null
        if (conGesto && Math.abs(dx) >= UMBRAL_DEL_GESTO) c.mover(dx < 0 ? 1 : -1)
      }}
    >
      {c.enLugar || (tocableSinFoto && alTocar) ? (
        <BotonDeLaFoto c={c} titulo={titulo} src={c.enLugar} vacio={vacio} alTocar={alTocar} />
      ) : (
        <span aria-hidden className="absolute inset-0 flex items-center justify-center">
          {vacio}
        </span>
      )}
      {conGesto && c.conFlechas ? (
        <>
          <Flecha paso={-1} alMover={c.mover} />
          <Flecha paso={1} alMover={c.mover} />
        </>
      ) : null}
      {conGesto && conPuntos ? <Puntos total={c.total} actual={c.indice} /> : null}
    </span>
  )
}

// Las fotos de una entidad en su lugar (tarjeta, fila, cabecera): la portada que ya trae la fila y, recién cuando alguien se acerca (puntero,
// foco o toque), el resto, una sola vez (`useImagenes`). Con varias, flechas, puntos y gesto; el clic abre el visor grande en esa foto (o `alTocar`). Va con
// `data-no-abre`: tocar la foto no abre la fila (ni su resumen ni su ficha).
export function CarruselEnElLugar({
  modo = 'carrusel',
  vacio,
  alTocar,
  className,
  ...pedido
}: Props) {
  const c = useCarrusel(pedido)
  return (
    <>
      <EscenarioDelCarrusel
        c={c}
        titulo={pedido.titulo}
        modo={modo}
        vacio={vacio}
        alTocar={alTocar}
        {...(className === undefined ? {} : { className })}
      />
      {c.montarVisor ? <VisorDeImagenes titulo={pedido.titulo} {...c.visor} /> : null}
    </>
  )
}

// La foto elegida en grande dentro de la caja que le da quien la usa (sola no abre el visor; `FotosConVisor` se lo pone con `sobre`). Controlada: quien la
// usa guarda cuál es (`actual`). ← → (con el foco en la foto, o con sus flechas) pasan a la vecina dando la vuelta, y el «3 de 12» dice dónde está. Una foto que no
// carga deja el hueco con el auto y lo dice. `sobre` va encima de la foto (el botón de elegirla), posicionado por quien lo pasa.
export function FotoEnGrande({
  fotos,
  actual,
  alIr,
  titulo,
  sobre,
  className,
}: {
  fotos: readonly ImagenDelVisor[]
  actual: number
  alIr: (indice: number) => void
  titulo: string
  sobre?: ReactNode
  className?: string
}) {
  const total = fotos.length
  const foto = fotos[Math.min(actual, total - 1)]
  const indice = Math.min(actual, total - 1)
  const [falla, setFalla] = useState<ReadonlySet<string>>(new Set())
  if (foto === undefined) return null
  const mover = (paso: 1 | -1) => {
    alIr(vecina(indice, total, paso))
  }
  const alTeclear = (evento: KeyboardEvent<HTMLDivElement>) => {
    if (total < 2 || (evento.key !== 'ArrowRight' && evento.key !== 'ArrowLeft')) return
    evento.preventDefault()
    mover(evento.key === 'ArrowRight' ? 1 : -1)
  }
  return (
    <div
      role="group"
      aria-roledescription="carrusel"
      aria-label={`Fotos de ${titulo}`}
      tabIndex={0}
      onKeyDown={alTeclear}
      className={cn(
        'group relative block min-h-0 min-w-0 overflow-hidden outline-none focus-visible:shadow-(--shadow-focus)',
        className,
      )}
    >
      {falla.has(foto.id) ? (
        <span className="absolute inset-0 grid content-center justify-items-center gap-1 text-(length:--text-sm) text-(--color-ink-soft)">
          <CarFrontIcon aria-hidden className="size-8 text-(--color-ink-faint)" />
          No se pudo cargar esta foto.
        </span>
      ) : (
        <Image
          key={foto.id}
          src={foto.grande}
          alt={`Foto ${String(indice + 1)} de ${titulo}`}
          fill
          unoptimized
          sizes="(min-width: 768px) 640px, 100vw"
          className="object-contain"
          onError={() => {
            setFalla((antes) => new Set(antes).add(foto.id))
          }}
        />
      )}
      {total > 1 ? (
        <>
          <Flecha paso={-1} alMover={mover} />
          <Flecha paso={1} alMover={mover} />
        </>
      ) : null}
      <span
        data-contador-de-fotos=""
        className="absolute bottom-1.5 left-2 rounded-full bg-black/55 px-2 py-0.5 text-(length:--text-xs) font-medium text-white tabular-nums"
      >
        {contador(indice, total)}
      </span>
      {sobre}
    </div>
  )
}
