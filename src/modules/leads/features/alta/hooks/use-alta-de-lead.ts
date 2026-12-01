'use client'

import { useRegional } from '@/shared/ui/regional'
import { useMemo, useState } from 'react'
import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { useReintentoAlVolver } from '@/shared/ui/use-reintento-al-volver'
import {
  hayAlgoEscritoEnElAlta,
  valoresIniciales,
  type ContextoDeAlta,
} from '../../../entities/alta'
import type { CampoDeLead } from '../../../entities/campo'
import { accionesDelEstado, limpio, nuevoId } from './estado-del-alta'
import { useBorradorDelAlta } from './use-borrador-del-alta'
import { useVerificacionDelAlta, vistaDelTelefono } from './use-verificacion-del-alta'
import { useEnvioDelAlta, type Despues, type Guardado } from './use-envio-del-alta'
import { usePaisDelAlta } from './use-pais-del-alta'

export type { Despues, Guardado } from './use-envio-del-alta'

type Args = {
  contexto: ContextoDeAlta
  layout: readonly CampoDeLead[]
  zona: string
  // El modal está abierto: sólo entonces se verifica el teléfono y se repone un borrador.
  abierto: boolean
  alGuardar: (guardado: Guardado, despues: Despues) => void
}

// El estado de «Nuevo lead»: los datos, los teléfonos extra, el teléfono verificado al tipear, lo escrito en un borrador y, si se cae la
// conexión, todo conservado y el guardado reintentado al volver. Vive en el componente que no se desmonta: cerrar el modal no pierde lo
// escrito.
export function useAltaDeLead({ contexto, layout, zona, abierto, alGuardar }: Args) {
  const { locale } = useRegional()
  const [ultimoOrigen, setUltimoOrigen] = useState(contexto.ultimoOrigenId)
  const iniciales = useMemo(
    () => valoresIniciales({ ...contexto, ultimoOrigenId: ultimoOrigen }, layout, zona, locale),
    [contexto, layout, zona, locale, ultimoOrigen],
  )
  const [estado, setEstado] = useState(() => limpio(nuevoId(), iniciales))
  const yaAbierto = useAbiertoAlgunaVez(abierto)
  const pais = usePaisDelAlta({ contexto, layout, iniciales, estado, setEstado, activo: yaAbierto })
  const borrador = useBorradorDelAlta({ estado, setEstado, iniciales, activo: yaAbierto })

  const { verificacion, adoptar } = useVerificacionDelAlta({ contexto, estado, abierto })

  const { crear, enCurso } = useEnvioDelAlta({
    estado,
    setEstado,
    layout,
    contexto,
    zona,
    telefono: { ...verificacion, adoptar: estado.adoptar },
    alGuardado: (guardado, origenId, despues) => {
      borrador.limpiar()
      const origen = origenId ?? ultimoOrigen
      setUltimoOrigen(origen)
      // Listo para el siguiente: otro intento, otro formulario, el mismo origen.
      const siguientes = valoresIniciales(
        { ...contexto, ultimoOrigenId: origen },
        layout,
        zona,
        locale,
      )
      setEstado(limpio(nuevoId(), siguientes))
      alGuardar(guardado, despues)
    },
  })
  // Al volver la conexión sale solo lo que quedó esperando, con lo que se había pedido después: el intento lleva su id y guardar lo
  // ya guardado devuelve lo mismo.
  const enLinea = useReintentoAlVolver(estado.pendiente ? true : null, () => crear())

  return {
    valores: estado.valores,
    errores: estado.errores,
    extras: estado.extras,
    // Algo que se perdería al cerrar o al irse a otra pantalla: lo pregunta el pie del modal.
    hayCambios: hayAlgoEscritoEnElAlta(estado.valores, estado.extras),
    // Tira lo escrito y deja el formulario listo para otro lead.
    descartar: () => {
      borrador.limpiar()
      setEstado(limpio(nuevoId(), iniciales))
    },
    aviso: estado.aviso,
    enCurso,
    enLinea,
    esperandoConexion: estado.pendiente,
    // Lo que se sabe del teléfono.
    telefono: vistaDelTelefono({ verificacion, adoptar, contexto, linea: pais.linea }),
    pais: pais.campo,
    anuncioDelPais: pais.anuncio,
    cambiar: pais.cambiar,
    ...accionesDelEstado(setEstado, contexto.telefonoCc),
    crear,
  }
}

export type AltaDeLead = ReturnType<typeof useAltaDeLead>
