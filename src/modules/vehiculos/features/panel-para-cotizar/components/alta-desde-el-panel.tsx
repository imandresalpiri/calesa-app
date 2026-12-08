'use client'

import { ArrowLeftIcon } from 'lucide-react'
import { useEffect, useId, useMemo } from 'react'
import { concordar, useLayoutActivo, type LayoutActivo } from '@/modules/origenes/client'
import { elementoDelControlDelAlta } from '@/shared/ui/acomodo/foco-del-alta'
import { Button } from '@/shared/ui/button'
import { EstadoError } from '@/shared/ui/estados'
import { PieDelPanel } from '@/shared/ui/pie-del-panel'
import { Skeleton } from '@/shared/ui/skeleton'
import { avisarExito } from '@/shared/ui/toasts'
import { useCierreConCambios } from '@/shared/ui/use-cierre-con-cambios'
import type { AltaParaCrear } from '../../../entities/alta-por-origen'
import {
  campoActivoDeFabrica,
  campoQueAbreActivo,
  clavesQuePuedenAbrir,
} from '../../../entities/campo-activo-del-alta'
import { modeloDelAlta } from '../../../entities/modelo-del-alta'
import { ordenDelAlta } from '../../../entities/orden-del-alta'
import { FormularioDelAltaDeVehiculo } from '../../alta/components/formulario-del-alta-de-vehiculo'
import { useFormularioDeVehiculo, type Guardado } from '../../alta/hooks/use-formulario-de-vehiculo'
import { useFuentesDelPanel } from '../../alta/hooks/use-fuentes-del-panel'
import { useLecturaDelAlta } from '../../alta/hooks/use-lectura-del-alta'
import { AltaPorSubasta } from '../../subasta/components/alta-por-subasta'
import { useGuardadoDeSubasta } from '../../subasta/hooks/use-guardado-de-subasta'
import type { AltaDelPanel } from '../alta-del-panel'
import type { VistaDeAlta } from '../claves'

type Props = {
  alta: AltaDelPanel
  vista: VistaDeAlta
  // Lo que arranca pegado en «Traer de la subasta» y si consulta al montarse (sólo si se acaba de decidir traerlo).
  textoInicial: string
  consultarAlMontar: boolean
  alVolver: () => void
  // El vehículo que se creó: la hoja lo elige.
  alElegir: (id: string) => void
}

const mayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)

// Las tarjetas del acomodo del origen en una columna (`ordenDelAlta()`, sin el bloque de la subasta: el panel lo abre aparte) y el campo que abre
// activo entre los que quedan (el de la persona → el del origen → el de fábrica; «Traer de la subasta» no está en el formulario).
function useAcomodoDelPanel(
  alta: AltaDelPanel,
  campos: LayoutActivo['campos'],
  leida: AltaParaCrear,
) {
  const { origen, apibara, campoActivoPropio } = alta
  return useMemo(() => {
    const modelo = modeloDelAlta({ tipo: origen.tipo, apibara: apibara.activa, campos })
    const campoActivo = campoQueAbreActivo({
      propio: campoActivoPropio,
      delOrigen: leida.campoActivo,
      fabrica: campoActivoDeFabrica(origen.tipo, apibara.activa),
      claves: clavesQuePuedenAbrir(leida.acomodo, modelo, false),
    })
    return { tarjetas: ordenDelAlta(leida.acomodo, modelo), campoActivo }
  }, [origen.tipo, apibara.activa, campoActivoPropio, campos, leida])
}

