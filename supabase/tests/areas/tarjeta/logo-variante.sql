-- La variante del logo de una celda de la tarjeta (glosario «Variante del logo», docs/COTIZADOR.md › «Plantilla de tarjeta (PDF)»): la base valida sólo su forma
-- (el juego entero va en plantilla-validar.sql, T1), `logo_variante_usos()` cuenta las tarjetas que la eligen, la huella de la imagen se mueve con las variantes y
-- quitar una no toca las plantillas.
-- No depende de otro archivo (`SOLO=areas/tarjeta/logo-variante.sql`): la fórmula es una copia de la v1 sembrada de subasta_usa en un origen propio. Cada bloque
-- abre su transacción y la revierte.
--
-- Qué asegura:
--   LV1. Guardar el borrador y publicar aceptan una celda con la variante de un id que no existe: sólo se valida la forma (se dibuja el Principal y el editor avisa).
--   LV2. `logo_variante_usos(id)` cuenta las fórmulas del origen distintas con la variante en su plantilla publicada o en borrador: 1 con las dos de la misma, 2 con
--        dos fórmulas, 0 con sólo una archivada; `ventanas_de_camara` no cambia.
--   LV3. La huella de la imagen cambia al quitar una fila de `logos_empresa` y no cambia sin tocar nada.
--   LV4. `logo_variante_quitar()` no modifica la definición de ninguna plantilla.

