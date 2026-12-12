'use client'

import { useMemo, type ReactNode } from 'react'
import { SimbolosDeXCell, XCELL_COMPACTA } from '@/shared/ui/xcell'
import type { LecturaDeLaAyuda } from '../../../entities/cotizador/ayuda'
import { TOPE_DE_LINEAS } from '../../../entities/cotizador/formula'
import type { CotizacionLeida, LineaDeLectura } from '../../../entities/cotizador/hoja-de-lectura'
import {
  itemsDisponibles,
  motivoParaNoAceptar,
  type ItemParaCotizar,
} from '../../../entities/cotizador/hoja-editable'
import type { SnapshotDelCotizador } from '../../../entities/cotizador/snapshot'
import { useAyudaDeLaHoja } from '../hooks/use-ayuda-de-la-hoja'
import { useHojaDeCotizacion } from '../hooks/use-hoja-de-cotizacion'
import { AccionesDeCotizacion } from './acciones-de-cotizacion'
import { AvisoDeLaHoja } from './aviso-de-la-hoja'
import { BotonDeAyuda, LugarDeLaAyuda } from './ayuda'
import { BarraDeGuardar } from './barra-de-guardar'
import { BloqueEditable } from './bloque-editable'
import { CabeceraDeCotizacion, type QueSeCotiza } from './cabecera-de-cotizacion'
import { FranjaDeLaHoja } from './franja-de-la-hoja'
import { MigasDeCotizacion } from './migas-de-cotizacion'
import { NotasDeLaHoja } from './notas-de-la-hoja'
import { TotalDeLaHoja } from './total-de-la-hoja'

type Props = {
  cotizacion: CotizacionLeida
  snapshot: SnapshotDelCotizador
  lineas: readonly LineaDeLectura[]
  proyecto: { id: string; numero: number }
  queSeCotiza: QueSeCotiza
  // El cliente del proyecto, ya dibujado por `src/app`.
  cliente: ReactNode
  items: readonly ItemParaCotizar[]
  // `repuestos.editar`: aceptar fija el precio de los ítems.
  puedeEditarItems: boolean
  // Las tablas de ayuda de la empresa en la moneda de la cotización, leídas con la página.
  ayuda: LecturaDeLaAyuda
  // Si la ayuda al cotizar está abierta al entrar (`?ayuda=` o la preferencia).
  ayudaAbierta: boolean
  // `repuestos.configurar`: sin tablas, el panel ofrece ir a Configuración.
  puedeConfigurar: boolean
  // `src/app` guarda la preferencia (`repuestos` no importa `equipo`).
  alRecordarLaAyuda?: (abierta: boolean) => void
}

const BLOQUES = [
  ['importado', 'Importado'],
  ['local', 'Local'],
] as const

const EN_EL_TOPE = 'Una cotización lleva como mucho 200 líneas.'

type Hoja = ReturnType<typeof useHojaDeCotizacion>

// Lo de abajo de la hoja: la franja de notas y configuración, el aviso (con su alto reservado) y la barra de guardar.
function PieDeLaHoja({ cotizacion, h }: { cotizacion: CotizacionLeida; h: Hoja }) {
  return (
    <>
      <FranjaDeLaHoja cotizacion={cotizacion}>
        <NotasDeLaHoja
          notas={h.notas}
          error={h.errores['notas']}
          deshabilitado={h.enCurso}
          alCambiar={h.setNotas}
        />
      </FranjaDeLaHoja>
      <div className="min-h-32">
        <AvisoDeLaHoja aviso={h.aviso} alRecargar={h.recargar} />
      </div>
      <BarraDeGuardar
        enCurso={h.enCurso}
        sinGuardar={h.sinGuardar}
        actualizadoEn={cotizacion.actualizadoEn}
        creadoEn={cotizacion.creadoEn}
        alDescartar={h.descartar}
      />
    </>
  )
}

// La cabecera con el total en vivo, «Ayuda», «Aceptar» (apagado con su motivo) y el «⋯».
function CabeceraEditable({
  cotizacion,
  proyectoId,
  h,
  puedeEditarItems,
  ...resto
}: Pick<Props, 'cotizacion' | 'queSeCotiza' | 'cliente' | 'puedeEditarItems'> & {
  proyectoId: string
  h: Hoja
  ayuda: ReactNode
}) {
  const motivo = motivoParaNoAceptar({
    puedeEditarItems,
    sinGuardar: h.sinGuardar,
    totalGuardado: cotizacion.total,
  })
  return (
    <CabeceraDeCotizacion
      cotizacion={cotizacion}
      total={h.calculo.total}
      {...resto}
      acciones={
        <AccionesDeCotizacion
          cotizacion={cotizacion}
          proyectoId={proyectoId}
          motivoParaNoAceptar={motivo}
          sinGuardar={h.sinGuardar}
        />
      }
    />
  )
}

