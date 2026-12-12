-- La ayuda al cotizar repuestos: las tablas de ayuda de la empresa y sus filas. No depende de otro archivo
-- (`SOLO=areas/repuestos/cotizador-ayuda.sql`); cada bloque abre su transacción y la revierte. El arnés `rca_` es copia del de `cotizador-configuracion.sql`.
--
-- Qué asegura:
--   A1. Con `repuestos.cotizar` se lee pero no se escribe: insert, update y delete directos dan 42501, y las RPC también.
--   A2. Con `repuestos.configurar` la RPC crea con dos filas (una con rango) y devuelve la versión; editar con esa versión reemplaza las filas en
--       orden; con la versión vieja, PT409.
--   A3. Cada validación con su hint: título vacío, 101 filas, «hasta» ≤ monto, monto negativo, moneda inactiva, título repetido (23505) y la
--       tabla 21 (23514).
--   A4. Crear con un id que ya existe da PT409.
--   A5. `mover` intercambia; en el borde da 22023; con la versión vieja, PT409.
--   A6. Sin `repuestos.cotizar` ni `repuestos.configurar` no se lee nada.
--   A7. `aplicado_en` nombra la policy y las dos RPC.
--   A8. Las RPC corren como su dueña (`prosecdef`), con `search_path` vacío y sin EXECUTE para anon ni PUBLIC.

create or replace function pg_temp.rca_sin_duena() returns void language plpgsql as $f$
begin
  if not exists (select 1 from auth.users) then
    insert into auth.users (id, email, raw_app_meta_data) values (gen_random_uuid(), 'relleno-rca@ejemplo.com', '{"invitado": true}');
  end if;
end $f$;

