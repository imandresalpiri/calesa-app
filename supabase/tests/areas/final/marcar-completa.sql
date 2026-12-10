-- Marcar final completa lo que le falta a la cotización (`p_lead`, `p_vehiculo`), en la misma sentencia que la pasa a final. No depende de otro archivo
-- (`SOLO=areas/final/marcar-completa.sql`). Cada bloque abre su transacción y la revierte. El resto de marcar, en `marcar.sql` y `marcar-candados.sql`.
--
-- Qué asegura:
--   M1. Sin lead y con `p_lead`: queda final con su lead, en una sola revisión (`diff.clase` y `diff.lead_id`), el vehículo vinculado a él, y
--       `cotizacion_revisiones()` nombra el lead.
--   M2. Sin vehículo y con `p_vehiculo`: `diff.vehiculo_id` (de nulo a él); ni el título ni los totales cambian; es la aprobada del vehículo.
--   M3. Lo que falta sin parámetro: 22023 `hint lead` (primero) o `hint vehiculo`, y nada cambia.
--   M4. Uno distinto del que ya tiene: 22023 `hint ya_tiene` (lead y vehículo); el mismo se acepta.
--   M5. El lead pedido fuera de la cartera o en la papelera: 42501 `hint lead`, como uno inexistente; el vehículo de otro origen: 22023 `detail vehiculo_de_otro_origen`; uno que no
--       ve: 42501; uno vinculado a otro lead: 23514. Nada cambia.
--   M6. Hermanas sin lead ni vehículo: las dos quedan con lo completado (la invariante de hermanas se cumple) y la hermana va a la papelera.

