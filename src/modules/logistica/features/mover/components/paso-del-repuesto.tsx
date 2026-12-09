'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { useId } from 'react'
import { MOTIVO_SIN_PERMISO_DE_MOVER_UN_REPUESTO } from '@/modules/flujos/client'
import { Button, buttonVariants } from '@/shared/ui/button'
import type { AccionDeMenu } from '@/shared/ui/lista'
import { MasAcciones } from '@/shared/ui/lista/mas-acciones'
import { useEnLinea } from '@/shared/ui/use-en-linea'
import { DIALOGO_MOVER, DIALOGO_QUE_FALTA } from '../../../entities/mover/dialogo-de-que-falta'
import {
  botonDelPaso,
  destinoQueSigue,
  flujoSinConfigurar,
  PIDE_QUE_LO_MUEVAN,
  pasoSinAcciones,
  textoDeLoQueSigue,
  type BotonDelPaso,
} from '../../../entities/mover/paso-del-item'
import { nombreDeVerQueFalta, textoDePasar } from '../../../entities/mover/renglon-de-destino'
import {
  HAY_MAS_DESTINOS,
  SIN_CONEXION_EN_QUE_FALTA,
  SIN_DESTINOS,
} from '../../../entities/mover/textos'
import { EsqueletoDelPaso, MARCO_DEL_PASO as MARCO } from './esqueleto-del-paso'
import type { PropsDeLaLista } from './lista-de-destinos'
import { renglonDe } from './renglon-de'

type Destino = NonNullable<PropsDeLaLista['lista']>['vista']['destinos'][number]

// En una línea, lo que sigue se arrima a su botón: «Listo:» se lee junto a «Pasar a …».
const TEXTO = 'line-clamp-2 text-(length:--text-sm) leading-5 text-(--color-ink) @xl:text-right'
const NOTA = 'line-clamp-2 text-(length:--text-xs) leading-4 text-(--color-ink-soft) @xl:text-right'
const BOTON = 'min-h-11 min-w-0 md:min-h-9'

// El flujo sin fases de entrada (o la fase sin salidas): se dice, con «Configurar el flujo» a quien puede.
function SinDestinos({ texto, href }: { texto: string; href: string | null }) {
  return (
    <div className={MARCO} data-hueco="que-falta" data-estado="listo">
      <p className={TEXTO}>{texto}</p>
      {href === null ? null : (
        <div>
          <Link
            href={href as Route}
            className={buttonVariants({ variant: 'outline', className: BOTON })}
          >
            Configurar el flujo
          </Link>
        </div>
      )}
    </div>
  )
}

// El nombre de cada botón, con las palabras de «Qué falta» de un vehículo: lo que se lee en el «⋯» y el nombre accesible del que está a la vista.
function nombreDelBoton(boton: BotonDelPaso, destino: Destino, puedeMover: boolean): string {
  if (boton === 'pasar') return textoDePasar(destino.nombre, destino.esFinal)
  if (boton === 'reintentar') return `Reintentar «${destino.nombre}»`
  const renglon = renglonDe(destino, puedeMover)
  return nombreDeVerQueFalta(destino.nombre, renglon.tipo === 'faltan' ? renglon.cuantos : 0)
}

type Acciones = {
  alTocar: (boton: BotonDelPaso, destino: Destino) => void
}

// Las otras salidas de la fase (dar por perdido, volver): en el «⋯», cada una con lo que su estado deja.
function otrasSalidas(
  destinos: readonly Destino[],
  puedeMover: boolean,
  { alTocar }: Acciones,
): AccionDeMenu[] {
  return destinos.map((destino) => {
    const boton = botonDelPaso(renglonDe(destino, puedeMover)) ?? 'ver'
    return {
      tipo: 'accion',
      clave: destino.faseId,
      etiqueta: nombreDelBoton(boton, destino, puedeMover),
      despuesDeCerrar: true,
      alElegir: () => {
        alTocar(boton, destino)
      },
    }
  })
}

function BotonQueSigue({
  boton,
  destino,
  enLinea,
  puedeMover,
  idDeLaNota,
  alTocar,
}: Acciones & {
  boton: BotonDelPaso
  destino: Destino
  enLinea: boolean
  puedeMover: boolean
  idDeLaNota: string
}) {
  const nombre = nombreDelBoton(boton, destino, puedeMover)
  const textos: Record<BotonDelPaso, string> = {
    pasar: nombre,
    ver: 'Ver qué falta',
    reintentar: 'Reintentar',
  }
  const texto = textos[boton]
  return (
    <Button
      type="button"
      variant={boton === 'pasar' ? 'default' : 'outline'}
      className={BOTON}
      aria-label={nombre}
      title={nombre}
      disabled={!enLinea}
      aria-describedby={enLinea ? undefined : idDeLaNota}
      onClick={() => {
        alTocar(boton, destino)
      }}
    >
      <span className="truncate">{texto}</span>
    </Button>
  )
}

