-- Cotizar encima de una vigente de la misma versión: lo que pide el «+» de «Compartir la cotización» (`docs/UX.md` › «Cotización: compartir»), que se ofrece para toda
-- preventa o final con `puede_cotizar_encima`, sin el aviso de versión. La conducta completa de `cotizacion_encima()` está en `cotizacion-encima.sql`; acá, que una
-- vigente con la publicada de hoy se cotiza encima, que la cadena lee la nueva y que la segunda vez la base la nombra. El bloque se revierte.

-- Quien tiene el rol de dueño; corrido solo (`SOLO=`), la primera cuenta de la base, que la base hace dueña.
create or replace function pg_temp.ev_duena() returns uuid language plpgsql as $f$
declare v uuid;
begin
  select ur.usuario_id into v from public.usuarios_roles ur join public.roles r on r.id = ur.rol_id where r.clave = 'dueno' order by ur.usuario_id limit 1;
  if v is null then
    v := gen_random_uuid();
    insert into auth.users (id, email) values (v, v || '@ejemplo.com');
    if not exists (select 1 from public.usuarios_roles ur join public.roles r on r.id = ur.rol_id where ur.usuario_id = v and r.clave = 'dueno') then
      raise exception 'no hay una cuenta con el rol de dueño';
    end if;
  end if;
  return v;
end $f$;

create or replace function pg_temp.ev_corre(p_quien uuid, p_sql text) returns jsonb language plpgsql as $f$
declare v jsonb; v_d text; v_h text; v_e text; v_m text;
begin
  perform set_config('request.jwt.claim.sub', p_quien::text, true), set_config('request.jwt.claim.role', 'authenticated', true),
          set_config('request.jwt.claims', json_build_object('sub', p_quien, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin
    execute p_sql into v;
  exception when others then
    get stacked diagnostics v_d = pg_exception_detail, v_h = pg_exception_hint, v_m = message_text;
    v_e := sqlstate;
    reset role;
    return jsonb_build_object('error', v_e, 'mensaje', v_m, 'detail', v_d, 'hint', v_h);
  end;
  reset role;
  return v;
end $f$;

-- Un origen con una fórmula publicada hace diez días (visible, total), un lead y dos vehículos.
create or replace function pg_temp.ev_terreno(p_duena uuid) returns jsonb language plpgsql as $f$
declare o uuid; f uuid; l uuid; v uuid; v2 uuid; v_def jsonb;
begin
  insert into public.origenes (clave, nombre) values ('ev_' || substr(gen_random_uuid()::text, 1, 8), 'EV origen ' || substr(gen_random_uuid()::text, 1, 8)) returning id into o;
  v_def := jsonb_build_object('nodos', jsonb_build_array(
    jsonb_build_object('id', 'tc', 'tipo', 'tipo_cambio', 'clave', 'oficial', 'etiqueta', 'TC', 'formato', 'raw'),
    jsonb_build_object('id', 'visible', 'tipo', 'input', 'etiqueta', 'Visible', 'bucket', 'origen'),
    jsonb_build_object('id', 'total', 'tipo', 'calculo', 'op', 'suma', 'de', jsonb_build_array('visible'), 'etiqueta', 'Total', 'salida', 'total', 'bucket', 'origen')),
    'buckets', jsonb_build_object('origen', 'tc'));
  insert into public.formulas (origen_id, version, estado, definicion, params, diseno, visibilidad, publicado_en)
  values (o, 1, 'publicada', v_def, '{}', '{"secciones": [{"id": "s1", "titulo": "Uno", "items": [{"tipo": "celda", "nodo": "tc"}, {"tipo": "celda", "nodo": "visible"},
          {"tipo": "celda", "nodo": "total"}]}]}',
          '{"tc": {"ver": "todos", "editar": "todos"}, "visible": {"ver": "todos", "editar": "todos"}, "total": {"ver": "todos", "editar": null}}', now() - interval '10 days')
  returning id into f;
  insert into public.leads (nombre, telefono_principal, creado_por, origen_lead_id, atributos)
  values ('EV lead', '72830001', p_duena, (select id from public.origenes_lead where clave = 'web'), '{}') returning id into l;
  insert into public.vehiculos (origen_id, titulo, marca) values (o, 'EV vehículo', 'toyota') returning id into v;
  insert into public.vehiculos (origen_id, titulo, marca) values (o, 'EV vehículo 2', 'mazda') returning id into v2;
  return jsonb_build_object('o', o, 'f', f, 'l', l, 'v', v, 'v2', v2);
end $f$;

