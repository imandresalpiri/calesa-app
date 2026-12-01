// Lo que el selector «#» ofrece de la agenda y de repuestos, leído desde el navegador con la sesión de quien escribe: `chat_menciones_buscar`
// (invocadora: la RLS de cada tabla decide; los proyectos, sólo con `repuestos.ver`), hasta `POR_CLASE_DE_MENCION` por clase y cancelable con su
// `AbortSignal`. Nunca lanza: con la señal ya cancelada no pide nada y da `ok([])`; quien cancela no mira la respuesta.
import { errorDePostgrest, fallo, ok, type Resultado } from '@/shared/lib/errores'
import { createClient } from '@/shared/lib/supabase/browser'
import {
  esquemaDeMencionesDeAgenda,
  POR_CLASE_DE_MENCION,
  type FilaDeMencionDeAgenda,
} from '../entities/busqueda-de-menciones'
import type { BuscadorDeMencionesDeAgenda } from '../entities/repositorios'

// Una función y no `signal.aborted` suelto: tras un `await` la señal pudo cambiar, y el compilador no lo sabe.
function cancelada(signal: AbortSignal): boolean {
  return signal.aborted
}

export const buscarMencionesDeAgenda: BuscadorDeMencionesDeAgenda = async ({
  texto,
  signal,
}): Promise<Resultado<FilaDeMencionDeAgenda[]>> => {
  if (cancelada(signal)) {
    return ok([])
  }
  try {
    const { data, error } = await createClient()
      .rpc('chat_menciones_buscar', { p_texto: texto, p_tamano: POR_CLASE_DE_MENCION })
      .abortSignal(signal)
    if (error) {
      return { ok: false, error: errorDePostgrest(error) }
    }
    const filas = esquemaDeMencionesDeAgenda.safeParse(data)
    return filas.success ? ok(filas.data) : fallo('inesperado', 'No se pudo buscar.')
  } catch {
    return fallo('inesperado', 'No pudimos llegar al servidor.')
  }
}
