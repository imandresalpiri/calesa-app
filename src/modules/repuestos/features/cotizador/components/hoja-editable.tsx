'use client'

import { useMemo, type ReactNode } from 'react'
import { SimbolosDeXCell, XCELL_COMPACTA } from '@/shared/ui/xcell'
import { TOPE_DE_LINEAS } from '../../../entities/cotizador/formula'
import type { CotizacionLeida, LineaDeLectura } from '../../../entities/cotizador/hoja-de-lectura'
import {
  itemsDisponibles,
  motivoParaNoAceptar,
  type ItemParaCotizar,
} from '../../../entities/cotizador/hoja-editable'
import type { SnapshotDelCotizador } from '../../../entities/cotizador/snapshot'
import { useHojaDeCotizacion } from '../hooks/use-hoja-de-cotizacion'
import { AccionesDeCotizacion } from './acciones-de-cotizacion'
import { AvisoDeLaHoja } from './aviso-de-la-hoja'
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
}: Props) {
  const h = useHojaDeCotizacion({ cotizacion, snapshot, lineas: leidas, proyectoId: proyecto.id })
  const cajas = useMemo(() => snapshot.cajas.map((c) => c.monto), [snapshot])
  const disponibles = itemsDisponibles(items, h.lineas)
  const bloqueada = h.enCurso ? 'Guardando…' : undefined
  const motivoParaNoAgregar =
    bloqueada ?? (h.lineas.length >= TOPE_DE_LINEAS ? EN_EL_TOPE : undefined)
  const motivoParaAceptar = motivoParaNoAceptar({
    puedeEditarItems,
    sinGuardar: h.sinGuardar,
    totalGuardado: cotizacion.total,
  })
  const comun = {
    snapshot,
    calculadas: h.calculo.lineas,
    moneda: cotizacion.moneda,
    cajas,
    items: disponibles,
    errores: h.errores,
    bloqueada,
    motivoParaNoAgregar,
    acciones: h.acciones,
  }
  return (
    <form
      id="hoja-de-la-cotizacion"
      className={`grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 ${XCELL_COMPACTA}`}
      noValidate
      onSubmit={(evento) => {
        evento.preventDefault()
        void h.guardar()
      }}
    >
      <SimbolosDeXCell />
      <MigasDeCotizacion proyecto={proyecto} numero={cotizacion.numero} />
      <CabeceraDeCotizacion
        cotizacion={cotizacion}
        queSeCotiza={queSeCotiza}
        cliente={cliente}
        total={h.calculo.total}
        acciones={
          <AccionesDeCotizacion
            cotizacion={cotizacion}
            proyectoId={proyecto.id}
            motivoParaNoAceptar={motivoParaAceptar}
            sinGuardar={h.sinGuardar}
          />
        }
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
  )
}
