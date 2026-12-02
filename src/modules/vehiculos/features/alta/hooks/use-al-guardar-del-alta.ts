'use client'

import type { Route } from 'next'
import { useRouter } from 'next/navigation'
import { concordar, type OrigenResumen } from '@/modules/origenes/client'
import { RUTAS } from '@/shared/lib/rutas'
import { avisarExito } from '@/shared/ui/toasts'
import type { useGuardadoDeSubasta } from '../../subasta/hooks/use-guardado-de-subasta'
import type { Guardado } from './use-formulario-de-vehiculo'
import type { usePanelDeVehiculo } from './use-panel-de-vehiculo'
import type { TrasElEnvio } from './use-tras-el-envio'
import { recordarVehiculoCreado } from './vehiculo-creado-en-memoria'

const mayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)

// «Vehículo #12 creado», con un atajo a su ficha.
export function avisarCreado(
  origen: Pick<OrigenResumen, 'genero' | 'sustantivo'>,
  numero: number | null,
  abrirFicha?: () => void,
) {
  const creado = concordar(origen.genero, { m: 'creado', f: 'creada' })
  const texto = `${mayuscula(origen.sustantivo)} #${String(numero ?? '')} ${creado}`
  avisarExito(
    texto,
    abrirFicha ? { etiqueta: 'Abrir ficha', sale: true, alHacer: abrirFicha } : undefined,
  )
}

type Args = {
  origen: Pick<OrigenResumen, 'genero' | 'sustantivo'>
  panel: Pick<ReturnType<typeof usePanelDeVehiculo>, 'abrirCreado' | 'cerrarYVolverAlPrincipio'>
  subasta: Pick<ReturnType<typeof useGuardadoDeSubasta>, 'despuesDeGuardar'>
  despues: TrasElEnvio['despues']
  // El alta queda abierta y vacía: el foco vuelve al campo que abre activo cuando los campos dejan de estar deshabilitados.
  pedirFoco: () => void
  // El alta se cierra porque se abre «Vehículo creado»: el foco no vuelve a quien la abrió (lo toma el que se abre).
  pasarAOtroPanel: () => void
}

// Lo que pasa al crear desde el alta del inventario, según cómo se guardó (docs/UX.md › «Vehículos (estados propios)»): «Crear vehículo» o Enter abren
// «Vehículo creado» en la misma entrada; `Ctrl/Cmd+S` avisa «… #N creado» con «Abrir ficha» y cierra; `Ctrl/Cmd+Enter` avisa y deja el alta vacía
// con el foco en el campo que abre activo; con varias líneas pegadas de la subasta, guardar una avisa y deja el alta abierta (quedan las demás).
// Todo sale cuando el envío terminó (`despues`, 9-7): si cerrara antes, el modal se iría con el aviso en la cola.
export function useAlGuardarDelAlta({
  origen,
  panel,
  subasta,
  despues,
  pedirFoco,
  pasarAOtroPanel,
}: Args) {
  const router = useRouter()
  return (datos: Guardado) => {
    const { id, numero } = datos
    const conFicha = () => {
      avisarCreado(origen, numero, () => {
        router.push(`${RUTAS.vehiculos}/${id}` as Route)
      })
    }
    subasta.despuesDeGuardar(datos)
    if (datos.seguir || datos.subasta?.clave) {
      despues(conFicha)
      if (datos.seguir) {
        pedirFoco()
      }
      return
    }
    if (datos.porAtajo) {
      despues(() => {
        conFicha()
        panel.cerrarYVolverAlPrincipio()
      })
      return
    }
    despues(() => {
      recordarVehiculoCreado({ id, titulo: datos.titulo, numero })
      pasarAOtroPanel()
      panel.abrirCreado(id)
    })
  }
}
