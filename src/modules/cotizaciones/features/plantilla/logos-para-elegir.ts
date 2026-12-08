import 'server-only'
import { leerLogos } from '@/modules/empresa'
import { urlPublica } from '@/shared/lib/almacen'
import type { ResultadoDeAccion } from '@/shared/lib/enviar-accion'
import type { LogoParaElegir } from '../../entities/plantilla/edicion/logo'

// Los logos de la empresa para «Cuál logo» (`leerLogos()`, con la sesión de quien mira): todos, los fijos aunque no tengan archivo, con la URL pública de `marca`.
// Va en `features/` porque cruza con `empresa` (una composición de área no importa otro módulo).
export async function leerLogosParaElegir(): Promise<ResultadoDeAccion<LogoParaElegir[]>> {
  const logos = await leerLogos()
  if (!logos.ok) return logos
  return {
    ok: true,
    data: logos.data.variantes.map((v) => ({
      id: v.id,
      nombre: v.nombre,
      url: v.ruta === null ? null : urlPublica('marca', v.ruta),
    })),
  }
}
