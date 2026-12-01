// El campo que abre activo en un alta (docs/GLOSARIO.md › «Campo que abre activo»): la clave del control del formulario que recibe el foco al
// abrirla. En «Nuevo lead» lo eligen la empresa (`ajustes_leads.alta_campo_activo`) y cada persona (la preferencia `leads.alta.campo_activo`);
// en el alta de vehículo, cada origen (`vehiculos_alta_por_origen.campo_activo`) y cada persona, una preferencia por origen
// (`vehiculos.alta.campo_activo.<id del origen>`). Lo leen `leads`, `vehiculos` y `equipo`, por eso vive aquí. La forma es la del `check` de
// cada columna y de cada preferencia.

export const CLAVE_DEL_CAMPO_ACTIVO_DEL_ALTA = 'leads.alta.campo_activo'

// Espejo del `check` (`^[a-z][a-z0-9_]{1,40}$`): la clave de un dato fijo (`telefono_principal`, `nombre`) o de un campo de los leads.
export const FORMA_DE_CLAVE_DE_CAMPO = /^[a-z][a-z0-9_]{1,40}$/

// Sin elegir nadie, abre en el teléfono principal.
export const CAMPO_ACTIVO_DE_FABRICA = 'telefono_principal'

export function esClaveDeCampo(valor: unknown): valor is string {
  return typeof valor === 'string' && FORMA_DE_CLAVE_DE_CAMPO.test(valor)
}

// La preferencia del alta de vehículo de un origen: el prefijo más el id del origen (el `check` de `preferencias_usuario` lo exige así).
export const PREFIJO_DEL_CAMPO_ACTIVO_DE_VEHICULOS = 'vehiculos.alta.campo_activo.'

export type ClaveDelCampoActivoDeVehiculos =
  `${typeof PREFIJO_DEL_CAMPO_ACTIVO_DE_VEHICULOS}${string}`

const FORMA_DE_LA_CLAVE_DE_VEHICULOS =
  /^vehiculos\.alta\.campo_activo\.[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

export function claveDelCampoActivoDeVehiculos(origenId: string): ClaveDelCampoActivoDeVehiculos {
  return `${PREFIJO_DEL_CAMPO_ACTIVO_DE_VEHICULOS}${origenId}`
}

export function esClaveDelCampoActivoDeVehiculos(
  clave: unknown,
): clave is ClaveDelCampoActivoDeVehiculos {
  return typeof clave === 'string' && FORMA_DE_LA_CLAVE_DE_VEHICULOS.test(clave)
}

// El id del origen de una clave bien formada.
export const origenDeLaClaveDeVehiculos = (clave: ClaveDelCampoActivoDeVehiculos): string =>
  clave.slice(PREFIJO_DEL_CAMPO_ACTIVO_DE_VEHICULOS.length)
