// Los dos números de un lead y cómo se escriben (los usan `leads` y `vehiculos`). La base ya resolvió cuál ve cada persona: el global
// (`leads.numero`) llega sólo a quien tiene `leads.numero_global.ver` y el propio (el consecutivo de quien
// creó el lead) llega a su creador y a quien tiene ese permiso. Acá no se decide quién ve qué: un número que
// llega nulo no se dibuja, y nada pregunta por un rol ni por un permiso.
import { z } from 'zod'
import { formatearNumero } from '@/shared/lib/formato'

export type NumerosDeLead = Readonly<{
  // El global: el consecutivo de toda la empresa. Nulo si quien mira no tiene el permiso.
  numero: number | null
  // El propio: el consecutivo de quien creó el lead. Nulo si no se ve (o el lead no tiene creador).
  numeroPropio: number | null
  // Quién lo creó, sólo cuando el propio que se ve no es de quien mira.
  creadorDelPropio: string | null
}>

export const SIN_NUMEROS: NumerosDeLead = {
  numero: null,
  numeroPropio: null,
  creadorDelPropio: null,
}

// Los campos que traen los dos números en una fila de `leads_vista` o en lo que devuelve una RPC. Para
// sumarlos a un `z.object({ …, ...CAMPOS_DE_NUMEROS })`.
export const CAMPOS_DE_NUMEROS = {
  numero: z.number().nullable().optional(),
  numero_propio: z.number().nullable().optional(),
  numero_propio_creador: z.string().nullable().optional(),
}

type CrudoDeNumeros = {
  numero?: number | null
  numero_propio?: number | null
  numero_propio_creador?: string | null
}

export function numerosDesde(crudo: CrudoDeNumeros): NumerosDeLead {
  return {
    numero: crudo.numero ?? null,
    numeroPropio: crudo.numero_propio ?? null,
    creadorDelPropio: crudo.numero_propio_creador ?? null,
  }
}

export type NumeroEscrito = Readonly<{
  // El que va primero: el global si se ve; si no, el propio. Nulo si no se ve ninguno.
  principal: string | null
  // El otro, cuando se ven los dos.
  secundario: string | null
}>

// El número propio dicho en dos partes: «Tu n.º 12» (el de quien mira: sin `creador`) o «N.º 12» con quien lo creó («N.º 12 · Berta»). Nulo si no
// se ve. Lo comparten `escribirNumeros()` y la explicación de por qué una fila coincide con el número buscado.
export function partesDelPropio(
  numeros: NumerosDeLead,
  formatear: (valor: number) => string,
): { numero: string; creador: string | null } | null {
  if (numeros.numeroPropio === null) {
    return null
  }
  return numeros.creadorDelPropio
    ? { numero: `N.º ${formatear(numeros.numeroPropio)}`, creador: numeros.creadorDelPropio }
    : { numero: `Tu n.º ${formatear(numeros.numeroPropio)}`, creador: null }
}

// «N.º 1.234» el global, «Tu n.º 12» el propio de quien mira, «N.º 12 · Berta» el propio de otra persona. El
// número se formatea con el locale de la empresa (`formatear`): nunca a mano.
export function escribirNumeros(
  numeros: NumerosDeLead,
  formatear: (valor: number) => string,
): NumeroEscrito {
  const global = numeros.numero === null ? null : `N.º ${formatear(numeros.numero)}`
  const partes = partesDelPropio(numeros, formatear)
  const propio = partes
    ? partes.creador
      ? `${partes.numero} · ${partes.creador}`
      : partes.numero
    : null
  return global
    ? { principal: global, secundario: propio }
    : { principal: propio, secundario: null }
}

// El propio como lo muestra la ficha, a la vista y sin «Tu»: «N.º 12» (el de quien mira) o «N.º 12 · Berta» (el de otra persona: sin el nombre
// se leería como de quien mira). Nulo si no se ve. La lista y las demás pantallas siguen con `escribirNumeros()`.
export function escribirPropio(
  numeros: NumerosDeLead,
  formatear: (valor: number) => string,
): string | null {
  if (numeros.numeroPropio === null) {
    return null
  }
  const numero = `N.º ${formatear(numeros.numeroPropio)}`
  return numeros.creadorDelPropio ? `${numero} · ${numeros.creadorDelPropio}` : numero
}

// El global dicho en una línea corta, para «Información del lead»: «N.º 124 en toda la empresa». Nulo si no llegó (quien mira no tiene
// `leads.numero_global.ver`: la base no lo manda).
export function globalEnFrase(
  numeros: NumerosDeLead,
  formatear: (valor: number) => string,
): string | null {
  return numeros.numero === null ? null : `N.º ${formatear(numeros.numero)} en toda la empresa`
}

// El número principal en una frase («Ya existe: Ana (N.º 1.234)»): con el locale de fábrica, porque quien arma la
// frase no conoce el de la empresa. Nulo si no se ve ninguno.
export function numeroEnFrase(numeros: NumerosDeLead): string | null {
  return escribirNumeros(numeros, (valor) => formatearNumero(valor, { decimales: 0 })).principal
}