// La nota bajo lo que sigue: sin red, a quién pedirlo o que se está releyendo. Es la línea viva del renglón.
function notaDelPaso(estado: {
  enLinea: boolean
  puedeMover: boolean
  actualizando: boolean
  hayMas: boolean
}): string {
  if (!estado.enLinea) return SIN_CONEXION_EN_QUE_FALTA
  if (!estado.puedeMover) {
    return `${MOTIVO_SIN_PERMISO_DE_MOVER_UN_REPUESTO} ${PIDE_QUE_LO_MUEVAN}`
  }
  if (estado.actualizando) return 'Actualizando…'
  return estado.hayMas ? HAY_MAS_DESTINOS : ''
}

// La lectura falló: su mensaje y, si no es de permisos, «Reintentar».
function ErrorDelPaso({
  mensaje,
  reintentar,
}: {
  mensaje: string
  reintentar: (() => void) | null
}) {
  return (
    <div className={MARCO}>
      <p className={TEXTO}>{mensaje}</p>
      {reintentar === null ? null : (
        <div>
          <Button type="button" variant="outline" className={BOTON} onClick={reintentar}>
            Reintentar
          </Button>
        </div>
      )}
    </div>
  )
}

type PropsDeLoQueSigue = Acciones & {
  sigue: Destino
  // Las otras salidas de la fase, para el «⋯».
  otras: readonly Destino[]
  puedeMover: boolean
  actualizando: boolean
  hayMas: boolean
}

// Lo que sigue, su nota, su único botón y el «⋯» de las otras salidas.
function LoQueSigue({
  sigue,
  otras,
  puedeMover,
  actualizando,
  hayMas,
  alTocar,
}: PropsDeLoQueSigue) {
  const enLinea = useEnLinea()
  const idDeLaNota = useId()
  const renglon = renglonDe(sigue, puedeMover)
  const boton = botonDelPaso(renglon)
  return (
    <div
      className={MARCO}
      data-hueco="que-falta"
      data-estado="listo"
      data-destino={sigue.faseId}
      data-renglon={renglon.tipo}
    >
      <div className="min-w-0">
        <p className={TEXTO}>{textoDeLoQueSigue(sigue.nombre, renglon)}</p>
        <p id={idDeLaNota} aria-live="polite" className={NOTA}>
          {notaDelPaso({ enLinea, puedeMover, actualizando, hayMas })}
        </p>
      </div>
      <div className="flex min-w-0 items-center gap-1">
        {boton === null ? null : (
          <BotonQueSigue
            boton={boton}
            destino={sigue}
            enLinea={enLinea}
            puedeMover={puedeMover}
            idDeLaNota={idDeLaNota}
            alTocar={alTocar}
          />
        )}
        {otras.length === 0 || !enLinea ? null : (
          <MasAcciones
            nombre="otros destinos del ítem"
            rotulo="Otros destinos"
            acciones={otrasSalidas(otras, puedeMover, { alTocar })}
            conBorde
          />
        )}
      </div>
    </div>
  )
}

type PropsDelPasoLeido = Acciones & {
  dato: Extract<PropsDeLaLista['paraMover']['lectura'], { tipo: 'listo' }>['dato']
  destinos: readonly Destino[]
  datos: PropsDeLaLista['unidad']['delPaso']
  actualizando: boolean
}

// Con la lectura hecha: lo que sigue, o por qué no hay a dónde ir.
function PasoLeido({ dato, destinos, datos, actualizando, alTocar }: PropsDelPasoLeido) {
  const sigue = destinoQueSigue(destinos, datos?.orden ?? null)
  if (sigue === null) {
    const texto =
      dato.faseActualId === null
        ? flujoSinConfigurar(datos?.flujo.sinVehiculo ?? false)
        : SIN_DESTINOS
    return <SinDestinos texto={texto} href={datos?.flujo.href ?? null} />
  }
  return (
    <LoQueSigue
      sigue={sigue}
      otras={destinos.filter((d) => d.faseId !== sigue.faseId)}
      puedeMover={dato.puedeMover}
      actualizando={actualizando}
      hayMas={dato.hayMasDestinos}
      alTocar={alTocar}
    />
  )
}

// El renglón «Paso» de un ítem de repuesto, en el lugar de la lista de destinos de un vehículo (el modal es el mismo): lo que sigue con su único botón y, si la fase tiene otras salidas, un «⋯».
// En la fase final y con el proyecto cerrado no ofrece nada y no espera la lectura.
export function PasoDelRepuesto({ unidad, paraMover, lista, alElegir }: PropsDeLaLista) {
  const { lectura, actualizando, releer, reintentar } = paraMover
  const datos = unidad.delPaso
  const sinAcciones = datos ? pasoSinAcciones(datos) : null
  if (sinAcciones !== null) {
    return <p className={TEXTO}>{sinAcciones}</p>
  }
  if (lectura.tipo === 'cargando') return <EsqueletoDelPaso />
  if (lectura.tipo === 'error') {
    const { mensaje, codigo } = lectura.error
    return (
      <ErrorDelPaso mensaje={mensaje} reintentar={codigo === 'sin_permiso' ? null : reintentar} />
    )
  }
  return (
    <PasoLeido
      dato={lectura.dato}
      destinos={lista?.vista.destinos ?? []}
      datos={datos}
      actualizando={actualizando}
      alTocar={(cual, destino) => {
        if (cual === 'reintentar') releer()
        else alElegir(cual === 'pasar' ? DIALOGO_MOVER : DIALOGO_QUE_FALTA, destino.faseId)
      }}
    />
  )
}
