-- `vehiculos_inventario(…, p_cumplen)`: el inventario partido en los que cumplen los filtros y el resto («Ordenar» en /vehiculos). Los dos tramos son el alcance, sin repetir
-- ni perder a nadie, también con nulos (F1); cada uno se recorre por su cursor de ida y de vuelta desde el final, en los dos órdenes (F2); nulo y verdadero son lo de siempre
-- y el resto de ningún filtro es nada (F3); lo mismo por «propios» y nada sin el permiso (F4). El bloque abre su transacción y la revierte; sus ayudantes `pg_temp.fo_*`
-- nacen dentro. Los teléfonos son `7272xxxx` y los uuids, `…0f0x`. Compara nombres.
-- Los tramos del cierre son los de `tramoDelCierre()` y el final de un tramo, `DESDE_EL_FINAL` de src/shared/lib/filtros/tramos.ts (con el tramo 2 por el cierre).

-- @test vehiculos_inventario: F1-F4 los que cumplen y el resto son el alcance, por cada filtro, en los dos órdenes, de ida y de vuelta, y por «propios»
begin;
insert into auth.users (id, email) select '00000000-0000-0000-0000-000000000001', 'duena@ejemplo.com' where not exists (select 1 from auth.users where id = '00000000-0000-0000-0000-000000000001');
create temp table fo_v (nombre text primary key, id uuid not null unique);
grant select on fo_v to authenticated;
-- Un tramo entero como esa persona, de a 3 y por cursor: hacia adelante desde el principio, o hacia atrás desde el final; siempre de arriba abajo. Falla si repite.
create function pg_temp.fo_recorrer(p_quien uuid, p_origen uuid, p_filtros jsonb, p_orden text, p_cumplen boolean, p_atras boolean default false) returns text[] language plpgsql as $f$
declare v text[] := '{}'; v_en timestamptz; v_id uuid; v_t smallint; r record; v_n int; v_vueltas int := 0;
begin
  perform set_config('request.jwt.claim.sub', p_quien::text, true), set_config('request.jwt.claim.role', 'authenticated', true),
          set_config('request.jwt.claims', json_build_object('sub', p_quien, 'role', 'authenticated')::text, true);
  if p_atras then
    v_en := '0001-01-01T00:00:00Z'; v_id := '00000000-0000-0000-0000-000000000000'; v_t := case p_orden when 'cierre' then 2 end;
  end if;
  loop
    v_n := 0;
    set local role authenticated;
    for r in select coalesce(n.nombre, x.id::text) as nombre, x.id, x.creado_en, x.cierre_subasta_en, x.situacion
               from public.vehiculos_inventario(p_origen, 3, p_filtros, v_en, v_id, p_atras, p_orden, v_t, p_cumplen) x left join fo_v n on n.id = x.id loop
      v_n := v_n + 1;
      exit when v_n > 3;
      if r.nombre = any (v) then raise exception 'el tramo repite %', r.nombre; end if;
      v := case when p_atras then r.nombre || v else v || r.nombre end;
      v_t := case when p_orden = 'reciente' then null when r.situacion <> 'en_subasta' then 2 when r.cierre_subasta_en is null then 1 else 0 end;
      v_en := case when v_t = 0 then r.cierre_subasta_en else r.creado_en end; v_id := r.id;
    end loop;
    reset role;
    exit when v_n <= 3;
    v_vueltas := v_vueltas + 1;
    if v_vueltas > 100 then raise exception 'el recorrido no termina'; end if;
  end loop;
  return v;
exception when others then
  reset role;
  raise;
end $f$;
grant execute on all functions in schema pg_temp to authenticated;
do $$
declare
  d constant uuid := '00000000-0000-0000-0000-000000000001';
  p constant uuid := '00000000-0000-0000-0000-000000000f01';
  z constant uuid := '00000000-0000-0000-0000-000000000f02';
  ahora constant timestamptz := now();
  siempre constant jsonb := '[{"tipo": "situacion_fuera_de", "valores": ["no_ganada"]}]';
  busca constant jsonb := '[{"tipo": "busqueda", "texto": "par"}]';
  del_2010 constant jsonb := '[{"tipo": "columna_rango", "columna": "anio", "min": 2010, "max": null}, {"tipo": "situacion_fuera_de", "valores": ["no_ganada"]}]';
  o uuid; v_flujo uuid; f_sub uuid; f_comp uuid; c1 uuid; l1 uuid; v_rol uuid; v_id uuid; r record; c record; v_quien uuid; v_orden text;
  v_alcance jsonb; v_todo text[]; v_si text[]; v_no text[];
