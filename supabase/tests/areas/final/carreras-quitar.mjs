// Las carreras de quitar la final (glosario: «Quitar la final»), con dos conexiones reales a la base del Supabase LOCAL. Quitar toma los leads (el de la final
// `for no key update`, los del lote `for key share`) → el vehículo `for key share` → la final y su hermana → el lote → el candado de la aprobada → el
// comprobante: el orden de marcar, de aprobar y de restaurar la papelera. Ninguna termina en 40P01. Q1 marcar otra del vehículo, Q2 aprobar otra, Q3 restaurar
// el lote (los dos órdenes) y Q4 quitar dos veces. Las llama `carrerasDeFinal()` de `carreras.mjs`, con el mismo contrato.
import { PERSONAS, comoPersona } from '../../../../scripts/carreras/terreno.mjs'
import { insertaCotizacion, terreno } from '../../../../scripts/carreras/cotizaciones.mjs'
import { cot, fila, idsDesde, marcar, sinInterbloqueo } from './carreras-comun.mjs'

const { duena } = PERSONAS
const nuevoId = idsDesde(5000)
const MOTIVO = 'Se cayó la venta'
const LOTE_FUERA = 'Ese lote ya no está en la papelera.'

// Como texto: un `Date` de JavaScript pierde los microsegundos y la versión ya no coincide.
const version = async (db, tabla, id) =>
  (await fila(db, `select actualizado_en::text as v from public.${tabla} where id = $1`, [id])).v
const quitar = async (db, c) => ({
  persona: duena,
  sql: 'public.cotizacion_quitar_final($1, $2::timestamptz, $3)',
  args: [c, await version(db, 'cotizaciones', c), MOTIVO],
})
// Una a una: un cliente de pg no lleva dos consultas a la vez.
const cotizaciones = async (db, ids) => {
  const filas = []
  for (const id of ids) filas.push(await cot(db, id))
  return filas
}
const aprobadasDe = async (db, vehiculo) =>
  (
    await db.query(
      'select cotizacion_id from public.cotizaciones_aprobadas where vehiculo_id = $1',
      [vehiculo],
    )
  ).rows.map((r) => r.cotizacion_id)

// Un vehículo con tres preventas (p1, la primera, nace aprobada) y la tercera marcada final por la dueña: p1 y p2 quedan en un lote de su papelera. Si se pide,
// una cuarta viva del mismo vehículo, creada después.
async function conFinal(orquesta, etiqueta, { cuarta = false } = {}) {
  const t = await terreno(orquesta, etiqueta)
  const [p1, p2, c] = [nuevoId(), nuevoId(), nuevoId()]
  for (const x of [p1, p2, c]) await insertaCotizacion(orquesta, t, x)
  await comoPersona(orquesta, duena)
  await orquesta.query('select public.cotizacion_marcar_final($1)', [c])
  await orquesta.query('reset role')
  const { lote } = await fila(
    orquesta,
    'select lote_papelera_id as lote from public.cotizaciones where id = $1',
    [p1],
  )
  const otra = cuarta ? nuevoId() : null
  if (otra) await insertaCotizacion(orquesta, t, otra)
  return { t, p1, p2, c, lote, otra }
}

