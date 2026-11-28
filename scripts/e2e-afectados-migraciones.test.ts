import { describe, expect, it } from 'vitest'

import { elegir } from './e2e-afectados-ayuda'
import { esMigracion, nombresDeLaMigracion } from './e2e-afectados/migraciones.mjs'

// T579 (#631, 2026-11-28): el cambio estaba en una migración (`_diseno_en_rejilla`), el elector sólo mira `src/`, y cayó `planilla-guardar:124`,
// que lee `formulas.diseno`. Una migración nueva o cambiada lleva los specs de lo que crea o redefine: los que lo nombran y los del módulo.
const MIGRACION = 'supabase/migrations/20261126234851_diseno_rejilla_libre.sql'
const SQL = `
-- La rejilla libre: create or replace function public.de_un_comentario() no cuenta.
create or replace function public._diseno_en_rejilla(p_diseno jsonb) returns jsonb language sql as $$ select p_diseno $$;
create or replace function public.validar_diseno(p_def jsonb) returns void language plpgsql as $$ begin end $$;
drop function public._diseno_secciones(jsonb, jsonb);
revoke all on function public._diseno_en_rejilla(jsonb) from public, anon;
`
const GUARDAR = 'e2e/configuracion-cotizacion-formula-planilla-guardar.spec.ts'
const DISENO = 'src/modules/cotizaciones/entities/diseno-en-rejilla.ts'

const deCotizaciones = () =>
  Object.fromEntries(
    Array.from({ length: 30 }, (_, i) => [
      `e2e/cotizaciones-relleno-${String(i)}.spec.ts`,
      "await page.goto('/cotizaciones')",
    ]),
  )

const elegirTras631 = (migracion: string) =>
  elegir({
    archivos: [MIGRACION],
    specs: {
      ...deCotizaciones(),
      [GUARDAR]: "await sql('select diseno::text from public.formulas')\n// diseno diseno diseno",
      'e2e/agenda.spec.ts': "await page.goto('/agenda')",
    },
    fuentes: {
      [DISENO]: '// El espejo de `_diseno_en_rejilla()` en TypeScript.',
      'src/modules/agenda/entities/evento.ts': 'export type Evento = {}',
    },
    soportes: { [MIGRACION]: migracion },
    tope: 5,
  })

describe('e2e-afectados › lo que crea o redefine una migración (T579)', () => {
  it('reconoce las funciones y las tablas, sin lo de los comentarios ni lo de otros esquemas', () => {
    const { funciones, tablas } = nombresDeLaMigracion(
      `${SQL}
      create table public.live_ajustes (id uuid);
      alter table public.formulas add column x int;
      create policy "p" on public.leads for select using (true);
      create index i on only public.vehiculos (id);
      insert into public.roles_permisos (a) values (1);
      update public.catalogo as c set a = 1;
      delete from public.notas where true;
      create table auth.otra (id int);`,
    )
    expect([...funciones].sort()).toEqual([
      '_diseno_en_rejilla',
      '_diseno_secciones',
      'validar_diseno',
    ])
    expect([...tablas].sort()).toEqual([
      'catalogo',
      'formulas',
      'leads',
      'live_ajustes',
      'notas',
      'roles_permisos',
      'vehiculos',
    ])
  })

  it('trae los specs del módulo de lo que crea, y primero el que más dice de ello (planilla-guardar)', () => {
    const r = elegirTras631(SQL)
    expect(r.specs).toContain(GUARDAR)
    expect(r.specs).not.toContain('e2e/agenda.spec.ts')
    expect(r.razones[GUARDAR]).toContainEqual('migración: módulo cotizaciones')
    expect(r.fuera.length).toBeGreaterThan(0)
    expect(r.porClase.migración).toBeGreaterThan(0)
  })

  it('trae los que nombran una función o tabla suya, y lo dice', () => {
    const r = elegir({
      archivos: [MIGRACION],
      specs: {
        'e2e/diseno-sql.spec.ts': "await sql('select public._diseno_en_rejilla(diseno)')",
        'e2e/agenda.spec.ts': "await page.goto('/agenda')",
      },
      soportes: { [MIGRACION]: SQL },
    })
    expect(r.specs).toEqual(['e2e/diseno-sql.spec.ts'])
    expect(r.migraciones[0]?.delNombre).toEqual([
      { nombre: '_diseno_en_rejilla', specs: ['e2e/diseno-sql.spec.ts'] },
    ])
  })
})

describe('e2e-afectados › una migración sin nombres claros o ajena (T579)', () => {
  it('el módulo de una migración `<fecha>_<módulo>_…` sale de su nombre de archivo', () => {
    const r = elegir({
      archivos: ['supabase/migrations/20261125234754_agenda_algo_nuevo.sql'],
      specs: { 'e2e/agenda.spec.ts': "await page.goto('/agenda')" },
      fuentes: { 'src/modules/agenda/entities/evento.ts': 'export type Evento = {}' },
      soportes: { 'supabase/migrations/20261125234754_agenda_algo_nuevo.sql': 'select 1;' },
    })
    expect(r.specs).toEqual(['e2e/agenda.spec.ts'])
  })

  it('sin nombres que conozca un spec o un módulo, entran los del módulo db y la salida lo dice; sin ellos, ninguno', () => {
    const sql = 'create table public.tabla_rarisima (id int);'
    const sinDb = elegir({
      archivos: ['supabase/migrations/20261128000000_cosa.sql'],
      specs: { 'e2e/agenda.spec.ts': "await page.goto('/agenda')" },
      soportes: { 'supabase/migrations/20261128000000_cosa.sql': sql },
    })
    expect(sinDb.specs).toEqual([])
    expect(sinDb.sinNombres).toEqual(['supabase/migrations/20261128000000_cosa.sql'])
    expect(sinDb.delDb).toEqual([])
    const conDb = elegir({
      archivos: ['supabase/migrations/20261128000000_cosa.sql'],
      specs: { 'e2e/db-clave.spec.ts': 'x', 'e2e/agenda.spec.ts': 'y' },
      soportes: { 'supabase/migrations/20261128000000_cosa.sql': sql },
    })
    expect(conDb.specs).toEqual(['e2e/db-clave.spec.ts'])
    expect(conDb.delDb).toEqual(['e2e/db-clave.spec.ts'])
  })

  it('la base aplastada y una migración borrada no traen nada', () => {
    expect(esMigracion('supabase/migrations/20261128195547_base.sql')).toBe(false)
    expect(esMigracion(MIGRACION)).toBe(true)
    const r = elegir({
      archivos: [MIGRACION, 'supabase/migrations/20261128195547_base.sql'],
      specs: { [GUARDAR]: 'x' },
    })
    expect(r.migraciones).toEqual([])
  })

  it('un nombre que dicen muchos módulos no sirve para dar con el módulo', () => {
    const fuentes = Object.fromEntries(
      ['a', 'b', 'c', 'd'].map((m) => [`src/modules/${m}/entities/x.ts`, "from('permisos')"]),
    )
    const r = elegir({
      archivos: ['supabase/migrations/20261128000000_x.sql'],
      specs: { 'e2e/a-uno.spec.ts': 'x' },
      fuentes,
      soportes: {
        'supabase/migrations/20261128000000_x.sql': 'insert into public.permisos (a) values (1);',
      },
    })
    expect(r.migraciones[0]?.delModulo).toEqual([])
  })
})
