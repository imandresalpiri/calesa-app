'use client'

import { useId, useMemo, useRef } from 'react'
import { useAtajo } from '@/shared/ui/atajos'
import { useRegional } from '@/shared/ui/regional'
import { useCierreConCambios } from '@/shared/ui/use-cierre-con-cambios'
import type { ContextoDeAlta } from '../../../entities/alta'
import type { LecturaDelAcomodo } from '../../../entities/acomodo-del-alta'
import type { CampoDeLead } from '../../../entities/campo'
import { campoQueAbreActivo } from '../../../entities/campo-activo-del-alta'
import { useFocoAlLlegarAbierto } from '@/shared/ui/acomodo/foco-del-alta'
import { elementoDelCampo, useFocoDelAlta } from '../hooks/foco-del-alta'
import { useAlGuardarDelAlta } from '../hooks/use-al-guardar-del-alta'
import { useSoltarTrasElEnvio, useTrasElEnvio } from '../hooks/use-tras-el-envio'
import { useAltaDeLead, type AltaDeLead, type Despues } from '../hooks/use-alta-de-lead'
import { usePanelDeAlta } from '../hooks/use-panel-de-alta'
import { FormularioDelAlta } from './formulario-del-alta'
import { EnElMarco, useAjustesDelMarco, usePasoAOtroPanel } from './modal-de-tarjetas'
import { PieDelAlta } from './pie-del-alta'

export type PermisosDelAlta = {
  // `leads.editar`: `Ctrl/Cmd+Enter` y «Anotar el primer seguimiento» van a la ficha a anotar.
  puedeEditar: boolean
  // `leads.configurar`: «Gestionar orígenes».
  puedeConfigurar: boolean
}

type Props = PermisosDelAlta & {
  contexto: ContextoDeAlta
  // Todo el layout de los leads: acá sólo cuentan los activos.
  campos: readonly CampoDeLead[]
  // El acomodo de las tarjetas (o el de fábrica).
  acomodo: LecturaDelAcomodo
}

// Los atajos de guardar, con el modal abierto: `Ctrl/Cmd+S` deja el alta vacía para el siguiente y `Ctrl/Cmd+Enter` va a anotar el primer
// seguimiento. Siempre registrados mientras está abierto (así el navegador no abre «Guardar página»); no hacen nada mientras se guarda o
// mientras se pregunta si descartar.
function useAtajosDelAlta(alta: AltaDeLead, abierto: boolean, preguntando: boolean) {
  const guardarCon = (despues: Despues) => () => {
    if (!alta.enCurso && !preguntando) {
      void alta.crear(despues)
    }
  }
  useAtajo('guardar', guardarCon('otro'), abierto)
  useAtajo('guardarYSeguir', guardarCon('seguimiento'), abierto)
}

// «Nuevo lead» con todo lo suyo (el estado del alta, los atajos de guardar, el foco, el borrador y el cierre con cambios). Se pide con
// `import()` la primera vez que se abre (`diferidos.tsx`): el shell sólo trae el botón y la tecla `N`, y esto no viaja en el JS de ninguna
// otra pantalla. El estado vive acá y no en el modal: una vez montado, cerrarlo no pierde lo escrito. El modal es uno solo y no es de este
// componente (`marco-del-alta.tsx`): acá se dibuja el cuerpo y el pie en sus dos ranuras, y se le dice qué cierra Esc.
export function AltaCargada({ contexto, campos, acomodo, puedeEditar, puedeConfigurar }: Props) {
  const idFormulario = useId()
  const panel = usePanelDeAlta()
  const { zonaHoraria } = useRegional()
  const campoActivo = useMemo(
    () =>
      campoQueAbreActivo({
        propio: contexto.campoActivo.propio,
        deLaEmpresa: contexto.campoActivo.empresa,
        layout: campos,
      }),
    [contexto.campoActivo, campos],
  )
  // Tras guardar con `Ctrl/Cmd+S`, el foco vuelve al campo activo cuando los campos dejan de estar deshabilitados.
  const enfocar = useRef(false)
  const pasarAOtroPanel = usePasoAOtroPanel()

  // Lo que sigue a guardar espera a que el envío termine (9-7): se encola acá y se suelta con el `enCurso` del alta.
  const tras = useTrasElEnvio()
  const alGuardar = useAlGuardarDelAlta({
    panel,
    puedeEditar,
    despues: tras.despues,
    pedirFoco: () => {
      enfocar.current = true
    },
    pasarAOtroPanel,
  })
  const alta = useAltaDeLead({
    contexto,
    layout: campos,
    zona: zonaHoraria,
    abierto: panel.abierto,
    alGuardar,
  })
  useSoltarTrasElEnvio(tras, alta.enCurso)
  // Esc, la ✕ y «Cancelar»: sin nada escrito cierra; con algo, pregunta en el pie. «Descartar» tira también el borrador.
  const salida = useCierreConCambios({
    hayCambios: alta.hayCambios,
    alCerrar: panel.cerrar,
    alDescartar: alta.descartar,
    abierto: panel.abierto,
  })
  useAtajosDelAlta(alta, panel.abierto, salida.confirmando)
  useFocoAlLlegarAbierto(panel.abierto, campoActivo, elementoDelCampo)
  useFocoDelAlta({
    abierto: panel.abierto,
    enCurso: alta.enCurso,
    errores: alta.errores,
    idFormulario,
    campoActivo,
    enfocarRef: enfocar,
  })
  useAjustesDelMarco({
    alCerrar: salida.intentarCerrar,
    bloqueado: alta.enCurso,
    campoActivo: () => elementoDelCampo(campoActivo),
  })

  return (
    <>
      <EnElMarco donde="cuerpo">
        <FormularioDelAlta
          id={idFormulario}
          alta={alta}
          contexto={contexto}
          campos={campos}
          acomodo={acomodo}
          campoActivo={campoActivo}
          puedeConfigurar={puedeConfigurar}
          alSalir={pasarAOtroPanel}
          // Abierto desde la hoja (`?elegir=`): si el teléfono ya es de un lead que se ve, el aviso ofrece elegirlo en vez de crear otro.
          alElegir={panel.paraElegir === null ? undefined : panel.elegirElCreado}
        />
      </EnElMarco>
      <EnElMarco donde="pie">
        <PieDelAlta idFormulario={idFormulario} enCurso={alta.enCurso} salida={salida} />
      </EnElMarco>
    </>
  )
}