export async function carrerasDeQuitar({ orquesta, carrera, espero }) {
  console.log('Quitar la final mientras otro marca otra del mismo vehículo (Q1)')
  {
    const { t, p1, p2, c, otra } = await conFinal(orquesta, 'q1', { cuarta: true })
    const r = await carrera(orquesta, { a: await quitar(orquesta, c), b: marcar(duena, otra) })
    const [fp1, fp2, fc, fo] = await cotizaciones(orquesta, [p1, p2, c, otra])
    const ap = await aprobadasDe(orquesta, t.vehiculo)
    espero(
      'B espera el lead y marca sobre lo que A dejó: la otra es la final y la aprobada, y lo que A restauró vuelve a la papelera',
      r.a.ok &&
        r.b.ok &&
        sinInterbloqueo(r.a, r.b) &&
        fo.clase === 'final' &&
        fc.clase === 'preventa' &&
        !fc.viva &&
        !fp1.viva &&
        !fp2.viva &&
        ap.length === 1 &&
        ap[0] === otra,
      { r, fc, fp1, fp2, fo, ap },
    )
  }

  console.log('Quitar la final mientras otro aprueba otra del mismo vehículo (Q2)')
  {
    const { t, c, otra } = await conFinal(orquesta, 'q2', { cuarta: true })
    // Antes de quitar: con la final viva, otra no se aprueba.
    await comoPersona(orquesta, duena)
    const antes = await orquesta
      .query('select public.cotizacion_aprobar($1, $2::timestamptz)', [
        otra,
        await version(orquesta, 'cotizaciones', otra),
      ])
      .then(
        () => ({ ok: true }),
        (e) => ({ ok: false, codigo: e.code, hint: e.hint }),
      )
    await orquesta.query('reset role')
    const r = await carrera(orquesta, {
      a: await quitar(orquesta, c),
      b: {
        persona: duena,
        sql: 'public.cotizacion_aprobar($1, $2::timestamptz)',
        args: [otra, await version(orquesta, 'cotizaciones', otra)],
      },
    })
    const ap = await aprobadasDe(orquesta, t.vehiculo)
    espero(
      'antes de quitar, 23514 hay_final; durante, B espera el candado de la aprobada y aprueba sobre lo que A dejó: una sola aprobada, la de B',
      antes.codigo === '23514' &&
        antes.hint === 'hay_final' &&
        r.a.ok &&
        r.b.ok &&
        sinInterbloqueo(r.a, r.b) &&
        ap.length === 1 &&
        ap[0] === otra,
      { antes, r, ap },
    )
  }

  console.log('Quitar la final mientras otro restaura su lote de la papelera (Q3, los dos órdenes)')
  {
    // Quitar primero: B espera el lote y lo encuentra restaurado.
    const { p1, p2, c, lote } = await conFinal(orquesta, 'q3a')
    const r = await carrera(orquesta, {
      a: await quitar(orquesta, c),
      b: {
        persona: duena,
        sql: 'public.cotizaciones_papelera_restaurar($1, $2::timestamptz)',
        args: [lote, await version(orquesta, 'lotes_papelera', lote)],
      },
    })
    const [fp1, fp2] = await cotizaciones(orquesta, [p1, p2])
    const l = await fila(
      orquesta,
      'select restaurado_en is not null as restaurado from public.lotes_papelera where id = $1',
      [lote],
    )
    espero(
      'A restaura las dos y B responde PT409: ninguna se restaura dos veces y el lote queda restaurado',
      r.a.ok &&
        r.a.valor?.restauradas === 2 &&
        r.b.codigo === 'PT409' &&
        r.b.mensaje === LOTE_FUERA &&
        sinInterbloqueo(r.a, r.b) &&
        fp1.viva &&
        fp2.viva &&
        l.restaurado,
      { r, fp1, fp2, l },
    )
  }
  {
    // Restaurar primero: quitar espera el lote, lo encuentra restaurado y no restaura nada; restauradas + las de A = las del lote.
    const { t, p1, c, lote } = await conFinal(orquesta, 'q3b')
    const r = await carrera(orquesta, {
      a: {
        persona: duena,
        sql: 'public.cotizaciones_papelera_restaurar($1, $2::timestamptz)',
        args: [lote, await version(orquesta, 'lotes_papelera', lote)],
      },
      b: await quitar(orquesta, c),
    })
    const restauradasPorA = r.a.valor?.restaurados?.length
    const ap = await aprobadasDe(orquesta, t.vehiculo)
    espero(
      'A restaura las dos; B espera el lote y quita sin restaurar ninguna, y la aprobada vuelve a la primera',
      r.a.ok &&
        r.b.ok &&
        sinInterbloqueo(r.a, r.b) &&
        restauradasPorA + r.b.valor?.restauradas === 2 &&
        r.b.valor?.restauradas === 0 &&
        (await cot(orquesta, c)).clase === 'preventa' &&
        ap.length === 1 &&
        ap[0] === p1,
      { r, ap },
    )
  }

  console.log('Dos personas quitan la misma final a la vez (Q4)')
  {
    const { c } = await conFinal(orquesta, 'q4')
    const q = await quitar(orquesta, c)
    const r = await carrera(orquesta, { a: q, b: q })
    espero(
      'A quita; B espera el lead y responde que ya no es la final (22023, no_es_final)',
      r.a.ok &&
        r.b.codigo === '22023' &&
        r.b.mensaje === 'Esta cotización ya no es la final.' &&
        sinInterbloqueo(r.a, r.b) &&
        (await cot(orquesta, c)).clase === 'preventa',
      r,
    )
  }
}
