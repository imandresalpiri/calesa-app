'use client'

import { CheckIcon } from 'lucide-react'
import type { Route } from 'next'
import Link from 'next/link'
import { useMemo } from 'react'
import { cn } from 'cn'
import { buttonVariants } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'
import { FotoEnGrande, type ImagenDelVisor } from '@/shared/ui/visor-de-imagenes'
import { MOTIVO_COLLAGE_CORTO } from '../../../../entities/tarjeta/compartir/collage'
import type { VehiculoParaCompartir } from '../../../../entities/tarjeta/compartir/datos-para-compartir'
import { rutaParaAgregarFotos } from '../../../../entities/tarjeta/compartir/fuente'
import type { useCompartirLaCotizacion } from '../../hooks/use-compartir-la-cotizacion'
import { AreaDeCompartir } from './area-de-compartir'
import { ControlesDelCollage } from './controles-del-collage'
import { ErrorConReintentar } from './error-con-reintentar'
import { GrillaDeFotos } from './grilla-de-fotos'
import { LaminaEnElArea } from './lamina-en-el-area'

type Fotos = ReturnType<typeof useCompartirLaCotizacion>['fotos']

const ALT_DEL_COLLAGE = 'Collage de las fotos del vehículo'
export const SIN_FOTOS = 'Este vehículo no tiene fotos'

// Sin fotos: lo dice, con «Agregar fotos» (la ficha con «Editar imágenes» abierto) para quien puede editar el vehículo. El texto sigue disponible en su vista.
function SinFotos({ vehiculo }: { vehiculo: VehiculoParaCompartir | null }) {
  return (
    <div className="grid content-center justify-items-center gap-2 p-4 text-center text-(length:--text-sm)">
      <p role="status" className="font-medium text-(--color-ink)">
        {SIN_FOTOS}
      </p>
      {vehiculo?.puedeAgregarFotos === true ? (
        <Link
          href={rutaParaAgregarFotos(vehiculo.id) as Route}
          className={cn(buttonVariants({ variant: 'outline' }), 'min-h-11 md:min-h-8')}
        >
          Agregar fotos
        </Link>
      ) : null}
    </div>
  )
}

// «Elegir esta foto» sobre la foto en grande: marca o desmarca la que se ve (con una sola marcada, «Compartir» comparte esa foto).
function ElegirEstaFoto({ marcada, alAlternar }: { marcada: boolean; alAlternar: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={marcada}
      data-elegir-esta-foto=""
      onClick={alAlternar}
      className={cn(
        'absolute top-2 right-2 z-10 inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-(length:--text-sm) font-medium shadow outline-none focus-visible:shadow-(--shadow-focus) md:min-h-8',
        marcada
          ? 'bg-(--color-primario) text-(--color-sobre-primario)'
          : 'bg-black/55 text-white hover:bg-black/70',
      )}
    >
      {marcada ? <CheckIcon aria-hidden className="size-4" /> : null}
      {marcada ? 'Foto elegida' : 'Elegir esta foto'}
    </button>
  )
}

function LaFotoEnGrande({ fotos, titulo }: { fotos: Fotos; titulo: string }) {
  const { parte, marcadas, actual, irA } = fotos
  const lista = parte.estado === 'listo' ? parte.dato : null
  const imagenes = useMemo<ImagenDelVisor[]>(
    () => (lista ?? []).map((f) => ({ id: f.id, miniatura: f.miniatura, grande: f.completa })),
    [lista],
  )
  const indice = Math.min(actual, imagenes.length - 1)
  const foto = lista?.[indice]
  if (foto === undefined) {
    return <Skeleton aria-busy="true" aria-label="Leyendo las fotos" className="size-full" />
  }
  return (
    <FotoEnGrande
      fotos={imagenes}
      actual={indice}
      alIr={irA}
      titulo={titulo}
      className="size-full"
      sobre={
        <ElegirEstaFoto
          marcada={marcadas.orden.includes(foto.id)}
          alAlternar={() => {
            marcadas.alternar(foto, indice + 1)
          }}
        />
      }
    />
  )
}

function ElCollage({ fotos }: { fotos: Fotos }) {
  const { collage, marcadas } = fotos
  return (
    <>
      <div className="relative grid min-h-0">
        {marcadas.cuantas < 2 ? (
          <p className="grid place-items-center p-4 text-center text-(length:--text-sm) text-(--color-ink-soft)">
            {MOTIVO_COLLAGE_CORTO}
          </p>
        ) : (
          <LaminaEnElArea lamina={collage.lamina} alt={() => ALT_DEL_COLLAGE} />
        )}
      </div>
      {/* Reservado: que aparezca el aviso no achica la vista previa. */}
      <p
        role="status"
        className="min-h-[1lh] px-2 text-(length:--text-sm) text-(--color-ink-faint)"
      >
        {collage.aviso}
      </p>
    </>
  )
}

// «Fotos del vehículo» en el área, de arriba abajo: «Collage» y su formato; la foto en grande con su carrusel (← →, «3 de 12») o, con collage, su vista previa con las
// marcadas en el orden en que se marcaron; y la tira de casillas (tocar una la marca o la desmarca y la pone en grande). Todo dentro de la caja de alto fijo: nada
// salta al pasar de una foto a otra ni al encender el collage. Sin fotos, lo dice; si no se leyeron, «Reintentar».
export function VistaDeLasFotos({
  fotos,
  vehiculo,
  titulo,
}: {
  fotos: Fotos
  vehiculo: VehiculoParaCompartir | null
  titulo: string
}) {
  const { collage, marcadas, parte } = fotos
  if (parte.estado === 'error') {
    return (
      <AreaDeCompartir>
        <ErrorConReintentar
          enElArea
          titulo="No se pudieron leer las fotos."
          mensaje={parte.error.mensaje}
          alReintentar={fotos.reintentar}
        />
      </AreaDeCompartir>
    )
  }
  if (parte.estado === 'listo' && parte.dato.length === 0) {
    return (
      <AreaDeCompartir>
        <SinFotos vehiculo={vehiculo} />
      </AreaDeCompartir>
    )
  }
  return (
    <AreaDeCompartir>
      <div className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)_auto]">
        <ControlesDelCollage
          activo={collage.activo}
          alCambiar={collage.alCambiar}
          formato={collage.formato}
          alElegirFormato={collage.elegirFormato}
        />
        {collage.activo ? (
          <div className="grid min-h-0 grid-rows-[minmax(0,1fr)_auto]">
            <ElCollage fotos={fotos} />
          </div>
        ) : (
          <div className="relative min-h-0">
            <LaFotoEnGrande fotos={fotos} titulo={titulo} />
          </div>
        )}
        <GrillaDeFotos
          fotos={parte}
          orden={marcadas.orden}
          actual={fotos.actual}
          alAlternar={marcadas.alternar}
          alReintentar={fotos.reintentar}
        />
      </div>
    </AreaDeCompartir>
  )
}
