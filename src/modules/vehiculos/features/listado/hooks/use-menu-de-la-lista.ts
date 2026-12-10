'use client'

import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import {
  CLAVE_DEL_VEHICULO_DEL_PANEL,
  PANEL_ACTUALIZAR_LOS_DATOS,
  PANEL_DE_IMAGENES,
} from '../../acciones/claves'
import { usePanelConVehiculo } from '../../acciones/hooks/use-panel-con-vehiculo'
import {
  CLAVE_DE_FICHA_COMPLETA,
  FICHA_COMPLETA,
} from '../../ficha/components/ficha-completa/claves'
import { useCompartirElVehiculo } from './compartir-el-vehiculo'
import { PANEL_DE_VITRINA } from '../../vitrina/claves'
import { paraElMenuDe, type DatosDelMenuDeLaLista } from '../components/tipos'

// Lo que el «⋯» de cada fila necesita, armado una vez por lista: lo que resolvió la página y un hook por panel (las filas reciben con qué abrirlo y
// ninguna suma hooks). Devuelve también los paneles, que la lista monta una vez.
export function useMenuDeLaLista(datos: DatosDelMenuDeLaLista) {
  const imagenes = usePanelConVehiculo(PANEL_DE_IMAGENES, { shallow: false })
  const vitrina = usePanelConVehiculo(PANEL_DE_VITRINA, { shallow: false })
  const actualizar = usePanelConVehiculo(PANEL_ACTUALIZAR_LOS_DATOS, { shallow: true })
  const compartir = useCompartirElVehiculo()
  const fichaCompleta = usePanelPorUrl(FICHA_COMPLETA, [CLAVE_DEL_VEHICULO_DEL_PANEL], {
    clave: CLAVE_DE_FICHA_COMPLETA,
  })
  const menu = paraElMenuDe(datos, {
    compartir,
    abrirImagenes: imagenes.abrir,
    abrirVitrina: vitrina.abrir,
    abrirActualizar: actualizar.abrir,
    abrirLaFichaCompleta: (id) => {
      fichaCompleta.abrir({ [CLAVE_DEL_VEHICULO_DEL_PANEL]: id })
    },
  })
  return { menu, paneles: { imagenes, vitrina, actualizar, fichaCompleta } }
}