-- Una persona activa con un rol propio y estas concesiones (alcance «todos», todos los orígenes).
create or replace function pg_temp.lg_persona(p_concesiones text[]) returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid; c text;
begin
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  update public.perfiles set invitacion_aceptada_en = now() where id = v_id;
  insert into public.roles (clave, nombre) values ('lg_' || substr(v_id::text, 1, 8), 'LG ' || substr(v_id::text, 1, 8)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  foreach c in array p_concesiones loop
    insert into public.roles_permisos (rol_id, permiso_clave, alcance) values (v_rol, c, 'todos');
  end loop;
  return v_id;
end $f$;

-- Corre un SQL como esa persona (authenticated): {ok: su resultado como jsonb}, o {error, mensaje, detail, hint} si falla.
create or replace function pg_temp.lg_corre(p_quien uuid, p_sql text) returns jsonb language plpgsql as $f$
declare v jsonb; v_e text; v_m text; v_d text; v_h text;
begin
  perform set_config('request.jwt.claim.sub', p_quien::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_quien, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin
    execute p_sql into v;
  exception when others then
    get stacked diagnostics v_m = message_text, v_d = pg_exception_detail, v_h = pg_exception_hint;
    v_e := sqlstate;
    reset role;
    return jsonb_build_object('error', v_e, 'mensaje', v_m, 'detail', v_d, 'hint', v_h);
  end;
  reset role;
  return jsonb_build_object('ok', v);
end $f$;

-- Un origen propio con la v1 sembrada de subasta_usa publicada: {o, f}.
create or replace function pg_temp.lg_origen(p_clave text) returns jsonb language plpgsql as $f$
declare o uuid; f uuid;
begin
  insert into public.origenes (clave, nombre) values (p_clave, 'LG ' || p_clave) returning id into o;
  insert into public.formulas (origen_id, version, estado, definicion, params, diseno, visibilidad, publicado_en)
  select o, 1, 'publicada', x.definicion, x.params, x.diseno, x.visibilidad, now()
    from public.formulas x join public.origenes s on s.id = x.origen_id
   where s.clave = 'subasta_usa' and x.version = 1
  returning id into f;
  if f is null then raise exception 'no está la v1 de subasta_usa'; end if;
  return jsonb_build_object('o', o, 'f', f);
end $f$;

-- Una cuadrícula de una celda: el logo, con la variante si se da.
create or replace function pg_temp.lg_cuadricula(p_variante text default null) returns jsonb language sql as $f$
  select jsonb_build_object('forma', 2,
    'columnas', jsonb_build_array(jsonb_build_object('id', 'k1', 'ancho', 120)),
    'filas', jsonb_build_array(jsonb_build_object('id', 'f1', 'alto', 40, 'ocultar_si', 'nunca')),
    'celdas', jsonb_build_array(jsonb_build_object('id', 'logo', 'fila', 'f1', 'columna', 'k1', 'contenido',
      case when p_variante is null then jsonb_build_object('tipo', 'logo') else jsonb_build_object('tipo', 'logo', 'variante', p_variante) end)))
$f$;

-- La actualizado_en del borrador de la plantilla del origen.
create or replace function pg_temp.lg_borrador(o uuid) returns timestamptz language sql as $f$
  select actualizado_en from public.plantillas_tarjeta where origen_id = o and estado = 'borrador'
$f$;

-- Una variante en `logos_empresa`, con una ruta propia de su número.
create or replace function pg_temp.lg_variante(p_n int) returns uuid language sql as $f$
  insert into public.logos_empresa (id, nombre, ruta, tipo, ancho, alto, orden)
  values (gen_random_uuid(), 'LG ' || p_n, 'logos/' || lpad(to_hex(p_n), 64, '0') || '.png', 'png', 100, 50, 100 + p_n)
  returning id;
$f$;

-- Lo que dice `logo_variante_usos()` como quien gestiona la empresa.
create or replace function pg_temp.lg_usos(p_quien uuid, p_id text) returns jsonb language sql as $f$
  select pg_temp.lg_corre(p_quien, format('select public.logo_variante_usos(%L)', p_id)) -> 'ok'
$f$;

-- @test logo-variante LV1: guardar y publicar aceptan la variante de un id que no existe (sólo la forma)
begin;
do $$
declare quien uuid; e jsonb; o uuid; r jsonb; v_id text := gen_random_uuid()::text;
begin
  if exists (select 1 from public.logos_empresa where id = v_id::uuid) then raise exception 'el id al azar existe'; end if;
  quien := pg_temp.lg_persona(array['cotizaciones.ver', 'cotizaciones.configurar']);
  e := pg_temp.lg_origen('lg_lv1');
  o := (e ->> 'o')::uuid;
  r := pg_temp.lg_corre(quien, format('select to_jsonb(public.plantilla_guardar_borrador(%L, null::timestamptz, %L))', o, pg_temp.lg_cuadricula(v_id)));
  if r ? 'error' then raise exception 'no guarda la variante que no existe: %', r; end if;
  r := pg_temp.lg_corre(quien, format('select to_jsonb(public.plantilla_publicar(%L, %L::timestamptz, %L))', o, pg_temp.lg_borrador(o), 'con variante'));
  if r ? 'error' then raise exception 'no publica la variante que no existe: %', r; end if;
  if jsonb_path_query_first((select definicion from public.plantillas_tarjeta where origen_id = o and estado = 'publicada'), '$.celdas[0].contenido.variante')
     is distinct from to_jsonb(v_id) then
    raise exception 'la publicada no conserva la variante';
  end if;
end $$;
rollback;

-- @test logo-variante LV2: logo_variante_usos cuenta las fórmulas del origen con la variante (publicada o borrador), no las archivadas
begin;
do $$
declare quien uuid; e jsonb; o uuid; d1 uuid; d2 uuid; d3 uuid; v uuid; r jsonb;
begin
  quien := pg_temp.lg_persona(array['empresa.ajustes.gestionar']);
  e := pg_temp.lg_origen('lg_lv2');
  o := (e ->> 'o')::uuid;
  v := pg_temp.lg_variante(1);
  insert into public.preferencias_usuario (usuario_id, clave, valor) values (quien, 'live.ventana', jsonb_build_object('logo', v));
  insert into public.formulas_del_origen (origen_id, nombre) values (o, 'LG uno') returning id into d1;
  insert into public.formulas_del_origen (origen_id, nombre) values (o, 'LG dos') returning id into d2;

  -- Sólo una archivada: 0.
  insert into public.plantillas_tarjeta (origen_id, formula_del_origen_id, version, estado, definicion)
  values (o, d1, 1, 'archivada', pg_temp.lg_cuadricula(v::text));
  r := pg_temp.lg_usos(quien, v::text);
  if jsonb_path_query_first(r, '$.tarjetas') is distinct from '0'::jsonb then raise exception 'una archivada cuenta: %', r; end if;
  if jsonb_path_query_first(r, '$.ventanas_de_camara') is distinct from '1'::jsonb then raise exception 'las ventanas no son 1: %', r; end if;

  -- La publicada y el borrador de la misma fórmula: 1.
  insert into public.plantillas_tarjeta (origen_id, formula_del_origen_id, version, estado, definicion)
  values (o, d1, 2, 'publicada', pg_temp.lg_cuadricula(v::text)),
         (o, d1, null, 'borrador', pg_temp.lg_cuadricula(v::text));
  r := pg_temp.lg_usos(quien, v::text);
  if jsonb_path_query_first(r, '$.tarjetas') is distinct from '1'::jsonb then raise exception 'publicada y borrador de una fórmula no son 1: %', r; end if;

  -- Otra fórmula, con la variante sólo en el borrador: 2. Una tercera con la oscura no suma.
  insert into public.plantillas_tarjeta (origen_id, formula_del_origen_id, version, estado, definicion)
  values (o, d2, null, 'borrador', pg_temp.lg_cuadricula(v::text));
  insert into public.formulas_del_origen (origen_id, nombre) values (o, 'LG tres') returning id into d3;
  insert into public.plantillas_tarjeta (origen_id, formula_del_origen_id, version, estado, definicion)
  values (o, d3, null, 'borrador', pg_temp.lg_cuadricula('oscuro'));
  r := pg_temp.lg_usos(quien, v::text);
  if jsonb_path_query_first(r, '$.tarjetas') is distinct from '2'::jsonb then raise exception 'dos fórmulas no son 2: %', r; end if;
  if jsonb_path_query_first(r, '$.ventanas_de_camara') is distinct from '1'::jsonb then raise exception 'las ventanas cambiaron: %', r; end if;
  if (select array_agg(k order by k) from jsonb_object_keys(r) k) is distinct from array['menu_lateral', 'tarjetas', 'ventanas_de_camara'] then
    raise exception 'las claves no son menu_lateral, tarjetas y ventanas_de_camara: %', r;
  end if;
  -- La oscura se cuenta por su clave: sólo la tercera.
  if jsonb_path_query_first(pg_temp.lg_usos(quien, 'oscuro'), '$.tarjetas') is distinct from '1'::jsonb then raise exception 'la oscura no es 1'; end if;
end $$;
rollback;

-- @test logo-variante LV3: la huella de la imagen cambia al quitar una variante y no cambia sin tocar nada
begin;
do $$
declare duena uuid; e jsonb; c uuid; v uuid; v_antes text;
begin
  duena := pg_temp.lg_persona(array['cotizaciones.ver']);
  e := pg_temp.lg_origen('lg_lv3');
  insert into public.cotizaciones (origen_id, creado_por, formula_id, valores, fuentes, tipos_cambio, totales, total_base)
  values ((e ->> 'o')::uuid, duena, (e ->> 'f')::uuid, '{}', '{}', '{}', '{"usd": 10}', 10)
  returning id into c;
  v := pg_temp.lg_variante(3);
  v_antes := pg_temp.lg_corre(duena, format('select to_jsonb(public.cotizacion_imagen_huella(%L))', c)) ->> 'ok';
  if v_antes is null then raise exception 'no hay huella'; end if;
  if pg_temp.lg_corre(duena, format('select to_jsonb(public.cotizacion_imagen_huella(%L))', c)) ->> 'ok' <> v_antes then
    raise exception 'la huella cambió sin tocar nada';
  end if;
  delete from public.logos_empresa where id = v;
  if pg_temp.lg_corre(duena, format('select to_jsonb(public.cotizacion_imagen_huella(%L))', c)) ->> 'ok' = v_antes then
    raise exception 'quitar una variante no movió la huella';
  end if;
end $$;
rollback;

-- @test logo-variante LV4: quitar una variante no toca la definición de ninguna plantilla
begin;
do $$
declare quien uuid; e jsonb; o uuid; d uuid; v uuid; v_ver timestamptz; v_antes jsonb;
begin
  quien := pg_temp.lg_persona(array['empresa.ajustes.gestionar']);
  e := pg_temp.lg_origen('lg_lv4');
  o := (e ->> 'o')::uuid;
  v := pg_temp.lg_variante(4);
  select actualizado_en into v_ver from public.logos_empresa where id = v;
  insert into public.formulas_del_origen (origen_id, nombre) values (o, 'LG cuatro') returning id into d;
  insert into public.plantillas_tarjeta (origen_id, formula_del_origen_id, version, estado, definicion)
  values (o, d, 1, 'publicada', pg_temp.lg_cuadricula(v::text)),
         (o, d, null, 'borrador', pg_temp.lg_cuadricula(v::text));
  select jsonb_agg(definicion order by estado) into v_antes from public.plantillas_tarjeta where formula_del_origen_id = d;
  if pg_temp.lg_corre(quien, format('select public.logo_variante_quitar(%L, %L)', v, v_ver)) ? 'error' then raise exception 'no quitó la variante'; end if;
  if exists (select 1 from public.logos_empresa where id = v) then raise exception 'la variante sigue'; end if;
  if (select jsonb_agg(definicion order by estado) from public.plantillas_tarjeta where formula_del_origen_id = d) is distinct from v_antes then
    raise exception 'quitar la variante tocó las plantillas';
  end if;
end $$;
rollback;
