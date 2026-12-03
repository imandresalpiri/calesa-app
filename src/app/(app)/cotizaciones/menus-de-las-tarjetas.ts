'use server'

import { z } from 'zod'
import {
  leerAprobadasDeCotizaciones,
  leerUnaDelListado,
  type MenuDeUnaFila,
} from '@/modules/cotizaciones'
import { requerirSesion } from '@/modules/equipo'
import { TARJETAS_EN_LA_FICHA } from '@/shared/lib/paginacion'
import { fallo, ok, type Resultado } from '@/shared/lib/errores'
import { menusDeLaPagina, type FilaParaElMenu } from './menus-de-la-pagina'

const esquema = z.array(z.guid()).max(TARJETAS_EN_LA_FICHA)

const NO_PUDIMOS = 'No pudimos cargar las acciones de las cotizaciones.'

// El «⋯» de las tarjetas de una ficha (la del lead y la del vehículo leen sus tarjetas desde el navegador): lo mismo que el listado calcula en el servidor, para a lo sumo
// `TARJETAS_EN_LA_FICHA` ids. Cada una por su clave primaria con la RLS de quien mira (lo que no ve no llega y su tarjeta queda sin «⋯»), las aprobadas en una lectura y las marcas en tres.
// Sólo elige qué se dibuja: cada RPC vuelve a decidir al actuar.
export async function leerMenusDeLasTarjetas(
  ids: readonly string[],
): Promise<Resultado<Record<string, MenuDeUnaFila>>> {
  const pedidos = esquema.safeParse(ids)
  if (!pedidos.success) {
    return fallo('validacion', NO_PUDIMOS)
  }
  const sesion = await requerirSesion()
  const leidas = await Promise.all(pedidos.data.map((id) => leerUnaDelListado(id)))
  const filas = leidas.flatMap((lectura) =>
    lectura.ok && lectura.data !== null ? [lectura.data] : [],
  )
  const aprobadas = await leerAprobadasDeCotizaciones(filas.map((fila) => fila.id))
  const lasAprobadas = aprobadas.ok ? aprobadas.data : new Set<string>()
  const paraElMenu: FilaParaElMenu[] = filas.map((fila) => ({
    ...fila,
    aprobada: lasAprobadas.has(fila.id),
  }))
  return ok(await menusDeLaPagina(sesion, paraElMenu))
}