-- Una cotización de hoy, escrita como postgres sobre la publicada (visible 100).
create or replace function pg_temp.ev_cot(t jsonb, p_creador uuid, p_clase text, p_vehiculo uuid) returns uuid language plpgsql as $f$
declare v_ent jsonb; v_res jsonb; c uuid;
begin
  v_ent := '{"inputs": {"visible": 100}, "banderas": {}, "overrides": {}, "vehiculo": {}, "tablas": {}}'::jsonb
           || jsonb_build_object('tipos_cambio', jsonb_build_object('oficial', (select valor from public.tipos_cambio where clave = 'oficial')));
  v_res := public.evaluar_formula((select definicion from public.formulas where id = (t ->> 'f')::uuid), '{}', v_ent, null);
  insert into public.cotizaciones (origen_id, lead_id, vehiculo_id, creado_por, formula_id, valores, fuentes, tipos_cambio, totales, total_base, clase)
  values ((t ->> 'o')::uuid, (t ->> 'l')::uuid, p_vehiculo, p_creador, (t ->> 'f')::uuid, v_res -> 'valores', v_res -> 'fuentes', v_ent -> 'tipos_cambio', v_res -> 'totales',
          (v_res #>> '{totales,usd}')::numeric, p_clase::public.clase_cotizacion)
  returning id into c;
  return c;
end $f$;

-- Las hojas de la cadena que mira el «+»: la vigencia, la versión de la fórmula contra la publicada, la de encima y si se puede cotizar encima.
create or replace function pg_temp.ev_cadena(p_quien uuid, p_c uuid) returns jsonb language sql as $f$
  select jsonb_build_object('vencida', jsonb_path_query_first(r, '$.vencida'), 'formula', jsonb_path_query_first(r, '$.formula.id'),
                            'publicada', jsonb_path_query_first(r, '$.publicada.id'), 'encima', jsonb_path_query_first(r, '$.encima'),
                            'puede', jsonb_path_query_first(r, '$.puede_cotizar_encima'), 'error', jsonb_path_query_first(r, '$.error'))
    from pg_temp.ev_corre(p_quien, format('select public.cotizacion_hoja_guardada(%L)', p_c)) r
$f$;

-- @test cotizacion_encima: se cotiza encima de una preventa y de una final vigentes con la publicada de hoy (sin aviso de versión), y la de encima se lee en la cadena
begin;
do $$
declare duena constant uuid := pg_temp.ev_duena();
  t jsonb := pg_temp.ev_terreno(duena); v_clase text; a uuid; n uuid; r jsonb; h jsonb; v_num bigint;
begin
  foreach v_clase in array array['preventa', 'final'] loop
    a := pg_temp.ev_cot(t, duena, v_clase, case when v_clase = 'final' then (t ->> 'v2')::uuid else (t ->> 'v')::uuid end);
    h := pg_temp.ev_cadena(duena, a);
    if h -> 'error' is distinct from 'null' or h -> 'vencida' is distinct from 'false' or h -> 'formula' is distinct from to_jsonb(t ->> 'f') or h -> 'publicada' is distinct from h -> 'formula'
       or h -> 'encima' is distinct from 'null' or h -> 'puede' is distinct from 'true' then
      raise exception '% vigente antes: %', v_clase, h;
    end if;
    r := pg_temp.ev_corre(duena, format('select public.cotizacion_encima(%L, %L)', gen_random_uuid(), a));
    if r ? 'error' or jsonb_path_query_first(r, '$.cotizacion.version') is distinct from '2' or jsonb_path_query_first(r, '$.cotizacion.clase') is distinct from '"preventa"' then
      raise exception '% vigente, cotizar encima: %', v_clase, r;
    end if;
    n := (r #>> '{cotizacion,id}')::uuid;
    select numero into v_num from public.cotizaciones where id = n;
    h := pg_temp.ev_cadena(duena, a);
    if h -> 'encima' is distinct from jsonb_build_object('id', n, 'numero', v_num, 'version', 2) or h -> 'puede' is distinct from 'false' then
      raise exception '% vigente después: %', v_clase, h;
    end if;
    r := pg_temp.ev_corre(duena, format('select public.cotizacion_encima(%L, %L)', gen_random_uuid(), a));
    if jsonb_path_query_first(r, '$.error') is distinct from '"PT409"' or jsonb_path_query_first(r, '$.detail') is distinct from '"ya_tiene_encima"'
       or jsonb_path_query_first(r, '$.hint') is distinct from to_jsonb(n::text) then
      raise exception '% vigente, la segunda vez: %', v_clase, r;
    end if;
  end loop;
end $$;
rollback;
