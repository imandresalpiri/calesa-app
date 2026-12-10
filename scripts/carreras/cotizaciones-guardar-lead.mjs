// Las carreras de poner o cambiar el lead de una preventa guardada (`cotizacion_guardar(…, p_lead)`), con dos conexiones reales a la base del Supabase LOCAL (el arnés de
// `scripts/carreras.mjs`: A abre una transacción y actúa, B lanza su llamada y TIENE que esperar un candado de A; si no espera, la carrera no se probó y el script falla).
// El orden que prueban: los leads (el actual y el nuevo, por id, `for key share`) → el vehículo → la cotización, el mismo de marcar final y de la papelera de leads.
// En todas, ningún interbloqueo (40P01).
import { PERSONAS, leadDeLaDuena } from './terreno.mjs'
import { ENTRADAS, insertaCotizacion, terreno } from './cotizaciones.mjs'
import {
  fila,
  idsDesde,
  marcar,
  sinInterbloqueo,
} from '../../supabase/tests/areas/final/carreras-comun.mjs'

const { duena } = PERSONAS
const nuevoId = idsDesde(2000)

const version = async (db, c) =>
  (await fila(db, 'select actualizado_en::text as v from public.cotizaciones where id = $1', [c])).v
const cotizacion = (db, c) =>
  fila(
    db,
    'select clase::text as clase, lead_id, (select v.lead_id from public.vehiculos v where v.id = x.vehiculo_id) as lead_del_vehiculo from public.cotizaciones x where x.id = $1',
    [c],
  )

// Guardar la cotización con las mismas entradas y otro lead: la persona, el terreno, la cotización, la versión que tenía en pantalla y el lead nuevo.
const cambiaLead = (persona, t, c, v, lead) => ({
  persona,
  sql: 'public.cotizacion_guardar($1, $2, $3::timestamptz, $4::jsonb, null, null, null, $5, false, null, $6)',
  args: [c, nuevoId(), v, ENTRADAS, t.vehiculo, lead],
})

export async function carrerasDelLeadDeGuardar({ orquesta, carrera, espero }) {
  console.log('Cambiar el lead mientras otro marca la misma preventa como final')
  {
    const t = await terreno(orquesta, 'gl1')
    const nuevo = await leadDeLaDuena(orquesta, 'gl1 lead nuevo')
    const c = nuevoId()
    await insertaCotizacion(orquesta, t, c)
    const r = await carrera(orquesta, {
      a: cambiaLead(duena, t, c, await version(orquesta, c), nuevo),
      b: marcar(duena, c),
    })
    const f = await cotizacion(orquesta, c)
    espero(
      'B espera la cotización, relee el lead (otra vuelta) y la final queda con el lead nuevo, también en el vehículo',
      r.a.ok &&
        r.b.ok &&
        sinInterbloqueo(r.a, r.b) &&
        f.clase === 'final' &&
        f.lead_id === nuevo &&
        f.lead_del_vehiculo === nuevo,
      { r, f },
    )
  }

  console.log('Marcar final mientras otro cambia el lead de la misma preventa')
  {
    const t = await terreno(orquesta, 'gl2')
    const nuevo = await leadDeLaDuena(orquesta, 'gl2 lead nuevo')
    const c = nuevoId()
    await insertaCotizacion(orquesta, t, c)
    const v = await version(orquesta, c)
    const r = await carrera(orquesta, {
      a: marcar(duena, c),
      b: cambiaLead(duena, t, c, v, nuevo),
    })
    const f = await cotizacion(orquesta, c)
    espero(
      'B espera la cotización, ve que ya es la final y no la edita (23514, final_bloqueada): la final queda con su lead de antes',
      r.a.ok &&
        r.b.codigo === '23514' &&
        r.b.hint === 'final_bloqueada' &&
        sinInterbloqueo(r.a, r.b) &&
        f.clase === 'final' &&
        f.lead_id === t.lead,
      { r, f },
    )
  }

  console.log('Cambiar el lead mientras el lead nuevo va a la papelera')
  {
    const t = await terreno(orquesta, 'gl3')
    const nuevo = await leadDeLaDuena(orquesta, 'gl3 lead nuevo')
    const c = nuevoId()
    await insertaCotizacion(orquesta, t, c)
    const v = await version(orquesta, c)
    const r = await carrera(orquesta, {
      a: {
        persona: duena,
        sql: 'public.leads_papelera_enviar(gen_random_uuid(), array[$1::uuid])',
        args: [nuevo],
      },
      b: cambiaLead(duena, t, c, v, nuevo),
    })
    const f = await cotizacion(orquesta, c)
    espero(
      'B espera el lead nuevo, lo relee en la papelera y responde 22023 (hint lead): la cotización sigue con el suyo',
      r.a.ok &&
        r.b.codigo === '22023' &&
        r.b.hint === 'lead' &&
        sinInterbloqueo(r.a, r.b) &&
        f.lead_id === t.lead &&
        (await version(orquesta, c)) === v,
      { r, f },
    )
  }
}
