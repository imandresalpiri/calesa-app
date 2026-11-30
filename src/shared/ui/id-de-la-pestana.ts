// El `id` de la pestaña `clave` de una barra con `prefijoDeId` (`<PestanasConDesborde>`): lo que ella abre se nombra con `aria-labelledby`. Sin `'use client'`: lo
// llaman también las páginas de servidor.
export const idDeLaPestana = (prefijo: string, clave: string): string => `${prefijo}-${clave}`
