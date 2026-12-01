// El campo que abre activo en «Nuevo lead» (docs/GLOSARIO.md › «Campo que abre activo»): la clave del control del formulario que recibe el
// foco al abrir el alta. Lo elige la empresa (`ajustes_leads.alta_campo_activo`) y cada persona (la preferencia `leads.alta.campo_activo`);
// lo leen `leads` y `equipo`, por eso vive aquí. La forma es la del `check` de la columna y de la preferencia.

export const CLAVE_DEL_CAMPO_ACTIVO_DEL_ALTA = 'leads.alta.campo_activo'

// Espejo del `check` (`^[a-z][a-z0-9_]{1,40}$`): la clave de un dato fijo (`telefono_principal`, `nombre`) o de un campo de los leads.
export const FORMA_DE_CLAVE_DE_CAMPO = /^[a-z][a-z0-9_]{1,40}$/

// Sin elegir nadie, abre en el teléfono principal.
export const CAMPO_ACTIVO_DE_FABRICA = 'telefono_principal'

export function esClaveDeCampo(valor: unknown): valor is string {
  return typeof valor === 'string' && FORMA_DE_CLAVE_DE_CAMPO.test(valor)
}