// El alta del inventario dentro del panel del vehículo de la hoja de cotizar (`?alta=mano|subasta`): las mismas tarjetas (en una columna), las
// mismas reglas y el mismo borrador (`vehiculo-nuevo-<origen>`) que «Nuevo» en `/vehiculos`. «Crear y elegir» crea el vehículo y la hoja lo elige;
// no hay «Vehículo creado» ni «Abrir ficha» (saldría de la hoja) ni «Guardar y cargar otro». Con varias líneas pegadas, guardar una no elige
// ninguna: quedan las demás.
function AltaCargada(props: Props & { layout: LayoutActivo; leida: AltaParaCrear }) {
  const { alta, layout, leida, vista, textoInicial, consultarAlMontar, alVolver, alElegir } = props
  const { campos, categorias } = layout
  const { origen, apibara } = alta
  const idFormulario = useId()
  const { activos, fuentes } = useFuentesDelPanel({ origen, campos, categorias, vehiculo: null })
  const { tarjetas, campoActivo } = useAcomodoDelPanel(alta, campos, leida)
  const subasta = useGuardadoDeSubasta(origen.id)

  function alGuardar(datos: Guardado) {
    const creado = concordar(origen.genero, { m: 'creado', f: 'creada' })
    avisarExito(`${mayuscula(origen.sustantivo)} #${String(datos.numero ?? '')} ${creado}`)
    subasta.despuesDeGuardar(datos)
    if (!datos.subasta?.clave) {
      alElegir(datos.id)
    }
  }

  const estado = useFormularioDeVehiculo({
    origenId: origen.id,
    vehiculo: null,
    fuentes,
    activo: true,
    alGuardar,
    contexto: 'cotizar',
  })
  const salida = useCierreConCambios({
    hayCambios: estado.hayCambios,
    alCerrar: alVolver,
    alDescartar: estado.descartarBorrador,
  })
  const porSubasta = vista === 'subasta' && origen.tipo === 'subasta'
  // Al abrirse (o al pasar de traer a cargar a mano), el foco va a donde se sigue: lo pegado, o el campo que abre activo (no cambia con el panel
  // abierto: sale de lo leído al abrirlo).
  useEffect(() => {
    const foco = porSubasta
      ? document.getElementById('pegado-de-subasta')
      : elementoDelControlDelAlta(campoActivo)
    foco?.focus()
  }, [porSubasta, campoActivo])

  return (
    <>
      {porSubasta ? (
        <AltaPorSubasta
          origen={origen}
          campos={activos}
          fuentes={fuentes}
          estado={estado}
          apibara={apibara}
          traerFotos={subasta.traerFotos}
          guardado={subasta.guardado}
          enlacesPorAlta={leida.enlacesPorAlta}
          textoInicial={textoInicial}
          consultarAlMontar={consultarAlMontar}
        />
      ) : null}
      <FormularioDelAltaDeVehiculo
        id={idFormulario}
        estado={estado}
        fuentes={fuentes}
        tarjetas={tarjetas}
        enRejilla={false}
        alRecargar={alVolver}
      />
      <PieDelPanel
        salida={salida}
        idFormulario={idFormulario}
        enCurso={estado.enCurso}
        alCancelar={alVolver}
        etiquetaDeGuardar="Crear y elegir"
        etiquetaEnCurso="Creando…"
      />
    </>
  )
}

// El alta se pide recién al abrirse: el layout del origen (106 campos en uno de subasta) y su acomodo no viajan en el documento de la hoja, se leen aquí
// desde el navegador (P2 del 4.14-2c; el acomodo, de la memoria si se leyó hace menos de un minuto). «Volver a la lista» está siempre, también mientras
// carga o si falla.
export function AltaDesdeElPanel(props: Props) {
  const { leido, reintentar } = useLayoutActivo(props.alta.origen.id)
  const lectura = useLecturaDelAlta(props.alta.origen.id)
  return (
    <div className="grid min-w-0 gap-4">
      <div>
        <Button type="button" variant="ghost" className="h-11 md:h-9" onClick={props.alVolver}>
          <ArrowLeftIcon aria-hidden="true" />
          Volver a la lista
        </Button>
      </div>
      {leido.estado === 'listo' && !lectura.leyendo ? (
        <AltaCargada {...props} layout={leido.layout} leida={lectura.alta} />
      ) : leido.estado === 'error' ? (
        <div role="alert">
          <EstadoError titulo="No se pudo abrir el formulario." alReintentar={reintentar} />
        </div>
      ) : (
        <div aria-busy="true" aria-label="Cargando el formulario" className="grid gap-2">
          <Skeleton className="h-11" />
          <Skeleton className="h-11" />
          <Skeleton className="h-11" />
        </div>
      )}
    </div>
  )
}
