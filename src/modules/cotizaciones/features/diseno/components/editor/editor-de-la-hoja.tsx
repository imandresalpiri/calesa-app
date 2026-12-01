'use client'

import { useRef } from 'react'
import type { Tono } from '@/shared/ui/xcell'
import { BarraDeCambiosSinGuardar } from '@/shared/ui/barra-de-cambios-sin-guardar'
import type { TablaDelCatalogoDelOrigen } from '../../../../entities/catalogo-de-tablas'
import type { Diseno } from '../../../../entities/diseno'
import type {
  DisenoParaEditar,
  NivelDelDiseno,
} from '../../../../entities/diseno/edicion-del-diseno'
import { cantidadDeAvisosDelDiseno } from '../../../../entities/diseno/paneles-de-la-hoja'
import { useEditorDeLaHoja } from '../../hooks/use-editor-de-la-hoja'
import { useReservaParaElDrawer } from '@/shared/ui/rejilla/use-reserva-para-el-drawer'
import { useVistaDelEditor } from '../../hooks/use-vista-del-editor'
import type { TonoDelCatalogo } from '../aspecto'
import { BarraDeGuardado } from '../barra-de-guardado'
import { EstadoDeLaHojaEnLaBarra } from '../estado-de-la-hoja-en-la-barra'
import type { ApoyoDelInspector } from '../inspector/apoyo-del-inspector'
import { useFilasSinLugar } from '../inspector/sin-lugar-en-la-hoja'
import { BarraDeLaHoja } from './barra-de-la-hoja'
import { LienzoDeLaHoja } from './lienzo-de-la-hoja'
import { PanelesDeLaHoja } from './paneles-de-la-hoja'
import { SumarSeccion } from './sumar-seccion'

type Props = {
  origen: { id: string; nombre: string }
  leida: DisenoParaEditar
  disenoLeido: Diseno
  niveles: readonly NivelDelDiseno[]
  // Los colores del catálogo, para pintar la hoja y las muestras; sus claves y nombres para elegir (nulo si no se pudo leer).
  tonos: readonly Tono[]
  catalogo: readonly TonoDelCatalogo[] | null
  // El catálogo de tablas del origen, para la ayuda de una celda (nulo si no se pudo leer).
  tablas: readonly TablaDelCatalogoDelOrigen[] | null
  // «+ Nuevo nivel» del inspector; nulo sin `equipo.roles.gestionar`.
  nuevoNivel: ApoyoDelInspector['nuevoNivel']
  // «+ Nuevo color» de una sección; nulo sin `cotizaciones.configurar`.
  alCrearColor: ApoyoDelInspector['alCrearColor']
  recargando: boolean
  alRecargar: () => void
}

const FORMULARIO = 'guardar-la-hoja'

// El editor de la hoja (desde 1.024 px): la hoja real a la vista elegida, editable tocándola (el lienzo), con todo el ancho. Arriba, «Guardar el borrador» (en la barra de la
// fórmula), la barra («Vista», «Sin lugar en la hoja (N)» y los avisos) y los dos botones de sumar una sección. Lo demás se abre cuando hace falta, al costado y sin tapar
// la pieza: el inspector de la pieza elegida (`?pieza=`) y «Sin lugar en la hoja» (`?panel=sin-lugar`) en un drawer, y los avisos del diseño en un modal
// (`?panel=avisos-del-diseno`). Abajo, la barra de los cambios sin guardar (salir con cambios pregunta). Cada cambio se aplica en el acto y `validarDiseno()` lo revisa;
// mientras guarda, todo espera.
export function EditorDeLaHoja({ origen, recargando, alRecargar, ...lo }: Props) {
  const hoja = useEditorDeLaHoja({ origen, ...lo })
  const { editor, elegida, panel } = hoja
  const { guardado } = editor
  const vista = useVistaDelEditor()
  const sinLugar = useFilasSinLugar(editor)
  const caja = useRef<HTMLDivElement>(null)
  const reserva = useReservaParaElDrawer(caja, elegida !== null || panel.sinLugar)
  const avisos = cantidadDeAvisosDelDiseno(editor.rechazo !== null, editor.avisos.length)
  return (
    <div
      ref={caja}
      className="grid min-w-0 gap-3"
      data-editor-de-la-hoja=""
      style={reserva > 0 ? { paddingRight: reserva } : undefined}
    >
      <EstadoDeLaHojaEnLaBarra guardado={guardado} />
      <BarraDeGuardado
        nombreDelOrigen={origen.nombre}
        enCurso={guardado.enCurso}
        estado={guardado.estado}
        motivo={guardado.motivo}
        recargando={recargando}
        alGuardar={() => void guardado.guardar()}
        alRecargar={alRecargar}
      />
      <BarraDeLaHoja
        vista={vista.vista}
        alElegirLaVista={vista.elegir}
        sinLugar={sinLugar.length}
        sinLugarAbierto={panel.sinLugar}
        alAbrirSinLugar={hoja.abrirSinLugar}
        avisos={avisos}
        alAbrirLosAvisos={panel.abrirAvisos}
      />
      <SumarSeccion
        ocupado={editor.ocupado}
        alSumar={(presentacion) => {
          hoja.elegir({ pieza: 'seccion', seccion: editor.sumarSeccion(presentacion) })
        }}
      />
      <LienzoDeLaHoja
        origen={origen}
        editor={editor}
        params={lo.leida.params}
        tonos={lo.tonos}
        vista={vista.vista}
        elegida={elegida}
        elegir={hoja.elegir}
        alAnunciar={hoja.anunciar}
      />
      <PanelesDeLaHoja hoja={hoja} sinLugar={sinLugar} />
      <p aria-live="polite" className="sr-only" data-anuncio-de-la-hoja="">
        {hoja.anuncio}
      </p>
      <form
        id={FORMULARIO}
        hidden
        onSubmit={(e) => {
          e.preventDefault()
          void guardado.guardar()
        }}
      />
      <BarraDeCambiosSinGuardar
        hayCambios={guardado.hayCambios}
        formulario={FORMULARIO}
        guardando={guardado.enCurso}
        alDescartar={guardado.descartar}
      />
    </div>
  )
}
