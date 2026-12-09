// Los ajustes de forma que la semilla del cotizador le hace a lo que lee de la demo, antes de escribirlo. Puros e idempotentes: se reaplican
// en cada corrida, así correr el generador dos veces da lo mismo. Uno nuevo va cuando la forma guardada en la demo no pasa las validaciones de
// hoy (`pnpm db:reset` cae con la regla y su `donde`): se nombra por su regla, lleva una línea que lo explica y se anota en `docs/DECISIONES.md`.
// Nunca se afloja un `validar_*`.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Storage: la `variante` de una celda `logo` que nombra un logo de la empresa (un id de `logos_empresa`) se quita. Ese logo vive en Storage y la
// semilla no lo trae: la celda dibuja el Principal (el de fábrica en una base nueva). `oscuro` no nombra un archivo y se queda.
function sinLogoDeStorage(tarjeta) {
  if (!Array.isArray(tarjeta?.celdas)) return tarjeta
  return {
    ...tarjeta,
    celdas: tarjeta.celdas.map((celda) => {
      const c = celda?.contenido
      if (c?.tipo !== 'logo' || typeof c.variante !== 'string' || !UUID.test(c.variante))
        return celda
      const resto = { ...c }
      delete resto.variante
      return { ...celda, contenido: resto }
    }),
  }
}

/** Un origen del documento de la demo con sus ajustes. */
export function arreglarOrigen(origen) {
  if (!origen.tarjeta) return origen
  return {
    ...origen,
    tarjeta: { ...origen.tarjeta, definicion: sinLogoDeStorage(origen.tarjeta.definicion) },
  }
}