-- Una persona activa con un rol propio y estas concesiones (alcance «todos»).
create or replace function pg_temp.mfc_persona(p_concesiones text[]) returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid; c text;
begin
  -- La primera cuenta de la base es la dueña (con `SOLO=` no hay otra antes): una de relleno, para que ninguna de la prueba lo sea.
  if not exists (select 1 from public.perfiles) then
    insert into auth.users (id, email) values (gen_random_uuid(), 'mc-primera-' || substr(v_id::text, 1, 8) || '@ejemplo.com');
  end if;
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  insert into public.roles (clave, nombre) values ('mc_' || substr(v_id::text, 1, 8), 'MC ' || substr(v_id::text, 1, 8)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  foreach c in array p_concesiones loop
    insert into public.roles_permisos (rol_id, permiso_clave, alcance) values (v_rol, c, 'todos');
  end loop;
  return v_id;
end $f$;

-- Quien marca: ve, edita y gestiona finales, ve los vehículos, y ve y edita leads (los de su cartera).
create or replace function pg_temp.mfc_marca() returns uuid language sql as $f$
  select pg_temp.mfc_persona(array['cotizaciones.ver', 'cotizaciones.editar', 'cotizaciones.final.gestionar', 'vehiculos.ver', 'leads.ver', 'leads.editar']);
$f$;

-- Corre un SQL como esa persona (authenticated) y devuelve su resultado, o {error, mensaje, hint, detail} si falla.
create or replace function pg_temp.mfc_corre(p_quien uuid, p_sql text) returns jsonb language plpgsql as $f$
declare v jsonb; v_m text; v_e text; v_h text; v_d text;
begin
  perform set_config('request.jwt.claim.sub', p_quien::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  set local role authenticated;
  begin
    execute p_sql into v;
  exception when others then
    get stacked diagnostics v_m = message_text, v_h = pg_exception_hint, v_d = pg_exception_detail;
    v_e := sqlstate;
    reset role;
    return jsonb_build_object('error', v_e, 'mensaje', v_m, 'hint', nullif(v_h, ''), 'detail', nullif(v_d, ''));
  end;
  reset role;
  return coalesce(v, '{}'::jsonb);
end $f$;

-- Marca esa cotización como esa persona, completando con ese lead y ese vehículo (nulos: no se piden).
create or replace function pg_temp.mfc_marcar(p_quien uuid, p_c uuid, p_lead uuid default null, p_vehiculo uuid default null) returns jsonb language sql as $f$
  select pg_temp.mfc_corre(p_quien, format('select jsonb_build_object(''ok'', true) from (select public.cotizacion_marcar_final(%L, %L, %L)) x',
                                          p_c, p_lead, p_vehiculo));
$f$;

-- Da ese error: sqlstate, mensaje, y hint y detail si se piden.
create or replace function pg_temp.mfc_da_error(p_que text, p_r jsonb, p_estado text, p_mensaje text, p_hint text default null, p_detail text default null)
returns void language plpgsql as $f$
begin
  if p_r ->> 'error' is distinct from p_estado or p_r ->> 'mensaje' is distinct from p_mensaje
     or (p_hint is not null and p_r ->> 'hint' is distinct from p_hint) or (p_detail is not null and p_r ->> 'detail' is distinct from p_detail) then
    raise exception '%: debía dar % «%» (hint %, detail %) y dio %', p_que, p_estado, p_mensaje, p_hint, p_detail, p_r;
  end if;
end $f$;

-- Un origen con una fórmula publicada mínima.
create or replace function pg_temp.mfc_origen() returns jsonb language plpgsql as $f$
declare o uuid; f uuid;
begin
  insert into public.origenes (clave, nombre) values ('mc_' || substr(gen_random_uuid()::text, 1, 8), 'MC origen ' || substr(gen_random_uuid()::text, 1, 8)) returning id into o;
  insert into public.formulas (origen_id, version, estado, definicion, params, diseno, visibilidad)
  values (o, 1, 'publicada', jsonb_build_object('nodos', jsonb_build_array(
            jsonb_build_object('id', 'visible', 'tipo', 'input', 'etiqueta', 'Visible', 'bucket', 'origen'),
            jsonb_build_object('id', 'total', 'tipo', 'calculo', 'op', 'suma', 'de', jsonb_build_array('visible'), 'etiqueta', 'Total', 'salida', 'total', 'bucket', 'origen'))),
          '{}', '{}', jsonb_build_object('visible', jsonb_build_object('ver', 'todos', 'editar', 'todos'), 'total', jsonb_build_object('ver', 'todos', 'editar', null)))
  returning id into f;
  return jsonb_build_object('o', o, 'f', f);
end $f$;

-- Un lead de esa persona (en su cartera, por el trigger del alta), con un teléfono propio.
create or replace function pg_temp.mfc_lead(p_quien uuid) returns uuid language plpgsql as $f$
declare v uuid;
begin
  insert into public.leads (nombre, telefono_principal, creado_por)
  values ('MC lead', '59' || lpad((('x' || substr(md5(gen_random_uuid()::text), 1, 7))::bit(28)::int % 100000000)::text, 8, '0'), p_quien)
  returning id into v;
  return v;
end $f$;

-- Un vehículo de ese origen, sin lead.
create or replace function pg_temp.mfc_vehiculo(e jsonb) returns uuid language plpgsql as $f$
declare v uuid;
begin
  insert into public.vehiculos (origen_id, titulo, marca) values ((e ->> 'o')::uuid, 'MC vehículo', 'toyota') returning id into v;
  return v;
end $f$;

-- Una preventa viva de esa persona, con ese lead y ese vehículo (nulos: le faltan), un título manual y totales.
create or replace function pg_temp.mfc_cot(p_quien uuid, e jsonb, p_lead uuid, p_vehiculo uuid) returns uuid language plpgsql as $f$
declare v_c uuid;
begin
  insert into public.cotizaciones (origen_id, creado_por, formula_id, lead_id, vehiculo_id, clase, valores, fuentes, tipos_cambio, totales, total_base, titulo, titulo_manual)
  values ((e ->> 'o')::uuid, p_quien, (e ->> 'f')::uuid, p_lead, p_vehiculo, 'preventa', '{"visible": 10, "total": 10}', '{"visible": "input"}', '{}', '{"usd": 10}', 10,
          'MC título', true)
  returning id into v_c;
  return v_c;
end $f$;

-- Lo que marcar puede cambiar de una cotización, en una foto.
create or replace function pg_temp.mfc_foto(p_c uuid) returns jsonb language sql as $f$
  select jsonb_build_object('clase', c.clase, 'lead', c.lead_id, 'vehiculo', c.vehiculo_id, 'viva', c.eliminado_en is null, 'version', c.actualizado_en,
                            'revisiones', (select count(*) from public.cotizaciones_revisiones r where r.cotizacion_id = c.id))
    from public.cotizaciones c where c.id = p_c;
$f$;

-- La única revisión de esa cotización: sus claves de diff, ordenadas.
create or replace function pg_temp.mfc_claves(p_c uuid) returns text[] language sql as $f$
  select array(select k from public.cotizaciones_revisiones r, jsonb_object_keys(r.diff) k where r.cotizacion_id = p_c order by k);
$f$;

-- @test marcar completa: sin lead, con p_lead, una sola revisión con la clase y el lead, el vínculo y el nombre en las revisiones (M1)
begin;
do $$
declare
  e jsonb := pg_temp.mfc_origen(); m uuid := pg_temp.mfc_marca(); l uuid; v uuid; c uuid; r jsonb;
begin
  l := pg_temp.mfc_lead(m); v := pg_temp.mfc_vehiculo(e); c := pg_temp.mfc_cot(m, e, null, v);
  r := pg_temp.mfc_marcar(m, c, l, null);
  if r ->> 'ok' is distinct from 'true' then raise exception 'completar el lead falló: %', r; end if;
  if (select (x.clase::text, x.lead_id) from public.cotizaciones x where x.id = c) is distinct from ('final'::text, l) then
    raise exception 'no quedó final con su lead: %', pg_temp.mfc_foto(c); end if;
  if (select count(*) from public.cotizaciones_revisiones x where x.cotizacion_id = c) <> 1 then
    raise exception 'debía dejar una sola revisión: %', pg_temp.mfc_foto(c); end if;
  if not (pg_temp.mfc_claves(c) @> array['clase', 'lead_id']) or 'vehiculo_id' = any (pg_temp.mfc_claves(c)) then
    raise exception 'la revisión no dice la clase y el lead: %', pg_temp.mfc_claves(c); end if;
  if (select x.lead_id from public.vehiculos x where x.id = v) is distinct from l then raise exception 'el vehículo no quedó con el lead'; end if;
  r := pg_temp.mfc_corre(m, format('select public.cotizacion_revisiones(%L)', c));
  if r -> 'leads' is distinct from jsonb_build_object(l::text, 'MC lead') then raise exception 'las revisiones no nombran el lead: %', r -> 'leads'; end if;
  if jsonb_path_query_first(r, '$.revisiones[0].diff.lead_id.a') is distinct from to_jsonb(l::text) then
    raise exception 'la revisión no lleva el lead nuevo: %', r -> 'revisiones'; end if;
end $$;
rollback;

-- @test marcar completa: sin vehículo, con p_vehiculo; la revisión lo lleva, el título y los totales no cambian y es la aprobada (M2)
begin;
do $$
declare
  e jsonb := pg_temp.mfc_origen(); m uuid := pg_temp.mfc_marca(); l uuid; v uuid; c uuid; r jsonb;
begin
  l := pg_temp.mfc_lead(m); v := pg_temp.mfc_vehiculo(e); c := pg_temp.mfc_cot(m, e, l, null);
  r := pg_temp.mfc_marcar(m, c, null, v);
  if r ->> 'ok' is distinct from 'true' then raise exception 'completar el vehículo falló: %', r; end if;
  if (select (x.clase::text, x.vehiculo_id, x.titulo, x.titulo_manual, x.totales) from public.cotizaciones x where x.id = c)
     is distinct from ('final'::text, v, 'MC título'::text, true, '{"usd": 10}'::jsonb) then
    raise exception 'no quedó final con su vehículo, o cambió el título o los totales: %', (select to_jsonb(x) from public.cotizaciones x where x.id = c); end if;
  if pg_temp.mfc_claves(c) <> array['clase', 'vehiculo_id'] then raise exception 'la revisión no dice sólo la clase y el vehículo: %', pg_temp.mfc_claves(c); end if;
  -- La revisión lleva el vehículo nuevo, que la app nombra con su lectura de vehículos (como cualquier cambio de vehículo).
  r := pg_temp.mfc_corre(m, format('select public.cotizacion_revisiones(%L)', c));
  if jsonb_path_query_first(r, '$.revisiones[0].diff.vehiculo_id') is distinct from jsonb_build_object('de', null, 'a', v::text) then
    raise exception 'la revisión no lleva el vehículo nuevo: %', r -> 'revisiones'; end if;
  if (select a.cotizacion_id from public.cotizaciones_aprobadas a where a.vehiculo_id = v) is distinct from c then
    raise exception 'la final completada no es la aprobada de su vehículo'; end if;
end $$;
rollback;

-- @test marcar completa: lo que falta sin parámetro da 22023 con el campo en hint, y nada cambia (M3)
begin;
do $$
declare
  e jsonb := pg_temp.mfc_origen(); m uuid := pg_temp.mfc_marca(); l uuid; c uuid; antes jsonb;
begin
  l := pg_temp.mfc_lead(m); c := pg_temp.mfc_cot(m, e, null, null);
  antes := pg_temp.mfc_foto(c);
  perform pg_temp.mfc_da_error('sin nada', pg_temp.mfc_marcar(m, c), '22023', 'Elige el cliente para marcarla final.', 'lead');
  perform pg_temp.mfc_da_error('sin vehículo', pg_temp.mfc_marcar(m, c, l, null), '22023', 'Elige el vehículo para marcarla final.', 'vehiculo');
  perform pg_temp.mfc_da_error('sin lead', pg_temp.mfc_marcar(m, c, null, pg_temp.mfc_vehiculo(e)), '22023', 'Elige el cliente para marcarla final.', 'lead');
  if pg_temp.mfc_foto(c) is distinct from antes then raise exception 'un rechazo cambió algo: % → %', antes, pg_temp.mfc_foto(c); end if;
end $$;
rollback;

-- @test marcar completa: uno distinto del que ya tiene da ya_tiene; el mismo se acepta (M4)
begin;
do $$
declare
  e jsonb := pg_temp.mfc_origen(); m uuid := pg_temp.mfc_marca(); l uuid; v uuid; c uuid; antes jsonb; r jsonb;
begin
  l := pg_temp.mfc_lead(m); v := pg_temp.mfc_vehiculo(e); c := pg_temp.mfc_cot(m, e, l, v);
  antes := pg_temp.mfc_foto(c);
  perform pg_temp.mfc_da_error('otro lead', pg_temp.mfc_marcar(m, c, pg_temp.mfc_lead(m), null), '22023',
    'Esta cotización ya tiene cliente: no se cambia al marcarla final.', 'ya_tiene');
  perform pg_temp.mfc_da_error('otro vehículo', pg_temp.mfc_marcar(m, c, null, pg_temp.mfc_vehiculo(e)), '22023',
    'Esta cotización ya tiene vehículo: no se cambia al marcarla final.', 'ya_tiene');
  if pg_temp.mfc_foto(c) is distinct from antes then raise exception 'ya_tiene cambió algo: % → %', antes, pg_temp.mfc_foto(c); end if;
  r := pg_temp.mfc_marcar(m, c, l, v);
  if r ->> 'ok' is distinct from 'true' then raise exception 'los mismos debían aceptarse: %', r; end if;
  if pg_temp.mfc_claves(c) <> array['clase'] then raise exception 'con los mismos, la revisión debía decir sólo la clase: %', pg_temp.mfc_claves(c); end if;
end $$;
rollback;

-- @test marcar completa: el lead fuera de la cartera o en la papelera, y el vehículo de otro origen, que no ve o de otro lead, se rechazan sin cambiar nada (M5)
begin;
do $$
declare
  e jsonb := pg_temp.mfc_origen(); m uuid := pg_temp.mfc_marca(); otra uuid := pg_temp.mfc_marca(); l uuid; ajeno uuid; borrado uuid; v uuid; c uuid; d uuid;
  antes jsonb; antes_d jsonb; v_lote uuid; ciega uuid;
begin
  l := pg_temp.mfc_lead(m); v := pg_temp.mfc_vehiculo(e);
  -- El lead: sin lead y con uno de la cartera de otra; con uno en la papelera.
  c := pg_temp.mfc_cot(m, e, null, v); antes := pg_temp.mfc_foto(c);
  ajeno := pg_temp.mfc_lead(otra);
  perform pg_temp.mfc_da_error('un lead ajeno', pg_temp.mfc_marcar(m, c, ajeno, null), '42501', 'No encontramos este lead o no tienes acceso.', 'lead');
  borrado := pg_temp.mfc_lead(m);
  insert into public.lotes_papelera (tipo, creado_por) values ('leads', m) returning id into v_lote;
  update public.leads set eliminado_en = now(), eliminado_por = m, lote_papelera_id = v_lote where id = borrado;
  perform pg_temp.mfc_da_error('un lead en la papelera', pg_temp.mfc_marcar(m, c, borrado, null), '42501', 'No encontramos este lead o no tienes acceso.', 'lead');
  if pg_temp.mfc_foto(c) is distinct from antes then raise exception 'un lead rechazado cambió algo: % → %', antes, pg_temp.mfc_foto(c); end if;
  -- El vehículo: de otro origen, que no se ve, vinculado a otro lead.
  d := pg_temp.mfc_cot(m, e, l, null); antes_d := pg_temp.mfc_foto(d);
  perform pg_temp.mfc_da_error('de otro origen', pg_temp.mfc_marcar(m, d, null, pg_temp.mfc_vehiculo(pg_temp.mfc_origen())), '22023',
    'El vehículo no es del origen de esta cotización.', 'vehiculo', 'vehiculo_de_otro_origen');
  perform pg_temp.mfc_da_error('uno inexistente', pg_temp.mfc_marcar(m, d, null, gen_random_uuid()), '42501', 'No tienes acceso a este vehículo.', 'vehiculo');
  ciega := pg_temp.mfc_persona(array['cotizaciones.ver', 'cotizaciones.editar', 'cotizaciones.final.gestionar', 'leads.ver', 'leads.editar']);
  perform pg_temp.mfc_da_error('quien no ve vehículos', pg_temp.mfc_marcar(ciega, pg_temp.mfc_cot(ciega, e, pg_temp.mfc_lead(ciega), null), null, v), '42501',
    'No tienes acceso a este vehículo.', 'vehiculo');
  update public.vehiculos set lead_id = ajeno where id = v;
  perform pg_temp.mfc_da_error('de otro lead', pg_temp.mfc_marcar(m, d, null, v), '23514',
    'Este vehículo está vinculado a otro lead. Desvincúlalo antes de marcar la final.');
  if pg_temp.mfc_foto(d) is distinct from antes_d then raise exception 'un vehículo rechazado cambió algo: % → %', antes_d, pg_temp.mfc_foto(d); end if;
end $$;
rollback;

-- @test marcar completa: hermanas sin lead ni vehículo quedan las dos con lo completado y la hermana va a la papelera (M6)
begin;
do $$
declare
  e jsonb := pg_temp.mfc_origen(); m uuid := pg_temp.mfc_marca(); l uuid; v uuid; a uuid; b uuid; r jsonb;
begin
  l := pg_temp.mfc_lead(m); v := pg_temp.mfc_vehiculo(e);
  a := pg_temp.mfc_cot(m, e, null, null); b := pg_temp.mfc_cot(m, e, null, null);
  update public.cotizaciones set hermana_id = b where id = a;
  update public.cotizaciones set hermana_id = a where id = b;
  r := pg_temp.mfc_marcar(m, a, l, v);
  if r ->> 'ok' is distinct from 'true' then raise exception 'completar unas hermanas falló: %', r; end if;
  if (select array_agg((x.lead_id, x.vehiculo_id)::text order by x.id) from public.cotizaciones x where x.id in (a, b))
     is distinct from array[(l, v)::text, (l, v)::text] then
    raise exception 'las hermanas no quedaron con lo completado: %', (select jsonb_agg(jsonb_build_array(x.id, x.lead_id, x.vehiculo_id)) from public.cotizaciones x where x.id in (a, b)); end if;
  if (select (x.clase::text, x.eliminado_en is null) from public.cotizaciones x where x.id = b) is distinct from ('preventa'::text, false) then
    raise exception 'la hermana debía ir a la papelera como preventa: %', pg_temp.mfc_foto(b); end if;
  -- La invariante de hermanas (diferida) se cumple al confirmar.
  set constraints trg_cotizaciones_hermanas immediate;
  set constraints trg_cotizaciones_hermanas deferred;
end $$;
rollback;