-- Una persona con un rol propio que tiene estas claves.
create or replace function pg_temp.rca_persona(p_claves text[]) returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid; c text;
begin
  perform pg_temp.rca_sin_duena();
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  insert into public.roles (clave, nombre) values ('rca_' || substr(v_id::text, 1, 8), 'rca ' || substr(v_id::text, 1, 8)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  foreach c in array p_claves loop
    insert into public.roles_permisos (rol_id, permiso_clave, origen_id, alcance) values (v_rol, c, null, 'todos');
  end loop;
  return v_id;
end $f$;

-- Corre `p_sql` como `p_quien` (authenticated): el jsonb que devuelve, o `{error, mensaje, hint}`.
create or replace function pg_temp.rca_corre(p_quien uuid, p_sql text) returns jsonb language plpgsql as $f$
declare v jsonb; v_m text; v_e text; v_h text;
begin
  perform set_config('request.jwt.claim.sub', p_quien::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  set local role authenticated;
  begin
    execute p_sql into v;
  exception when others then
    get stacked diagnostics v_m = message_text, v_e = returned_sqlstate, v_h = pg_exception_hint;
    reset role;
    return jsonb_build_object('error', v_e, 'mensaje', v_m, 'hint', nullif(v_h, ''));
  end;
  reset role;
  return coalesce(v, '{}'::jsonb);
end $f$;

create or replace function pg_temp.rca_es(p_que text, p_r jsonb, p_estado text, p_hint text, p_mensaje text default null) returns void language plpgsql as $f$
begin
  if p_r ->> 'error' is distinct from p_estado or p_r ->> 'hint' is distinct from p_hint
     or (p_mensaje is not null and p_r ->> 'mensaje' is distinct from p_mensaje) then
    raise exception '%: debía dar % (hint %) «%» y dio %', p_que, p_estado, p_hint, coalesce(p_mensaje, '…'), p_r;
  end if;
end $f$;

create or replace function pg_temp.rca_ok(p_que text, p_r jsonb) returns jsonb language plpgsql as $f$
begin
  if p_r ? 'error' then raise exception '%: debía pasar y dio %', p_que, p_r; end if;
  return p_r;
end $f$;

create or replace function pg_temp.rca_igual(p_que text, p_dio jsonb, p_debia jsonb) returns void language plpgsql as $f$
begin
  if p_dio is distinct from p_debia then raise exception '%: debía dar % y dio %', p_que, p_debia, p_dio; end if;
end $f$;

-- Una moneda de prueba activa (y otra inactiva) y ninguna tabla de ayuda: el tope de 20 es de toda la empresa.
create or replace function pg_temp.rca_monedas() returns void language sql as $f$
  insert into public.monedas (codigo, nombre, simbolo) values ('XTS', 'Prueba', 'X') on conflict (codigo) do update set activa = true;
  insert into public.monedas (codigo, nombre, simbolo, activa) values ('XXX', 'Inactiva', 'I', false) on conflict (codigo) do update set activa = false;
  delete from public.repuestos_cotizador_ayudas;
$f$;

-- Guarda una tabla de ayuda como `p_quien` por la RPC.
create or replace function pg_temp.rca_guardar(p_quien uuid, p_id uuid, p_titulo text, p_filas jsonb, p_version text default null,
                                               p_moneda text default 'XTS', p_activa boolean default true) returns jsonb language sql as $f$
  select pg_temp.rca_corre(p_quien, format('select public.repuestos_cotizador_ayuda_guardar(%L, %L, %L, %L, %L::jsonb, %L)',
                                           p_id, p_moneda, p_titulo, p_activa, p_filas, p_version));
$f$;

create or replace function pg_temp.rca_mover(p_quien uuid, p_id uuid, p_hacia text, p_version text) returns jsonb language sql as $f$
  select pg_temp.rca_corre(p_quien, format('select to_jsonb(public.repuestos_cotizador_ayuda_mover(%L, %L, %L))', p_id, p_hacia, p_version));
$f$;

-- Una versión anterior a la que hay: la misma menos un microsegundo (`now()` no se mueve dentro de la transacción).
create or replace function pg_temp.rca_vieja(p_version text) returns text language sql as $f$
  select (p_version::timestamptz - interval '1 microsecond')::text;
$f$;

-- Los títulos en el orden de Configuración.
create or replace function pg_temp.rca_orden() returns jsonb language sql as $f$
  select coalesce(jsonb_agg(titulo order by orden, id), '[]') from public.repuestos_cotizador_ayudas;
$f$;

-- @test repuestos: con repuestos.cotizar la ayuda al cotizar se lee pero no se escribe (A1)
begin;
do $$
declare
  cot uuid := pg_temp.rca_persona(array['repuestos.cotizar']); a uuid := gen_random_uuid();
begin
  perform pg_temp.rca_monedas();
  insert into public.repuestos_cotizador_ayudas (id, moneda, titulo) values (a, 'XTS', 'Chaperío');
  insert into public.repuestos_cotizador_ayudas_filas (ayuda_id, orden, texto, monto, hasta) values (a, 0, 'Chaperío', 900, 2500);

  perform pg_temp.rca_igual('A1 lee la tabla',
    pg_temp.rca_corre(cot, 'select jsonb_agg(titulo) from public.repuestos_cotizador_ayudas'), '["Chaperío"]');
  perform pg_temp.rca_igual('A1 lee las filas',
    pg_temp.rca_corre(cot, 'select jsonb_agg(hasta::text) from public.repuestos_cotizador_ayudas_filas'), '["2500.00"]');
  perform pg_temp.rca_es('A1 insert directo',
    pg_temp.rca_corre(cot, $q$insert into public.repuestos_cotizador_ayudas (moneda, titulo) values ('XTS', 'Otra') returning to_jsonb(id)$q$), '42501', null);
  perform pg_temp.rca_es('A1 update directo',
    pg_temp.rca_corre(cot, format('update public.repuestos_cotizador_ayudas set titulo = %L where id = %L returning to_jsonb(id)', 'X', a)), '42501', null);
  perform pg_temp.rca_es('A1 delete directo',
    pg_temp.rca_corre(cot, format('delete from public.repuestos_cotizador_ayudas_filas where ayuda_id = %L returning to_jsonb(id)', a)), '42501', null);
  perform pg_temp.rca_es('A1 la RPC de guardar', pg_temp.rca_guardar(cot, gen_random_uuid(), 'Nueva', '[]'), '42501', null,
    'No tienes permiso para configurar el cotizador de repuestos.');
  perform pg_temp.rca_es('A1 la RPC de mover',
    pg_temp.rca_mover(cot, a, 'abajo', (select actualizado_en::text from public.repuestos_cotizador_ayudas where id = a)), '42501', null);
end $$;
rollback;

-- @test repuestos: con repuestos.configurar se crea y se edita una tabla de ayuda con versión (A2)
begin;
do $$
declare
  conf uuid := pg_temp.rca_persona(array['repuestos.configurar']); a uuid := gen_random_uuid(); r jsonb; v text;
begin
  perform pg_temp.rca_monedas();
  r := pg_temp.rca_ok('A2 crear', pg_temp.rca_guardar(conf, a, '  Precio de repuesto en caja ',
    '[{"texto": "Parachoque del./tras.", "monto": "150"}, {"texto": "Chaperío", "monto": "900", "hasta": "2500.5"}]'));
  perform pg_temp.rca_igual('A2 lo creado', r - 'actualizado_en',
    jsonb_build_object('id', a, 'moneda', 'XTS', 'titulo', 'Precio de repuesto en caja', 'orden', 0, 'activa', true,
      'filas', '[{"texto": "Parachoque del./tras.", "monto": "150.00", "hasta": null, "orden": 0},
                 {"texto": "Chaperío", "monto": "900.00", "hasta": "2500.50", "orden": 1}]'::jsonb));
  v := r ->> 'actualizado_en';
  if v is null then raise exception 'A2: no devolvió la versión'; end if;

  r := pg_temp.rca_ok('A2 editar', pg_temp.rca_guardar(conf, a, 'Precio en caja',
    '[{"texto": "Fender LH/RH", "monto": 100}, {"texto": "Capot", "monto": "200.00"}, {"texto": "Zócalo", "monto": "150"}]', v, 'XTS', false));
  perform pg_temp.rca_igual('A2 lo editado', r - 'actualizado_en' - 'id',
    jsonb_build_object('moneda', 'XTS', 'titulo', 'Precio en caja', 'orden', 0, 'activa', false,
      'filas', '[{"texto": "Fender LH/RH", "monto": "100.00", "hasta": null, "orden": 0}, {"texto": "Capot", "monto": "200.00", "hasta": null, "orden": 1},
                 {"texto": "Zócalo", "monto": "150.00", "hasta": null, "orden": 2}]'::jsonb));
  perform pg_temp.rca_igual('A2 quedan sólo las filas nuevas',
    (select jsonb_agg(texto order by orden) from public.repuestos_cotizador_ayudas_filas where ayuda_id = a), '["Fender LH/RH", "Capot", "Zócalo"]');
  perform pg_temp.rca_es('A2 la versión vieja', pg_temp.rca_guardar(conf, a, 'Otro', '[]', pg_temp.rca_vieja(v)), 'PT409', null,
    'Otra persona cambió esta tabla de ayuda. Recarga para ver lo nuevo.');
  perform pg_temp.rca_es('A2 la moneda no cambia', pg_temp.rca_guardar(conf, a, 'Otro', '[]', v, 'USD'), '22023', 'moneda');
  perform pg_temp.rca_es('A2 editar una que no está', pg_temp.rca_guardar(conf, gen_random_uuid(), 'Otro', '[]', v), 'PT409', null,
    'Esa tabla de ayuda ya no está. Recarga.');
end $$;
rollback;

-- @test repuestos: cada validación de la tabla de ayuda dice su campo (A3)
begin;
do $$
declare
  conf uuid := pg_temp.rca_persona(array['repuestos.configurar']); filas jsonb;
begin
  perform pg_temp.rca_monedas();
  perform pg_temp.rca_es('A3 título vacío', pg_temp.rca_guardar(conf, gen_random_uuid(), '   ', '[]'), '22023', 'titulo');
  perform pg_temp.rca_es('A3 título largo', pg_temp.rca_guardar(conf, gen_random_uuid(), repeat('x', 81), '[]'), '22023', 'titulo');
  select jsonb_agg(jsonb_build_object('texto', 'f' || g, 'monto', '1')) into filas from generate_series(1, 101) g;
  perform pg_temp.rca_es('A3 101 filas', pg_temp.rca_guardar(conf, gen_random_uuid(), 'Muchas', filas), '22023', 'filas',
    'Una tabla de ayuda lleva como mucho 100 filas.');
  perform pg_temp.rca_es('A3 hasta ≤ monto',
    pg_temp.rca_guardar(conf, gen_random_uuid(), 'Rango', '[{"texto": "a", "monto": "1"}, {"texto": "b", "monto": "900", "hasta": "900"}]'),
    '22023', 'filas.1.hasta', 'Fila 2: "Hasta" tiene que ser mayor que el monto.');
  perform pg_temp.rca_es('A3 monto negativo',
    pg_temp.rca_guardar(conf, gen_random_uuid(), 'Negativo', '[{"texto": "a", "monto": "-1"}]'), '22023', 'filas.0.monto');
  perform pg_temp.rca_es('A3 monto con 3 decimales',
    pg_temp.rca_guardar(conf, gen_random_uuid(), 'Decimales', '[{"texto": "a", "monto": "1.005"}]'), '22023', 'filas.0.monto');
  perform pg_temp.rca_es('A3 monto que no es número',
    pg_temp.rca_guardar(conf, gen_random_uuid(), 'Texto', '[{"texto": "a", "monto": "diez"}]'), '22023', 'filas.0.monto');
  perform pg_temp.rca_es('A3 texto vacío',
    pg_temp.rca_guardar(conf, gen_random_uuid(), 'Vacío', '[{"texto": " ", "monto": "1"}]'), '22023', 'filas.0.texto');
  perform pg_temp.rca_es('A3 moneda inactiva', pg_temp.rca_guardar(conf, gen_random_uuid(), 'Inactiva', '[]', null, 'XXX'), '22023', 'moneda');

  perform pg_temp.rca_ok('A3 la primera', pg_temp.rca_guardar(conf, gen_random_uuid(), 'Chaperío', '[]'));
  perform pg_temp.rca_es('A3 título repetido', pg_temp.rca_guardar(conf, gen_random_uuid(), ' chaperío ', '[]'), '23505', 'titulo',
    'Ya hay una tabla de ayuda con ese título.');
  for g in 2 .. 20 loop
    perform pg_temp.rca_ok('A3 tabla ' || g, pg_temp.rca_guardar(conf, gen_random_uuid(), 'Tabla ' || g, '[]', null, 'XTS', g % 2 = 0));
  end loop;
  perform pg_temp.rca_es('A3 la tabla 21', pg_temp.rca_guardar(conf, gen_random_uuid(), 'Tabla 21', '[]'), '23514', 'titulo',
    'Ya hay 20 tablas de ayuda: renombra y reusa una desactivada.');
end $$;
rollback;

-- @test repuestos: crear una tabla de ayuda con un id que ya existe da PT409 y no la pisa (A4)
begin;
do $$
declare
  conf uuid := pg_temp.rca_persona(array['repuestos.configurar']); a uuid := gen_random_uuid();
begin
  perform pg_temp.rca_monedas();
  perform pg_temp.rca_ok('A4 crear', pg_temp.rca_guardar(conf, a, 'Primera', '[{"texto": "a", "monto": "1"}]'));
  perform pg_temp.rca_es('A4 otra vez', pg_temp.rca_guardar(conf, a, 'Segunda', '[]'), 'PT409', null,
    'Esa tabla de ayuda ya se creó. Recarga para verla.');
  perform pg_temp.rca_igual('A4 no la pisó', (select to_jsonb(titulo) from public.repuestos_cotizador_ayudas where id = a), '"Primera"');
end $$;
rollback;

-- @test repuestos: «Subir» y «Bajar» intercambian el orden; en el borde y con la versión vieja, no (A5)
begin;
do $$
declare
  conf uuid := pg_temp.rca_persona(array['repuestos.configurar']); a uuid := gen_random_uuid(); b uuid := gen_random_uuid();
  c uuid := gen_random_uuid(); v text;
begin
  perform pg_temp.rca_monedas();
  perform pg_temp.rca_ok('A5 a', pg_temp.rca_guardar(conf, a, 'A', '[]'));
  perform pg_temp.rca_ok('A5 b', pg_temp.rca_guardar(conf, b, 'B', '[]'));
  perform pg_temp.rca_ok('A5 c', pg_temp.rca_guardar(conf, c, 'C', '[]'));
  v := (select actualizado_en::text from public.repuestos_cotizador_ayudas where id = c);
  perform pg_temp.rca_ok('A5 subir C', pg_temp.rca_mover(conf, c, 'arriba', v));
  perform pg_temp.rca_igual('A5 C sube', pg_temp.rca_orden(), '["A", "C", "B"]');
  v := (select actualizado_en::text from public.repuestos_cotizador_ayudas where id = a);
  perform pg_temp.rca_es('A5 la primera no sube', pg_temp.rca_mover(conf, a, 'arriba', v), '22023', 'hacia', 'Ya es la primera.');
  perform pg_temp.rca_ok('A5 bajar A', pg_temp.rca_mover(conf, a, 'abajo', v));
  perform pg_temp.rca_igual('A5 A baja', pg_temp.rca_orden(), '["C", "A", "B"]');
  v := (select actualizado_en::text from public.repuestos_cotizador_ayudas where id = b);
  perform pg_temp.rca_es('A5 la última no baja', pg_temp.rca_mover(conf, b, 'abajo', v), '22023', 'hacia', 'Ya es la última.');
  perform pg_temp.rca_es('A5 la versión vieja', pg_temp.rca_mover(conf, b, 'arriba', pg_temp.rca_vieja(v)), 'PT409', null);
  perform pg_temp.rca_es('A5 hacia otro lado', pg_temp.rca_mover(conf, b, 'izquierda', v), '22023', 'hacia');
  -- Las tres con el mismo orden (sembradas a mano): la última (por id) igual deja de serlo.
  update public.repuestos_cotizador_ayudas set orden = 5;
  perform pg_temp.rca_ok('A5 empate', pg_temp.rca_mover(conf, greatest(a, b, c), 'arriba',
    (select actualizado_en::text from public.repuestos_cotizador_ayudas where id = greatest(a, b, c))));
  if (pg_temp.rca_orden() ->> 2) = (select titulo from public.repuestos_cotizador_ayudas where id = greatest(a, b, c)) then
    raise exception 'A5: con el mismo orden no subió: %', pg_temp.rca_orden();
  end if;
end $$;
rollback;

-- @test repuestos: sin repuestos.cotizar ni repuestos.configurar no se lee la ayuda al cotizar (A6)
begin;
do $$
declare
  nadie uuid := pg_temp.rca_persona(array['repuestos.ver']); a uuid := gen_random_uuid();
begin
  perform pg_temp.rca_monedas();
  insert into public.repuestos_cotizador_ayudas (id, moneda, titulo) values (a, 'XTS', 'Chaperío');
  insert into public.repuestos_cotizador_ayudas_filas (ayuda_id, orden, texto, monto) values (a, 0, 'Chaperío', 900);
  perform pg_temp.rca_igual('A6 tablas', pg_temp.rca_corre(nadie, 'select to_jsonb(count(*)) from public.repuestos_cotizador_ayudas'), '0');
  perform pg_temp.rca_igual('A6 filas', pg_temp.rca_corre(nadie, 'select to_jsonb(count(*)) from public.repuestos_cotizador_ayudas_filas'), '0');
end $$;
rollback;

-- @test repuestos: aplicado_en nombra la policy de la ayuda al cotizar y sus dos RPC (A7)
begin;
do $$
declare
  conf text := (select aplicado_en from public.permisos where clave = 'repuestos.configurar');
  cot text := (select aplicado_en from public.permisos where clave = 'repuestos.cotizar');
begin
  if strpos(conf, 'policy repuestos_cotizador_ayudas') = 0 or strpos(conf, 'repuestos_cotizador_ayuda_guardar') = 0
     or strpos(conf, 'repuestos_cotizador_ayuda_mover') = 0 then
    raise exception 'A7: aplicado_en de repuestos.configurar es «%»', conf;
  end if;
  if strpos(cot, 'policy repuestos_cotizador_ayudas') = 0 then raise exception 'A7: aplicado_en de repuestos.cotizar es «%»', cot; end if;
end $$;
rollback;

-- @test repuestos: las RPC de la ayuda al cotizar corren como su dueña (prosecdef), con search_path vacío y sin EXECUTE para anon ni PUBLIC (A8)
begin;
do $$
declare r record;
begin
  for r in select p.oid, p.proname, p.prosecdef, p.proconfig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('repuestos_cotizador_ayuda_guardar', 'repuestos_cotizador_ayuda_mover') loop
    if not r.prosecdef then raise exception 'A8: % no corre como su dueña (prosecdef)', r.proname; end if;
    if not ('search_path=""' = any (r.proconfig)) then raise exception 'A8: % no fija search_path vacío: %', r.proname, r.proconfig; end if;
    if has_function_privilege('anon', r.oid, 'execute') then raise exception 'A8: anon ejecuta %', r.proname; end if;
    if not has_function_privilege('authenticated', r.oid, 'execute') then raise exception 'A8: authenticated no ejecuta %', r.proname; end if;
  end loop;
  if (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname = 'public' and p.proname in ('repuestos_cotizador_ayuda_guardar', 'repuestos_cotizador_ayuda_mover')) <> 2 then
    raise exception 'A8: faltan las RPC o hay sobrecargas';
  end if;
  if has_function_privilege('authenticated', 'public._repuestos_cotizador_ayuda_json(uuid)', 'execute') then
    raise exception 'A8: authenticated ejecuta el ayudante _repuestos_cotizador_ayuda_json';
  end if;
end $$;
rollback;
