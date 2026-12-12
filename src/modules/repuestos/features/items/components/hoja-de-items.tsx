'use client'

import { useState } from 'react'
import { useEnLinea } from '@/shared/ui/use-en-linea'
import { hojaLlena, type MonedaDeLaHoja } from '../../../entities/items/hoja'
import { useHojaDeItems } from '../hooks/use-hoja-de-items'
import { useVistaDeItems } from '../hooks/use-vista-de-items'
import { useVistaDeLaHoja } from '../hooks/use-vista-de-la-hoja'
import { useApoyoDeLaHoja, useTransporteAbierto, useUrlDeLaHoja } from './apoyo-de-la-hoja'
import { AvisoDeTopeDeLaHoja } from './avisos-de-la-hoja'
import { AvisosDeArriba, ControlesDeLaHoja } from './controles-de-la-hoja'
import { DrawersDeLaHoja } from './drawers-de-la-hoja'
import type { ApiDelHueco } from './hueco-de-la-hoja'
import { ListaDeItems } from './lista-de-items'
import type { PropsDeLaHoja } from './props-de-la-hoja'

export type { PropsDeLaHoja }

const primeraMoneda = (monedas: readonly MonedaDeLaHoja[]) => monedas[0]?.codigo ?? null

const apiDelHueco = (
  hoja: Pick<ReturnType<typeof useHojaDeItems>, 'filas' | 'cambiarFila'>,
  props: Pick<PropsDeLaHoja, 'puedeEditar' | 'cerrado'>,
): ApiDelHueco => ({
  filas: hoja.filas,
  puedeEditar: props.puedeEditar,
  cerrado: props.cerrado,
  cambiarFila: hoja.cambiarFila,
})

// Lo del proyecto que el panel del ítem repite: la fecha de la lectura, la zona, el vencimiento AP y la llegada del vehículo.
const delProyecto = (
  props: Pick<PropsDeLaHoja, 'ahora' | 'zona' | 'apVenceEl' | 'llegadaDelVehiculo'>,
) => ({
  ahora: props.ahora,
  zona: props.zona,
  apVenceEl: props.apVenceEl,
  llegadaDelVehiculo: props.llegadaDelVehiculo,
})

// Los repuestos de un proyecto (8.09-2, C8 a C13; imágenes: 8.09-3): las pastillas de estado, el buscador, los filtros y el orden, y los repuestos en tabla o tarjetas (hasta 200, filtrados en
// el navegador) con los datos de la hoja «Pedidos» editables en su celda. Un clic en la fila o la tarjeta abre su panel de abajo (`?item=`); «Agregar ítem» abre su formulario (`?panel=nuevo-item`).
// Con el proyecto cerrado, sin permiso, sin conexión o con el tope de 200 se dice en su lugar.
export function HojaDeItems(props: PropsDeLaHoja) {
  const enLinea = useEnLinea()
  const editable = props.puedeEditar && !props.cerrado
  // Sin conexión nada se guarda: las celdas se leen y la hoja dice por qué.
  const editableAhora = editable && enLinea
  const monedaPorDefecto = primeraMoneda(props.monedas)
  const hoja = useHojaDeItems({
    proyectoId: props.proyectoId,
    filasDelServidor: props.filas,
    monedaPorDefecto,
  })
  const vista = useVistaDeLaHoja(hoja.filas, props)
  const forma = useVistaDeItems(props.vistaPreferida)
  const llena = hojaLlena(hoja.filas, props.hayMas)
  const hueco = props.hueco
  const transporte = useTransporteAbierto(hoja, hueco, editableAhora)
  // Tras «Recargar» tras un conflicto, las celdas vuelven a lo guardado (se montan de nuevo).
  const [generacion, setGeneracion] = useState(0)
  const url = useUrlDeLaHoja(hoja, { editable, llena, hueco })
  const { contexto, apoyo } = useApoyoDeLaHoja({
    props,
    hoja,
    url,
    editable,
    editableAhora,
    monedaPorDefecto,
    alAbrirTransporte: transporte.abrir,
  })
  const api = apiDelHueco(hoja, props)
  const { filtroDeUrl } = vista
  const alAgregar = editableAhora && !llena ? url.nuevo.abrir : null
  const alRecargar = () => {
    hoja.olvidarConflicto()
    setGeneracion((g) => g + 1)
  }

  return (
    <>
      {hueco?.arriba ? hueco.arriba(api) : null}
      <section
        aria-label="Repuestos del proyecto"
        hidden={props.oculta === true}
        // `max-md:pb-24`: en el celular el marco no reserva lugar para lo que flota abajo a la derecha (compartir y chat) y taparía el «⋯» de la última tarjeta.
        className="grid grid-cols-[minmax(0,1fr)] gap-3 max-md:pb-24"
      >
        <ControlesDeLaHoja
          vista={vista}
          forma={forma}
          total={hoja.filas.length}
          hayMas={props.hayMas}
          alAgregar={alAgregar}
        />
        <AvisosDeArriba
          cerrado={props.cerrado}
          sinConexion={editable && !enLinea}
          conflicto={url.idAbierto === null ? hoja.conflicto : null}
          alRecargar={alRecargar}
        />
        <ListaDeItems
          key={generacion}
          filas={vista.visibles}
          hayFilas={hoja.filas.length > 0}
          vista={forma.vista}
          apoyo={apoyo}
          alLimpiar={filtroDeUrl.limpiar}
          alAgregar={alAgregar}
        />
        {props.hayMas ? <AvisoDeTopeDeLaHoja /> : null}
        <DrawersDeLaHoja
          hoja={{ ...hoja, olvidarConflicto: alRecargar }}
          url={url}
          contexto={contexto}
          llena={llena}
          editable={editableAhora}
          cerrado={props.cerrado}
          hueco={hueco}
          proyecto={delProyecto(props)}
        />
        {transporte.popover}
        {hueco ? hueco.panel(api) : null}
      </section>
    </>
  )
}
