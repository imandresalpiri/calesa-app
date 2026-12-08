'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useId, useMemo, useRef, type RefObject } from 'react'
import type { CampoDeLayout, Categoria, OrigenResumen } from '@/modules/origenes/client'
import { aplicarElAcomodo, type ModeloDelAcomodo } from '@/shared/lib/acomodo/modelo'
import {
  elementoDelControlDelAlta,
  useFocoAlLlegarAbierto,
} from '@/shared/ui/acomodo/foco-del-alta'
import { useCierreConCambios } from '@/shared/ui/use-cierre-con-cambios'
import type { AltaParaCrear } from '../../../entities/alta-por-origen'
import type { DisponibilidadDeApibara } from '../../../entities/apibara'
import {
  campoActivoDeFabrica,
  campoQueAbreActivo,
  clavesQuePuedenAbrir,
} from '../../../entities/campo-activo-del-alta'
import { TRAER_DE_LA_SUBASTA, type CampoDelAlta } from '../../../entities/modelo-del-alta'
import type { DatosDeSubasta } from '../../../entities/subasta'
import { AltaPorSubasta } from '../../subasta/components/alta-por-subasta'
import { useGuardadoDeSubasta } from '../../subasta/hooks/use-guardado-de-subasta'
import { useFormularioDeVehiculo, type Guardado } from '../hooks/use-formulario-de-vehiculo'
import { useFuentesDelPanel } from '../hooks/use-fuentes-del-panel'
import { useSoltarTrasElEnvio, useTrasElEnvio, type TrasElEnvio } from '../hooks/use-tras-el-envio'
import { FormularioDelAltaDeVehiculo } from './formulario-del-alta-de-vehiculo'
import { EnElPie, useAjustesDelMarco, type MarcoDelAlta } from './marco-del-alta'
import { PieDelAlta } from './pie-del-alta'

export type DatosDelAlta = {
  origen: OrigenResumen
  // Todo el layout del origen: el formulario usa los activos y el acomodo los coloca.
  campos: readonly CampoDeLayout[]
  categorias: readonly Categoria[]
  apibara: DisponibilidadDeApibara
  // La preferencia de quien crea para este origen (`vehiculos.alta.campo_activo.<origen>`); null = no eligió.
  campoActivoPropio: string | null
}

// Quién abrió el alta: el inventario o la hoja de cotizar.
export type DestinoDelAlta = {
  // «Cancelar», Esc y la ✕, una vez confirmado.
  cerrar: () => void
  // Lo que sigue a crear. `despues` espera a que el envío termine (9-7); `pedirFoco` devuelve el foco al campo activo de un alta que queda abierta.
  alGuardar: (
    guardado: Guardado,
    tras: { despues: TrasElEnvio['despues']; pedirFoco: () => void },
  ) => void
  // Sólo desde la hoja de cotizar: pide su permiso (`contexto`), lo buscado en el panel llega puesto y, sin conexión, no se puede crear.
  cotizar?: {
    // El VIN, el lote o el enlace buscado, en los campos que les corresponden.
    precarga: DatosDeSubasta | null
    // Lo que arranca pegado en «Traer de la subasta» y si se consulta al abrir (cada consulta gasta cuota de apibara).
    textoInicial: string
    consultarAlMontar: boolean
  }
}

export type PropsDelAlta = DatosDelAlta & {
  // El acomodo y el campo activo del origen, ya leídos.
  alta: AltaParaCrear
  modelo: ModeloDelAcomodo<CampoDelAlta>
  abierto: boolean
  marco: MarcoDelAlta
  etiqueta: string
  destino: DestinoDelAlta
}

// Las tarjetas del acomodo del origen, colocadas, y el campo que abre activo: el de la persona → el del origen → el de fábrica, el que siga en el
// alta.
function useAcomodo({ origen, apibara, campoActivoPropio, alta, modelo, destino }: PropsDelAlta) {
  const consulta = destino.cotizar?.consultarAlMontar === true && apibara.activa
  return useMemo(
    () => ({
      tarjetas: aplicarElAcomodo(alta.acomodo, modelo),
      // Si se abrió para traer, el foco va a lo pegado.
      campoActivo: consulta
        ? TRAER_DE_LA_SUBASTA
        : campoQueAbreActivo({
            propio: campoActivoPropio,
            delOrigen: alta.campoActivo,
            fabrica: campoActivoDeFabrica(origen.tipo, apibara.activa),
            claves: clavesQuePuedenAbrir(alta.acomodo, modelo, apibara.activa),
          }),
    }),
    [campoActivoPropio, alta, origen.tipo, apibara.activa, modelo, consulta],
  )
}

