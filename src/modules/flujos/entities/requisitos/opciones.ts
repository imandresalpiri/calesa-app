// Lo que el bloque de requisitos necesita leer aparte para nombrar las cosas: los tipos de documento (un requisito de documento los nombra por id).
// Se lee del servidor una vez por flujo (`infra/requisitos/opciones.ts`); otra área tiene su propia lectura de los mismos tipos: un área no importa otra.
// También las fases activas del otro flujo del mismo origen (para las esperas) y las que ya esperan sus requisitos.

// Cuántos tipos se leen por grupo (los compartidos y los del flujo); la lectura pide uno más para saber si hay más.
export const TOPE_DE_TIPOS_PARA_REQUISITOS = 100
// Y cuántas fases del otro flujo.
export const TOPE_DE_FASES_PARA_REQUISITOS = 200

export type TipoParaRequisito = {
  id: string
  nombre: string
  formatos: string[]
  activo: boolean
  // Es de este flujo (si no, es compartido).
  delFlujo: boolean
  // Un compartido que tapa un propio activo del flujo: quién lo tapa («el de Miami», `quienTapa`); nulo si no está tapado.
  tapadoPor: string | null
}

// Un requisito nuevo sólo pide un tipo activo que el flujo no tape.
export function seOfreceParaUnoNuevo(tipo: TipoParaRequisito): boolean {
  return tipo.activo && tipo.tapadoPor === null
}

// El nombre con que se ve un tipo que un requisito ya pide: uno tapado lo dice («Factura (tapado por el de Miami)»); el requisito sigue pidiéndolo.
export function nombreDelTipo(tipo: TipoParaRequisito): string {
  return tipo.tapadoPor === null ? tipo.nombre : `${tipo.nombre} (tapado por ${tipo.tapadoPor})`
}

// Una fase activa del otro flujo: en un origen, la logística espera a sus repuestos y los repuestos a su logística.
export type FaseDelOtroFlujo = { id: string; nombre: string }

// Una fase activa a la que ya espera un requisito guardado, fuera del otro flujo del origen (una espera guardada no se revalida): lleva el nombre de su flujo.
export type FaseYaEsperada = FaseDelOtroFlujo & { flujo: string }

export type OpcionesDeRequisitos = {
  tipos: TipoParaRequisito[]
  // Algún grupo llegó a su tope: no están todos los tipos.
  truncado: boolean
  // Las fases activas del otro flujo del mismo origen, por orden: lo que una espera nueva puede esperar. El de los proyectos sin vehículo no tiene otro.
  fases: FaseDelOtroFlujo[]
  // Sólo para nombrarlas: no se ofrecen.
  yaEsperadas: FaseYaEsperada[]
  fasesTruncado: boolean
}
