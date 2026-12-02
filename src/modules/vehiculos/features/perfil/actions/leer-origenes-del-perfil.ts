'use server'

import { integracionActiva } from '@/modules/empresa'
import { getOrigenes } from '@/modules/origenes'
import type { ResultadoDeAccion } from '@/shared/lib/enviar-accion'
import { ok } from '@/shared/lib/errores'
import { actionClient } from '@/shared/lib/safe-action'
import type { OrigenesDelPerfil } from '../../../entities/campo-activo-del-perfil'
import { origenesDondeDaDeAlta } from '../../../entities/permisos'

// Los orígenes del modal «Nuevo vehículo abre en», leídos al abrirlo: los activos donde la persona da de alta (con su permiso en cada uno) y si la
// consulta de subastas está encendida. No viajan en el documento de `/perfil`: con 100 orígenes, la lista entera lo pasaría de su presupuesto.
// Sólo lee lo que la RLS ya le deja ver; la preferencia la escribe `guardarPreferencia()` de `equipo`.
export const leerOrigenesDelPerfil = actionClient.action(
  async ({ ctx }): Promise<ResultadoDeAccion<OrigenesDelPerfil>> => {
    const leidos = await getOrigenes()
    if (!leidos.ok) {
      return leidos
    }
    const origenes = origenesDondeDaDeAlta(ctx.permisos, leidos.data).map(
      ({ id, nombre, tipo }) => ({ id, nombre, tipo }),
    )
    const apibara = origenes.some((origen) => origen.tipo === 'subasta')
      ? await integracionActiva('apibara')
      : false
    return ok({ origenes, apibara })
  },
)