// Tras guardar con `Ctrl/Cmd+Enter` (`pedido`), el foco vuelve al campo activo recién cuando los campos dejan de estar deshabilitados por el envío.
function useFocoTrasSeguir(pedidoRef: RefObject<boolean>, enCurso: boolean, campoActivo: string) {
  useEffect(() => {
    if (pedidoRef.current && !enCurso) {
      pedidoRef.current = false
      elementoDelControlDelAlta(campoActivo)?.focus()
    }
  })
}

// «Traer de la subasta» en el lugar que le da el acomodo (sin su propio marco), con los enlaces por alta del origen.
function SubastaDelAlta({
  datos,
  activos,
  fuentes,
  estado,
  subasta,
}: {
  datos: PropsDelAlta
  activos: readonly CampoDeLayout[]
  fuentes: ReturnType<typeof useFuentesDelPanel>['fuentes']
  estado: ReturnType<typeof useFormularioDeVehiculo>
  subasta: ReturnType<typeof useGuardadoDeSubasta>
}) {
  return (
    <AltaPorSubasta
      origen={datos.origen}
      campos={activos}
      fuentes={fuentes}
      estado={estado}
      apibara={datos.apibara}
      traerFotos={subasta.traerFotos}
      guardado={subasta.guardado}
      enlacesPorAlta={datos.alta.enlacesPorAlta}
      {...(datos.destino.cotizar
        ? {
            contexto: 'cotizar' as const,
            textoInicial: datos.destino.cotizar.textoInicial,
            consultarAlMontar: datos.destino.cotizar.consultarAlMontar,
          }
        : {})}
    />
  )
}

// El alta de vehículo con todo lo suyo, una vez leído el acomodo del origen: el estado del formulario y su borrador, lo de la subasta, qué pasa
// al guardar, el foco en el campo que abre activo y el cierre con cambios. Se monta en cada apertura (el cuerpo del modal se va al cerrarse):
// arranca del borrador, con otro id.
export function AltaCargada(props: PropsDelAlta) {
  const { origen, campos, categorias, abierto, marco, etiqueta, destino } = props
  const idFormulario = useId()
  const router = useRouter()
  const { tarjetas, campoActivo } = useAcomodo(props)
  const { activos, fuentes } = useFuentesDelPanel({ origen, campos, categorias, vehiculo: null })
  const subasta = useGuardadoDeSubasta(origen.id)
  // Lo que sigue a guardar espera a que el envío termine (9-7): se encola acá y se suelta con el `enCurso` del formulario.
  const tras = useTrasElEnvio()
  const enfocarRef = useRef(false)
  const alCotizar = destino.cotizar !== undefined
  const estado = useFormularioDeVehiculo({
    origenId: origen.id,
    vehiculo: null,
    fuentes,
    activo: abierto,
    alGuardar: (datos) => {
      subasta.despuesDeGuardar(datos)
      destino.alGuardar(datos, {
        despues: tras.despues,
        pedirFoco: () => {
          enfocarRef.current = true
        },
      })
    },
    ...(destino.cotizar
      ? { contexto: 'cotizar', precarga: destino.cotizar.precarga, exigeRed: true }
      : {}),
  })
  useSoltarTrasElEnvio(tras, estado.enCurso)
  useFocoTrasSeguir(enfocarRef, estado.enCurso, campoActivo)
  // Esc, la ✕ y «Cancelar»: sin nada escrito cierra; con algo, pregunta en el pie. «Descartar» tira también el borrador.
  const salida = useCierreConCambios({
    hayCambios: estado.hayCambios,
    alCerrar: destino.cerrar,
    alDescartar: estado.descartarBorrador,
    abierto,
  })
  useFocoAlLlegarAbierto(abierto, campoActivo, elementoDelControlDelAlta)
  useAjustesDelMarco(marco, {
    alCerrar: salida.intentarCerrar,
    bloqueado: estado.enCurso,
    campoActivo: () => elementoDelControlDelAlta(campoActivo),
  })
  // En la hoja de cotizar nada se guarda solo al volver la red: el motivo va junto al botón, apagado.
  const sinRed = alCotizar && !estado.enLinea

  return (
    <>
      <FormularioDelAltaDeVehiculo
        id={idFormulario}
        estado={sinRed && !estado.esperandoConexion ? { ...estado, enLinea: true } : estado}
        fuentes={fuentes}
        tarjetas={tarjetas}
        subasta={
          origen.tipo === 'subasta' ? (
            <SubastaDelAlta
              datos={props}
              activos={activos}
              fuentes={fuentes}
              estado={estado}
              subasta={subasta}
            />
          ) : null
        }
        alRecargar={() => {
          estado.descartarBorrador()
          router.refresh()
        }}
      />
      <EnElPie marco={marco}>
        <PieDelAlta
          etiqueta={etiqueta}
          idFormulario={idFormulario}
          enCurso={estado.enCurso}
          salida={salida}
          alCancelar={destino.cerrar}
          motivo={sinRed ? 'Sin conexión: se puede crear cuando vuelva la red.' : null}
        />
      </EnElPie>
    </>
  )
}