begin
  insert into public.origenes (clave, nombre, tipo) values ('fo_subasta', 'FO subasta', 'subasta') returning id into o;
  select id into v_flujo from public.flujos where origen_id = o;
  insert into public.fases (flujo_id, nombre, orden, es_inicial, es_subasta, publica_web) values (v_flujo, 'FO subasta', 1, true, true, true) returning id into f_sub;
  insert into public.fases (flujo_id, nombre, orden, es_inicial, es_subasta) values (v_flujo, 'FO comprado', 2, false, false) returning id into f_comp;
  insert into public.categorias (origen_id, nombre) values (o, 'FO c1') returning id into c1;
  -- P ve «propios»: lo que creó (R2) y lo de su lead (R3). Z no ve vehículos.
  insert into auth.users (id, email, raw_app_meta_data) values (p, p || '@ejemplo.com', '{"invitado": true}'), (z, z || '@ejemplo.com', '{"invitado": true}');
  insert into public.roles (clave, nombre) values ('fo_p', 'FO P') returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (p, v_rol, true);
  insert into public.roles_permisos (rol_id, permiso_clave, origen_id, alcance) values (v_rol, 'vehiculos.ver', o, 'propios'), (v_rol, 'leads.ver', null, 'propios');
  insert into public.leads (nombre, telefono_principal, creado_por, origen_lead_id, atributos)
    values ('FO lead', '72720001', p, (select id from public.origenes_lead where clave = 'web'), '{}') returning id into l1;
  -- El terreno, con nulos en todo lo que se filtra (año, fase, categoría, el atributo). Nombre, alta en minutos antes de ahora, estado, cierre en horas, fase, no ganada,
  -- año, categoría, publicado, atributos y de quién es (P lo creó, de su lead o de la dueña).
  for r in select * from (values
      ('viva +30h par', 10, 'abierta', 30, 's', false, 2015, true, true, '{"color": "rojo", "km": 10, "fecha": "2026-03-10"}', 'p'),
      ('viva +2h', 20, 'abierta', 2, 's', false, null, false, true, '{"color": "azul", "km": 100}', 'l'),
      ('viva +100h par', 30, 'en_vivo', 100, 's', false, 2001, true, false, '{"km": "10"}', 'd'),
      ('viva +5h', 40, 'abierta', 5, 's', false, 2020, false, false, '{}', 'p'),
      ('viva sin fecha nueva par', 50, 'abierta', null, 's', false, 2015, false, false, '{"color": "rojo"}', 'l'),
      ('viva sin fecha vieja', 60, 'abierta', null, 's', false, null, true, false, '{"fecha": "2026-01-02"}', 'd'),
      ('sin resolver par', 15, 'terminada', -24, 's', false, 2010, false, false, '{"color": "verde", "km": 50}', 'p'),
      ('sin resolver vieja', 70, 'terminada', -90, 's', false, null, true, false, '{}', 'd'),
      ('comprado par', 25, null, null, 'c', false, 2015, true, false, '{"color": "rojo", "km": 5}', 'l'),
      ('comprado viejo', 80, null, null, 'c', false, 1999, false, false, '{}', 'p'),
      ('no ganada par', 45, 'terminada', -48, 's', true, 2015, true, false, '{"color": "rojo"}', 'p'),
      ('sin fase par', 55, null, null, null, false, null, false, false, '{}', 'd'),
      ('sin fase con todo', 65, null, null, null, false, 2012, true, false, '{"color": "rojo", "km": 70}', 'l')
      ) t (nombre, min, estado, horas, fase, no, anio, con_c, pub, a, de) loop
    insert into public.vehiculos (origen_id, titulo, creado_por, lead_id, creado_en, fase_id, fase_desde, estado_subasta, subasta_en, subasta_fin_en, subasta_resultado,
                                  subasta_resuelta_en, anio, categoria_id, publicado_web, atributos)
    values (o, 'FO ' || r.nombre, case r.de when 'p' then p else d end, case r.de when 'l' then l1 end, ahora - make_interval(mins => r.min),
            case r.fase when 's' then f_sub when 'c' then f_comp end, case when r.fase is not null then ahora - make_interval(mins => r.min) end,
            r.estado::public.estado_subasta, ahora + make_interval(hours => r.horas), ahora + make_interval(hours => r.horas),
            case when r.no then 'no_ganada' end, case when r.no then ahora end, r.anio, case when r.con_c then c1 end, r.pub, r.a::jsonb)
    returning id into v_id;
    insert into fo_v (nombre, id) values (r.nombre, v_id);
  end loop;

  -- F1 y F2: cada condición que ordena, sola y combinada. `v_alcance` es lo que acota en los dos tramos; con «No ganadas» pedidas no va la de siempre.
  for c in select * from (values
      ('el año', del_2010),
      ('el año con búsqueda', busca || '[{"tipo": "columna_rango", "columna": "anio", "min": 2010, "max": 2014}]'::jsonb || siempre),
      ('la fase', jsonb_build_array(jsonb_build_object('tipo', 'columna_en', 'columna', 'fase_id', 'valores', jsonb_build_array(f_comp), 'incluirNulo', false)) || siempre),
      ('una fase o sin fase', jsonb_build_array(jsonb_build_object('tipo', 'columna_en', 'columna', 'fase_id', 'valores', jsonb_build_array(f_comp), 'incluirNulo', true)) || siempre),
      ('sin fase', '[{"tipo": "columna_en", "columna": "fase_id", "valores": [], "incluirNulo": true}]'::jsonb || siempre),
      ('la categoría', jsonb_build_array(jsonb_build_object('tipo', 'columna_en', 'columna', 'categoria_id', 'valores', jsonb_build_array(c1), 'incluirNulo', false)) || siempre),
      ('en vitrina', jsonb_build_array(jsonb_build_object('tipo', 'en_vitrina', 'valor', true, 'fases', jsonb_build_array(f_sub))) || siempre),
      ('fuera de la vitrina', jsonb_build_array(jsonb_build_object('tipo', 'en_vitrina', 'valor', false, 'fases', jsonb_build_array(f_sub))) || siempre),
      ('un atributo', siempre || '[{"tipo": "atributos_contienen", "alternativas": [{"color": "rojo"}, {"color": "verde"}]}]'::jsonb),
      ('un rango de número', '[{"tipo": "atributo_rango_numero", "clave": "km", "min": 10, "max": 70}]'::jsonb || siempre),
      ('un rango de fecha', '[{"tipo": "atributo_rango_texto", "clave": "fecha", "desde": "2026-02-01", "antesDe": null}]'::jsonb || siempre),
      ('un texto', '[{"tipo": "atributo_texto", "clave": "color", "texto": "r"}]'::jsonb || siempre),
      ('una ventana del cierre', jsonb_build_array(jsonb_build_object('tipo', 'cierre_entre', 'desde', to_jsonb(ahora), 'hasta', to_jsonb(ahora + interval '24 hours'))) || siempre),
      ('todas las vivas', '[{"tipo": "situacion_en", "situaciones": ["en_subasta"], "fases": [], "sinFase": false}]'::jsonb || siempre),
      ('sin resolver', '[{"tipo": "situacion_en", "situaciones": ["sin_resolver"], "fases": [], "sinFase": false}]'::jsonb || siempre),
      ('no ganadas', '[{"tipo": "situacion_en", "situaciones": ["no_ganada"], "fases": [], "sinFase": false}]'::jsonb),
      ('varias situaciones, una fase y sin fase', jsonb_build_array(jsonb_build_object('tipo', 'situacion_en', 'situaciones', '["en_subasta", "no_ganada"]'::jsonb,
         'fases', jsonb_build_array(f_comp), 'sinFase', true))),
      ('las vivas y el año', '[{"tipo": "situacion_en", "situaciones": ["en_subasta"], "fases": [], "sinFase": false}]'::jsonb || del_2010),
      ('una ventana y un atributo, con búsqueda', busca || jsonb_build_array(jsonb_build_object('tipo', 'cierre_entre', 'desde', to_jsonb(ahora), 'hasta', to_jsonb(ahora + interval '200 hours')),
         '{"tipo": "atributos_contienen", "alternativas": [{"color": "rojo"}]}'::jsonb) || siempre)) t (caso, filtros) loop
    v_alcance := (select coalesce(jsonb_agg(x), '[]') from jsonb_array_elements(c.filtros) x where x ->> 'tipo' in ('busqueda', 'situacion_fuera_de'));
    foreach v_quien in array array[d, p] loop
      foreach v_orden in array array['reciente', 'cierre'] loop
        v_todo := pg_temp.fo_recorrer(v_quien, o, v_alcance, v_orden, null);
        v_si := pg_temp.fo_recorrer(v_quien, o, c.filtros, v_orden, true);
        v_no := pg_temp.fo_recorrer(v_quien, o, c.filtros, v_orden, false);
        -- Cada tramo es el alcance, en su orden, con unos o con los otros: juntos son todos y ninguno está en los dos.
        if v_si is distinct from array(select x from unnest(v_todo) with ordinality u (x, k) where x = any (v_si) order by k)
           or v_no is distinct from array(select x from unnest(v_todo) with ordinality u (x, k) where x <> all (v_si) order by k) then
          raise exception 'F1 (%, %, %): % | % no parten %', c.caso, v_quien, v_orden, v_si, v_no, v_todo;
        end if;
        if v_quien = d and (cardinality(v_si) = 0 or cardinality(v_no) = 0) then raise exception 'F1 (%): el caso no discrimina: % | %', c.caso, v_si, v_no; end if;
        if v_si is distinct from pg_temp.fo_recorrer(v_quien, o, c.filtros, v_orden, null) then raise exception 'F3 (%, %): nulo no es lo mismo que verdadero', c.caso, v_orden; end if;
        if v_si is distinct from pg_temp.fo_recorrer(v_quien, o, c.filtros, v_orden, true, true) or v_no is distinct from pg_temp.fo_recorrer(v_quien, o, c.filtros, v_orden, false, true) then
          raise exception 'F2 (%, %, %): desde el final hacia atrás no da lo mismo', c.caso, v_quien, v_orden;
        end if;
      end loop;
    end loop;
  end loop;

  -- Lo que se espera, escrito: sin año se va al resto, cada tramo en su orden, y las no ganadas no están en ninguno de los dos.
  v_no := pg_temp.fo_recorrer(d, o, del_2010, 'cierre', false);
  if v_no is distinct from array['viva +2h', 'viva +100h par', 'viva sin fecha vieja', 'sin fase par', 'sin resolver vieja', 'comprado viejo'] then
    raise exception 'F1: el resto del año por el cierre es %', v_no;
  end if;
  -- La búsqueda quita en los dos: nadie sin «par» está en el resto.
  v_no := pg_temp.fo_recorrer(d, o, busca || del_2010, 'reciente', false);
  if v_no is distinct from array['viva +100h par', 'sin fase par'] then raise exception 'F1: con la búsqueda, el resto del año es %', v_no; end if;

  -- F3: el resto de ningún filtro que ordene es nada, también con la búsqueda y la de siempre.
  foreach v_orden in array array['reciente', 'cierre'] loop
    if pg_temp.fo_recorrer(d, o, '[]', v_orden, false) <> '{}' or pg_temp.fo_recorrer(d, o, busca || siempre, v_orden, false) <> '{}' then
      raise exception 'F3 (%): el resto de ningún filtro trae filas', v_orden;
    end if;
  end loop;

  -- F4: P fue por «propios» (R2 y R3) y ve sólo lo suyo en los dos tramos; Z, sin el permiso, nada.
  perform set_config('request.jwt.claim.sub', p::text, true), set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true);
  set local role authenticated;
  if not public.leads_cartera_corta() then reset role; raise exception 'F4: la cartera de P no es corta: no va por «propios»'; end if;
  reset role;
  v_si := pg_temp.fo_recorrer(p, o, del_2010, 'reciente', true);
  v_no := pg_temp.fo_recorrer(p, o, del_2010, 'reciente', false);
  if v_si is distinct from array['viva +30h par', 'sin resolver par', 'comprado par', 'viva +5h', 'viva sin fecha nueva par', 'sin fase con todo']
     or v_no is distinct from array['viva +2h', 'comprado viejo'] then
    raise exception 'F4: P ve % | %', v_si, v_no;
  end if;
  if pg_temp.fo_recorrer(z, o, del_2010, 'reciente', false) <> '{}' or pg_temp.fo_recorrer(z, o, del_2010, 'cierre', true) <> '{}' then
    raise exception 'F4: sin el permiso se ve algo';
  end if;
end $$;
rollback;
