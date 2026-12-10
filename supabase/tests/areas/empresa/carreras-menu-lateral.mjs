// Las carreras del logo del menú lateral (`empresa_guardar_menu_lateral()` contra `logo_variante_quitar()`), con conexiones reales a la base del Supabase LOCAL.
// K1: A guarda el menú con la variante «v» y B la quita a la vez; B espera el candado de `logos_empresa` que tomó A y, cuando A confirma, la quita y vacía el
// menú. K1b: al revés, A la quita y B guarda el menú con ella; B espera y, cuando A confirma, cae con 22023 «Ese logo ya no existe.». En los dos, el menú
// queda nulo o con una variante que existe, nunca colgado. K2: A y B guardan el menú con la misma versión; B espera la fila y recibe PT409 (nunca 40001).
// El terreno guarda el menú de la fila al empezar y lo deja igual al terminar; las variantes y el rol llevan el prefijo de las carreras (el rol lo borra
// también `limpiar()` de `scripts/carreras/terreno.mjs`). Las corre `scripts/carreras.mjs` (`pnpm db:carreras`).
import { PERSONAS, PREFIJO } from '../../../../scripts/carreras/terreno.mjs'

const { duena, compartido } = PERSONAS
const ROL = 'carreras_menu_lateral'
const NOMBRE = `${PREFIJO} menú`

// Como texto: un `Date` de JavaScript pierde los microsegundos y la versión ya no coincide.
const versionDeLaFila = async (db) =>
  (await db.query(`select actualizado_en::text as v from public.ajustes_empresa where id = 1`))
    .rows[0].v
const versionDeLaVariante = async (db, id) =>
  (await db.query(`select actualizado_en::text as v from public.logos_empresa where id = $1`, [id]))
    .rows[0].v

const guardar = (persona, logo, mostrar, version) => ({
  persona,
  sql: `public.empresa_guardar_menu_lateral($1, $2, $3)::text`,
  args: [logo, mostrar, version],
})
const quitar = (persona, id, version) => ({
  persona,
  sql: `public.logo_variante_quitar($1, $2)::text`,
  args: [id, version],
})

// El logo del menú y si nombra una variante que ya no existe.
const menu = async (db) =>
  (
    await db.query(
      `select e.menu_logo as logo,
              (e.menu_logo is not null and e.menu_logo <> 'oscuro'
               and not exists (select 1 from public.logos_empresa l where l.id::text = e.menu_logo)) as colgado
         from public.ajustes_empresa e where e.id = 1`,
    )
  ).rows[0]

async function borrarLoNuestro(db) {
  await db.query(
    `update public.ajustes_empresa set menu_logo = null
      where id = 1 and menu_logo in (select id::text from public.logos_empresa where nombre like $1)`,
    [`${NOMBRE}%`],
  )
  await db.query(`delete from public.logos_empresa where nombre like $1`, [`${NOMBRE}%`])
  await db.query(
    `delete from public.usuarios_roles where rol_id in (select id from public.roles where clave = $1)`,
    [ROL],
  )
  await db.query(`delete from public.roles where clave = $1`, [ROL])
}

// Una variante propia con archivo, con el prefijo de las carreras.
async function variante(db, n) {
  const {
    rows: [fila],
  } = await db.query(
    `insert into public.logos_empresa (id, nombre, ruta, tipo, ancho, alto, orden)
     values (gen_random_uuid(), $1, $2, 'png', 100, 50, 900 + $3) returning id`,
    [`${NOMBRE} ${String(n)}`, `logos/${'c'.repeat(63)}${String(n)}.png`, n],
  )
  return fila.id
}

// Un rol que gestiona los ajustes de la empresa para las dos personas, y el menú de la fila como estaba.
async function terrenoDelMenu(db) {
  await borrarLoNuestro(db)
  const {
    rows: [antes],
  } = await db.query(`select menu_logo, menu_mostrar from public.ajustes_empresa where id = 1`)
  const {
    rows: [rol],
  } = await db.query(`insert into public.roles (clave, nombre) values ($1, $2) returning id`, [
    ROL,
    `${PREFIJO} menú lateral`,
  ])
  await db.query(
    `insert into public.roles_permisos (rol_id, permiso_clave) values ($1, 'empresa.ajustes.gestionar')`,
    [rol.id],
  )
  await db.query(
    `insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values ($1, $3, false), ($2, $3, false)`,
    [duena, compartido, rol.id],
  )
  return { antes }
}

async function restaurar(db, { antes }) {
  await borrarLoNuestro(db)
  await db.query(
    `update public.ajustes_empresa set menu_logo = $1, menu_mostrar = $2 where id = 1`,
    [antes.menu_logo, antes.menu_mostrar],
  )
}

export async function carrerasDelMenuLateral({ orquesta, carrera, espero }) {
  const terreno = await terrenoDelMenu(orquesta)
  try {
    console.log('Guardar el logo del menú lateral mientras otra persona quita esa variante')
    {
      const v = await variante(orquesta, 1)
      const r = await carrera(orquesta, {
        a: guardar(duena, v, 'solo_logo', await versionDeLaFila(orquesta)),
        b: quitar(compartido, v, await versionDeLaVariante(orquesta, v)),
      })
      const m = await menu(orquesta)
      espero(
        'K1: A guarda «v»; B esperó el candado de los logos, la quita y el menú vuelve al Principal (nunca colgado)',
        r.a.ok && r.b.ok && m.logo === null && !m.colgado,
        { b: r.b, menu: m },
      )
    }
    {
      const v = await variante(orquesta, 2)
      const r = await carrera(orquesta, {
        a: quitar(duena, v, await versionDeLaVariante(orquesta, v)),
        b: guardar(compartido, v, 'solo_logo', await versionDeLaFila(orquesta)),
      })
      const m = await menu(orquesta)
      espero(
        'K1b: A quita «v»; B esperó y cae con 22023 «Ese logo ya no existe.» (hint logo); el menú no queda colgado',
        r.a.ok &&
          r.b.codigo === '22023' &&
          r.b.mensaje === 'Ese logo ya no existe.' &&
          r.b.hint === 'logo' &&
          !m.colgado,
        { b: r.b, menu: m },
      )
    }

    console.log('Dos personas guardan el menú lateral con la misma versión')
    {
      const version = await versionDeLaFila(orquesta)
      const r = await carrera(orquesta, {
        a: guardar(duena, null, 'solo_nombre', version),
        b: guardar(compartido, null, 'solo_logo', version),
      })
      const {
        rows: [fila],
      } = await orquesta.query(`select menu_mostrar from public.ajustes_empresa where id = 1`)
      espero(
        'K2: A guarda; B esperó la fila y recibe PT409 con mensaje humano (nunca 40001)',
        r.a.ok && r.b.codigo === 'PT409' && fila.menu_mostrar === 'solo_nombre',
        r.b,
      )
    }
  } finally {
    await restaurar(orquesta, terreno)
  }
}
