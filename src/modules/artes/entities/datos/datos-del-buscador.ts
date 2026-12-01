// Los datos que el buscador de datos del editor de artes ofrece (en «Agregar › Texto con datos» y en la pestaña «Textos»): los de
// `gruposParaAgregar()` en una sola lista, cada uno con el título de su grupo, y los más usados marcados como atajo. Puro.
import { gruposParaAgregar } from './grupos-para-agregar'
import type { CatalogoDelArte } from './variables-del-arte'

// Los que van a la vista sin abrir el buscador: el vehículo, su año, el total, el cliente y quien comparte (nombre y WhatsApp). Fijos: lo que
// «más usa la empresa» no se mide.
export const CLAVES_MAS_USADAS: readonly string[] = [
  'vehiculo',
  'anio',
  'total',
  'cliente',
  'asesor',
  'whatsapp',
]

export type DatoDelBuscador = { clave: string; etiqueta: string; grupo: string; atajo?: boolean }

export function datosDelBuscador(
  catalogo: CatalogoDelArte,
  { origen, celdas }: { origen: string; celdas: readonly string[] },
): DatoDelBuscador[] {
  return gruposParaAgregar(catalogo, { origen, celdas }).flatMap((grupo) =>
    grupo.datos.map(({ clave, etiqueta }) => ({
      clave,
      etiqueta,
      grupo: grupo.titulo,
      ...(CLAVES_MAS_USADAS.includes(clave) ? { atajo: true } : {}),
    })),
  )
}
