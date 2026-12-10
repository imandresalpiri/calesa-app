// Las carreras de restaurar una revisión (`cotizacion_restaurar_revision`), con dos conexiones reales a la base del Supabase LOCAL (el arnés de `scripts/carreras.mjs`:
// A abre una transacción y actúa, B lanza su llamada y TIENE que esperar un candado de A; si no espera, la carrera no se probó y el script falla). Restaurar escribe
// por `cotizacion_guardar` y toma la cotización `for no key update` como ella: contra un guardado con la misma versión, el segundo espera y recibe el PT409.
// En todas, ningún interbloqueo (40P01).
import { PERSONAS, comoPersona } from './terreno.mjs'
import { insertaCotizacion, terreno } from './cotizaciones.mjs'
import {
  fila,
  idsDesde,
  sinInterbloqueo,
} from '../../supabase/tests/areas/final/carreras-comun.mjs'

const { duena } = PERSONAS
const nuevoId = idsDesde(2500)

const version = async (db, c) =>
  (await fila(db, 'select actualizado_en::text as v from public.cotizaciones where id = $1', [c])).v
const estado = (db, c) =>
  fila(
    db,
    `select valores ->> 'a' as a, (select r.restaura_revision::text from public.cotizaciones_revisiones r where r.cotizacion_id = x.id order by r.id desc limit 1) as restaura
       from public.cotizaciones x where x.id = $1`,
    [c],
  )
const ultima = async (db, c) =>
  (
    await fila(
      db,
      'select id::text as id from public.cotizaciones_revisiones where cotizacion_id = $1 order by id desc limit 1',
      [c],
    )
  ).id

// Guardar la cotización: la persona, el terreno, la cotización, la versión que tenía en pantalla y el input `a`.
const guarda = (persona, t, c, v, a) => ({
  persona,
  sql: 'public.cotizacion_guardar($1, $2, $3::timestamptz, $4::jsonb, null, null, null, $5, false)',
  args: [c, nuevoId(), v, JSON.stringify({ inputs: { a } }), t.vehiculo],
})
const restaura = (persona, c, revision, v) => ({
  persona,
  sql: 'public.cotizacion_restaurar_revision($1, $2::bigint, $3::timestamptz, $4)',
  args: [c, revision, v, nuevoId()],
})

// Dos guardados de la dueña antes de la carrera (`a` en 11 y en 12): la revisión del primero es la que se restaura.
async function dosGuardados(db, t, c) {
  const revisiones = []
  for (const a of [11, 12]) {
    const v = await version(db, c)
    const g = guarda(duena, t, c, v, a)
    await comoPersona(db, duena)
    try {
      await db.query(`select ${g.sql}`, g.args)
    } finally {
      await db.query('reset role')
      await db.query(`select set_config('request.jwt.claim.sub', '', false)`)
    }
    revisiones.push(await ultima(db, c))
  }
  return revisiones
}

export async function carrerasDeRestaurar({ orquesta, carrera, espero }) {
  console.log('Restaurar una revisión mientras otro guarda la misma versión')
  {
    const t = await terreno(orquesta, 'rr1')
    const c = nuevoId()
    await insertaCotizacion(orquesta, t, c)
    const [r1] = await dosGuardados(orquesta, t, c)
    const v = await version(orquesta, c)
    const r = await carrera(orquesta, {
      a: restaura(duena, c, r1, v),
      b: guarda(duena, t, c, v, 13),
    })
    const e = await estado(orquesta, c)
    espero(
      'B espera la cotización y recibe el conflicto (PT409): queda lo restaurado, con su marca',
      r.a.ok &&
        r.b.codigo === 'PT409' &&
        sinInterbloqueo(r.a, r.b) &&
        e.a === '11' &&
        e.restaura === r1,
      { r, e },
    )
  }

  console.log('Guardar mientras otro restaura una revisión de la misma versión')
  {
    const t = await terreno(orquesta, 'rr2')
    const c = nuevoId()
    await insertaCotizacion(orquesta, t, c)
    const [r1] = await dosGuardados(orquesta, t, c)
    const v = await version(orquesta, c)
    const r = await carrera(orquesta, {
      a: guarda(duena, t, c, v, 13),
      b: restaura(duena, c, r1, v),
    })
    const e = await estado(orquesta, c)
    espero(
      'B espera la cotización y recibe el conflicto (PT409): queda lo guardado, sin marca de restaurar',
      r.a.ok &&
        r.b.codigo === 'PT409' &&
        sinInterbloqueo(r.a, r.b) &&
        e.a === '13' &&
        e.restaura === null,
      { r, e },
    )
  }
}
