// Las carreras del barrido de storage-gc (`storage_gc_encolar_huerfanos`, `_storage_gc_barrer` dentro de `storage_gc_reclamar`), con conexiones
// reales a la base del Supabase LOCAL y como `service_role` (lo que usa la edge function). K1: A barre el bucket `web` en una transacción abierta; B
// barre el mismo bucket y espera el cursor que tomó A; cuando A confirma, B termina bien (nunca 40001) y deja su pasada después de la de A: dos
// barridos no examinan la misma ventana. K2: con `web` tomado por A, B corre `storage_gc_reclamar(0)` y vuelve sin esperar: la rotación salta el
// bucket tomado (`skip locked`) y barre los demás. Sin objetos nuevos en `storage.objects` (nunca se borran a mano): sólo se mueven los cursores.
// Las corre `scripts/carreras.mjs` (`pnpm db:carreras`).

const BUCKET = 'web'
const barrer = `select public.storage_gc_encolar_huerfanos('${BUCKET}', interval '24 hours') as r`

const pasadaDe = async (db, bucket) =>
  (
    await db.query(
      `select actualizado_en::text as v from public.cola_gc_barrido where bucket = $1`,
      [bucket],
    )
  ).rows[0]?.v

export async function carrerasDelBarrido({ orquesta, espero, conectar, esperarBloqueo }) {
  console.log('Dos barridos de storage a la vez')
  // La fila del cursor la siembra la migración; si una prueba la borró, el barrido la vuelve a crear.
  await orquesta.query(
    `insert into public.cola_gc_barrido (bucket) values ($1) on conflict (bucket) do nothing`,
    [BUCKET],
  )

  {
    const [a, b] = [await conectar(), await conectar()]
    try {
      await a.query('set role service_role')
      await b.query('set role service_role')
      await a.query('begin')
      await a.query(barrer)
      const horaDeA = (await a.query(`select now()::text as v`)).rows[0].v
      const pidB = (await b.query('select pg_backend_pid() as pid')).rows[0].pid
      const deB = b.query(barrer).then(
        () => ({ ok: true }),
        (e) => ({ ok: false, codigo: e.code, mensaje: e.message }),
      )
      await esperarBloqueo(orquesta, pidB)
      await a.query('commit')
      const r = await deB
      const despues = await pasadaDe(orquesta, BUCKET)
      const posterior = (
        await orquesta.query(`select $1::timestamptz > $2::timestamptz as r`, [despues, horaDeA])
      ).rows[0].r
      espero(
        'B espera el cursor que tomó A y, cuando A confirma, barre la ventana siguiente (sin 40001)',
        r.ok && posterior,
        { b: r, horaDeA, despues },
      )
    } finally {
      await a.end()
      await b.end()
    }
  }

  {
    const [a, b] = [await conectar(), await conectar()]
    try {
      await a.query('set role service_role')
      await b.query('set role service_role')
      const antes = await pasadaDe(orquesta, BUCKET)
      await a.query('begin')
      await a.query(barrer)
      const horaDeB = (await b.query(`select now()::text as v`)).rows[0].v
      const deB = b.query(`select count(*)::int as r from public.storage_gc_reclamar(0)`).then(
        () => ({ ok: true }),
        (e) => ({ ok: false, codigo: e.code, mensaje: e.message }),
      )
      const tarde = new Promise((listo) =>
        setTimeout(() => listo({ ok: false, tarde: true }), 5_000),
      )
      const r = await Promise.race([deB, tarde])
      // Mientras A sigue abierta: `web` conserva su pasada de antes y los demás buckets ya tienen la de B.
      const web = await pasadaDe(orquesta, BUCKET)
      const otrosSinB = (
        await orquesta.query(
          `select count(*)::int as n from public.cola_gc_barrido g
            join storage.buckets x on x.id = g.bucket
           where g.bucket <> $1 and g.actualizado_en < $2::timestamptz`,
          [BUCKET, horaDeB],
        )
      ).rows[0].n
      await a.query('commit')
      if (r.tarde) await deB
      espero(
        'con web tomado, reclamar vuelve sin esperar: salta web y barre los demás buckets',
        r.ok && web === antes && otrosSinB === 0,
        { b: r, antes, web, otrosSinB },
      )
    } finally {
      await a.end()
      await b.end()
    }
  }
}