// Lo que comparten los dos bloques: el cálculo, las cajas, los ítems que quedan, los errores y por qué no se agrega una línea.
function propsDeLosBloques(
  h: Hoja,
  {
    snapshot,
    cajas,
    moneda,
    bloqueada,
    items,
  }: {
    snapshot: SnapshotDelCotizador
    cajas: readonly string[]
    moneda: string
    bloqueada: string | undefined
    items: readonly ItemParaCotizar[]
  },
) {
  return {
    snapshot,
    calculadas: h.calculo.lineas,
    moneda,
    cajas,
    items: itemsDisponibles(items, h.lineas),
    errores: h.errores,
    bloqueada,
    motivoParaNoAgregar: bloqueada ?? (h.lineas.length >= TOPE_DE_LINEAS ? EN_EL_TOPE : undefined),
    acciones: h.acciones,
  }
}

// La hoja editable de una cotización de repuestos en borrador: las migas, la cabecera, los ítems en «Importado» y «Local» como tablas de planilla, el TOTAL en vivo, la franja de
// notas y configuración y la barra de guardar. Quien la monta le da `key` = la versión de la cotización: tras guardar, la página se relee y la hoja nace de lo guardado. El
// total en vivo sólo informa; el que vale es el que guarda la base.
export function HojaEditable({
  cotizacion,
  snapshot,
  lineas: leidas,
  proyecto,
  queSeCotiza,
  cliente,
  items,
  puedeEditarItems,
  ayuda,
  ayudaAbierta,
  puedeConfigurar,
  alRecordarLaAyuda,
}: Props) {
  const h = useHojaDeCotizacion({ cotizacion, snapshot, lineas: leidas, proyectoId: proyecto.id })
  const cajas = useMemo(() => snapshot.cajas.map((c) => c.monto), [snapshot])
  const bloqueada = h.enCurso ? 'Guardando…' : undefined
  const a = useAyudaDeLaHoja({
    abiertaAlEntrar: ayudaAbierta,
    alRecordar: alRecordarLaAyuda,
    lineas: h.lineas,
    cajasDelSnapshot: cajas,
    moneda: cotizacion.moneda,
    ponerMonto: h.acciones.ponerMonto,
    bloqueada,
  })
  const comun = propsDeLosBloques(h, {
    snapshot,
    cajas,
    moneda: cotizacion.moneda,
    bloqueada,
    items,
  })
  return (
    <LugarDeLaAyuda
      abierta={a.abierta}
      alCerrar={a.cerrar}
      alCerrarTrasUsar={a.cerrarSinRecordar}
      panel={{ moneda: cotizacion.moneda, snapshot, ayuda, puedeConfigurar, uso: a.uso }}
    >
      <form
        id="hoja-de-la-cotizacion"
        className={`grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 ${XCELL_COMPACTA}`}
        noValidate
        onFocus={a.alEnfocar}
        onSubmit={(evento) => {
          evento.preventDefault()
          void h.guardar()
        }}
      >
        <SimbolosDeXCell />
        <MigasDeCotizacion proyecto={proyecto} numero={cotizacion.numero} />
        <CabeceraEditable
          cotizacion={cotizacion}
          queSeCotiza={queSeCotiza}
          cliente={cliente}
          proyectoId={proyecto.id}
          h={h}
          puedeEditarItems={puedeEditarItems}
          ayuda={<BotonDeAyuda abierta={a.abierta} alternar={a.alternar} />}
        />
        {BLOQUES.map(([bloque, titulo]) => (
          <BloqueEditable
            key={bloque}
            bloque={bloque}
            titulo={titulo}
            lineas={h.lineas.filter((l) => l.bloque === bloque)}
            {...comun}
          />
        ))}
        <TotalDeLaHoja total={h.calculo.total} moneda={cotizacion.moneda} />
        <PieDeLaHoja cotizacion={cotizacion} h={h} />
      </form>
    </LugarDeLaAyuda>
  )
}
