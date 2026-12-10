import { resultadoDeCrear, type ErrorDeCrear, type ResultadoDeCrear } from './guardado'

// Lo que vuelve de `cotizacion_guardar()` (4.15-3): lo de `cotizacion_crear()` (`resultadoDeCrear`: la respuesta tiene la misma forma, y los códigos de la hoja, los mismos) más
// tres casos propios, que se leen **antes**:
// - PT409 sin `details`: el conflicto de versión. Su mensaje (`_conflicto_de_edicion`) sólo nombra a una persona y cuándo, y es lo único de la base que se muestra.
// - 22023 `intento_reusado`: el mismo guardado con otros datos.
// - 22023 con `hint` `vehiculo` y sin `details`: el vehículo se compara antes que la versión (`cotizacion_guardar`). La hoja nunca lo quita: sin cambiarlo, la cotización
//   cambió de vehículo mientras estaba abierta. `resultadoDeCrear` lo leería como «Este origen pide un vehículo para guardar.», que engaña aquí. Una que pasó a final
//   da 23514 `final_bloqueada` (lo lee `resultadoDeCrear`).
// Y uno que depende de la hoja: con `cambiaElVehiculo`, un 42501 sin `details` es del vehículo nuevo (`vehiculo_sin_acceso`: no existe, está en la papelera o dejó de verse).
// La base no distingue sus 42501 y su mensaje nunca se lee; si fuera de la cotización (raro: la base la mira antes), elegir otro vuelve a fallar y la persona recarga.
// Y con `cambiaElLead`, un 22023 con `hint` `lead` sin `details` es del lead elegido (`lead_sin_acceso`), no el «tu rol ahora pide el cliente» de crear.
// Un D2 (la fórmula o un tipo de cambio) no puede llegar de guardar: si llega, es «otro».
const LARGO_MAXIMO_DEL_MENSAJE = 300
const ESTE_CAMBIO = 'Esta cotización cambió.'

// Los tres casos propios de guardar, leídos del error antes que lo de crear; nulo si es otro.
function rechazoPropio(error: ErrorDeCrear): ResultadoDeCrear | null {
  const details = error.details || null
  const hint = error.hint || null
  if (error.code === 'PT409' && details === null) {
    const mensaje = error.message.trim().slice(0, LARGO_MAXIMO_DEL_MENSAJE)
    return { tipo: 'rechazo', motivo: 'version_cambiada', mensaje: mensaje || ESTE_CAMBIO }
  }
  if (error.code === '22023' && details === 'intento_reusado') {
    return { tipo: 'rechazo', motivo: 'guardado_reusado' }
  }
  if (error.code === '22023' && details === null && hint === 'vehiculo') {
    return { tipo: 'rechazo', motivo: 'cotizacion_cambio' }
  }
  return null
}

// Lo que la hoja eligió y ya no se puede usar; nulo si es otro.
function rechazoDeLoElegido(
  error: ErrorDeCrear,
  { cambiaElVehiculo, cambiaElLead }: { cambiaElVehiculo?: boolean; cambiaElLead?: boolean },
): ResultadoDeCrear | null {
  if (error.details) {
    return null
  }
  if (cambiaElVehiculo === true && error.code === '42501') {
    return { tipo: 'rechazo', motivo: 'vehiculo_sin_acceso' }
  }
  if (cambiaElLead === true && error.code === '22023' && error.hint === 'lead') {
    return { tipo: 'rechazo', motivo: 'lead_sin_acceso' }
  }
  return null
}

export function resultadoDeGuardar(
  respuesta: {
    data: unknown
    error: ErrorDeCrear | null
  },
  cambios: { cambiaElVehiculo?: boolean; cambiaElLead?: boolean } = {},
): ResultadoDeCrear {
  const { error } = respuesta
  const propio = error?.code ? rechazoPropio(error) : null
  if (propio !== null) {
    return propio
  }
  const deLoElegido = error ? rechazoDeLoElegido(error, cambios) : null
  if (deLoElegido !== null) {
    return deLoElegido
  }
  const resultado = resultadoDeCrear(respuesta)
  const esUnD2 =
    resultado.tipo === 'rechazo' &&
    (resultado.motivo === 'desactualizada_formula' ||
      resultado.motivo === 'desactualizada_tipo_cambio')
  return esUnD2 ? { tipo: 'rechazo', motivo: 'otro' } : resultado
}
