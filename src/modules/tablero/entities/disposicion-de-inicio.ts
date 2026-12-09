// La disposición de Inicio (glosario): qué bloques ve la persona, en qué orden y de qué ancho. Reglas puras, cero I/O.

export type AnchoDeBloque = 'normal' | 'doble'
export type BloqueElegido = { clave: string; visible: boolean; ancho: AnchoDeBloque }
// Lo que se guarda como `inicio.bloques`: el orden de la lista es el de la persona. null = Inicio como viene de fábrica.
export type PreferenciaDeInicio = readonly BloqueElegido[] | null

// Una fila por cada bloque que la persona puede ver. Una clave que ya no existe (o que no puede ver) se ignora; un bloque que la preferencia
// no nombra va al final, visible y de un ancho; una clave repetida cuenta una vez.
export function disposicionDeInicio(
  visibles: readonly { clave: string }[],
  preferencia: PreferenciaDeInicio,
): readonly BloqueElegido[] {
  const faltan = new Set(visibles.map((bloque) => bloque.clave))
  const elegidos = (preferencia ?? []).filter((bloque) => faltan.delete(bloque.clave))
  const nuevos = visibles
    .filter((bloque) => faltan.has(bloque.clave))
    .map(({ clave }): BloqueElegido => ({ clave, visible: true, ancho: 'normal' }))
  return [...elegidos, ...nuevos]
}

// Lo que se guarda: las filas en su orden y, en el lugar que tenían, lo elegido de los bloques que hoy no puede ver (un rol que cambia o
// «Ver como» no borran nada).
export function preferenciaDeInicio(
  filas: readonly BloqueElegido[],
  anterior: PreferenciaDeInicio,
): BloqueElegido[] {
  const nueva = [...filas]
  const puestas = new Set(filas.map((fila) => fila.clave))
  for (const [lugar, bloque] of (anterior ?? []).entries()) {
    if (!puestas.has(bloque.clave)) {
      puestas.add(bloque.clave)
      nueva.splice(lugar, 0, bloque)
    }
  }
  return nueva
}

export function cambiarBloque(
  filas: readonly BloqueElegido[],
  clave: string,
  cambio: Partial<Omit<BloqueElegido, 'clave'>>,
): readonly BloqueElegido[] {
  return filas.map((fila) => (fila.clave === clave ? { ...fila, ...cambio } : fila))
}

// Para saber si el servidor ya trae lo que la persona eligió.
export function firmaDeInicio(preferencia: PreferenciaDeInicio): string {
  return preferencia === null
    ? 'fabrica'
    : preferencia.map((b) => `${b.clave}:${String(b.visible)}:${b.ancho}`).join('|')
}
