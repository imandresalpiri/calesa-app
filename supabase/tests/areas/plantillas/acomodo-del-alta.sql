-- El acomodo de «Nuevo lead»: `alta_acomodo_guardar()` con `leads.configurar` (la forma por `_alta_acomodo_motivo()`: 22023 con hint
-- `acomodo`), su versión propia con quién y cuándo en el PT409, nulo como el de fábrica, el `check` de la tabla y lo que leen
-- `ajustes_leads_leer()` y `lead_alta_contexto()`. No depende de otro archivo (`SOLO=areas/plantillas/acomodo-del-alta.sql`); cada bloque arma
-- su terreno y lo revierte.

-- Ayudantes (prefijo aca_). La primera cuenta nace dueña: se crea primero la dueña (aca_duena) y las demás con un rol de a una concesión.
create or replace function pg_temp.aca_persona(p_nombre text, p_conc text[]) returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid; c text;
begin
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  update public.perfiles set nombre = p_nombre, invitacion_aceptada_en = now() where id = v_id;
  delete from public.usuarios_roles where usuario_id = v_id;
  insert into public.roles (clave, nombre) values ('aca_' || substr(v_id::text, 1, 8), 'ACA ' || substr(v_id::text, 1, 8)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  foreach c in array p_conc loop
    insert into public.roles_permisos (rol_id, permiso_clave, alcance) values (v_rol, split_part(c, ':', 1), split_part(c, ':', 2)::public.alcance_permiso);
  end loop;
  return v_id;
end $f$;

create or replace function pg_temp.aca_duena() returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid();
begin
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  return v_id;
end $f$;

-- Un SQL como esa persona: su jsonb, o {error, mensaje, hint} si falla.
create or replace function pg_temp.aca_corre(p_quien uuid, p_sql text) returns jsonb language plpgsql as $f$
declare v jsonb; v_e text; v_m text; v_h text;
begin
  perform set_config('request.jwt.claim.sub', p_quien::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_quien, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin
    execute p_sql into v;
  exception when others then
    get stacked diagnostics v_m = message_text, v_h = pg_exception_hint;
    v_e := sqlstate;
    reset role;
    return jsonb_build_object('error', v_e, 'mensaje', v_m, 'hint', v_h);
  end;
  reset role;
  return v;
end $f$;

create or replace function pg_temp.aca_version() returns timestamptz language sql as $f$
  select alta_acomodo_actualizado_en from public.ajustes_leads where id = 1
$f$;

-- Guardar como esa persona con una versión dada: la versión nueva como jsonb, o el error.
create or replace function pg_temp.aca_guardar(p_quien uuid, p_acomodo jsonb, p_version timestamptz) returns jsonb language sql as $f$
  select pg_temp.aca_corre(p_quien, format('select to_jsonb(public.alta_acomodo_guardar(%L::jsonb, %L::timestamptz))', p_acomodo, p_version))
$f$;

-- Un acomodo que sirve: Contacto a la izquierda y Clasificación a la derecha, con dos filas.
create or replace function pg_temp.aca_bueno() returns jsonb language sql as $f$
  select '{"version": 1, "tarjetas": [
    {"id": "contacto", "titulo": null, "nota": null, "columna": 1, "fila": 1, "ancho": 6, "alto": 1,
     "campos": [{"clave": "telefono_principal", "ancho": "entera"}, {"clave": "nombre", "ancho": "mitad"}]},
    {"id": "clasificacion", "titulo": "Cómo llegó", "nota": "", "columna": 7, "fila": 1, "ancho": 6, "alto": 2,
     "campos": [{"clave": "tipo", "ancho": "entera"}, {"clave": "origen", "ancho": "tercio"}]}]}'::jsonb
$f$;

-- El acomodo bueno con `p_cambio` aplicado en la ruta `p_ruta` (jsonb_set).
create or replace function pg_temp.aca_con(p_ruta text[], p_cambio jsonb) returns jsonb language sql as $f$
  select jsonb_set(pg_temp.aca_bueno(), p_ruta, p_cambio)
$f$;

-- Una persona nueva con `leads.configurar` y otra sin él (sólo gestiona los campos).
create or replace function pg_temp.aca_gala() returns uuid language sql as $f$
  select pg_temp.aca_persona('Gala Prueba', array['leads.configurar:todos'])
$f$;
create or replace function pg_temp.aca_cora() returns uuid language sql as $f$
  select pg_temp.aca_persona('Cora Prueba', array['leads.campos.gestionar:todos'])
$f$;

-- @test acomodo del alta: catálogo (definer, search_path vacío, ni anon ni PUBLIC, authenticated sí, una firma, en el aplicado_en del permiso; el motivo inmutable)
do $$
declare r record; v_fallas text := '';
begin
  for r in select p.proname, p.oid, p.prosecdef, p.proconfig, p.proacl, p.provolatile from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname in ('alta_acomodo_guardar', '_alta_acomodo_motivo') loop
    if r.proname = 'alta_acomodo_guardar' and not r.prosecdef then v_fallas := v_fallas || E'\n  guardar no es definer'; end if;
    if r.proname = '_alta_acomodo_motivo' and (r.prosecdef or r.provolatile <> 'i') then
      v_fallas := v_fallas || E'\n  el motivo no es inmutable o es definer';
    end if;
    if not ('search_path=""' = any (coalesce(r.proconfig, '{}'))) then v_fallas := v_fallas || E'\n  ' || r.proname || ' sin search_path vacío'; end if;
    if has_function_privilege('anon', r.oid, 'execute') then v_fallas := v_fallas || E'\n  anon ejecuta ' || r.proname; end if;
    if exists (select 1 from aclexplode(coalesce(r.proacl, acldefault('f', 10))) a where a.grantee = 0 and a.privilege_type = 'EXECUTE') then
      v_fallas := v_fallas || E'\n  PUBLIC ejecuta ' || r.proname;
    end if;
    if not has_function_privilege('authenticated', r.oid, 'execute') then v_fallas := v_fallas || E'\n  authenticated no llama ' || r.proname; end if;
  end loop;
  if (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname = 'public' and p.proname in ('alta_acomodo_guardar', '_alta_acomodo_motivo')) <> 2 then
    v_fallas := v_fallas || E'\n  una firma de más o de menos';
  end if;
  if not exists (select 1 from public.permisos where clave = 'leads.configurar' and aplicado_en like '%alta_acomodo_guardar%') then
    v_fallas := v_fallas || E'\n  leads.configurar no la nombra en aplicado_en';
  end if;
  if v_fallas <> '' then raise exception 'el acomodo del alta tiene un hueco:%', v_fallas; end if;
end $$;

-- @test acomodo del alta: de fábrica es nulo, y lead_alta_contexto lo trae nulo
begin;
select pg_temp.aca_duena();
do $$
declare ana uuid := pg_temp.aca_persona('Ana Prueba', array['leads.ver:propios', 'leads.crear:todos']); j jsonb;
begin
  if (select alta_acomodo from public.ajustes_leads where id = 1) is not null then raise exception 'de fábrica no es nulo'; end if;
  j := pg_temp.aca_corre(ana, 'select public.lead_alta_contexto()');
  if not j ? 'acomodo' or j -> 'acomodo' <> 'null'::jsonb then raise exception 'el contexto sin acomodo: %', j -> 'acomodo'; end if;
end $$;
rollback;

-- @test acomodo del alta: sin leads.configurar, 42501 (también con una versión vieja), y no cambia nada
begin;
select pg_temp.aca_duena();
do $$
declare cora uuid := pg_temp.aca_cora(); v timestamptz := pg_temp.aca_version(); r jsonb;
begin
  r := pg_temp.aca_guardar(cora, pg_temp.aca_bueno(), v);
  if r ->> 'error' is distinct from '42501' then raise exception 'sin permiso, con la versión vigente: %', r; end if;
  r := pg_temp.aca_guardar(cora, pg_temp.aca_bueno(), v - interval '1 day');
  if r ->> 'error' is distinct from '42501' then raise exception 'sin permiso, con una versión vieja: %', r; end if;
  if (select alta_acomodo from public.ajustes_leads where id = 1) is not null or pg_temp.aca_version() <> v then
    raise exception 'sin permiso cambió algo';
  end if;
end $$;
rollback;

-- @test acomodo del alta: guardar y leer (ajustes_leads_leer y lead_alta_contexto devuelven lo guardado, con sus claves exactas)
begin;
select pg_temp.aca_duena();
do $$
declare
  gala uuid := pg_temp.aca_gala();
  ana uuid := pg_temp.aca_persona('Ana Prueba', array['leads.ver:propios', 'leads.crear:todos']);
  r jsonb; j jsonb;
begin
  r := pg_temp.aca_guardar(gala, pg_temp.aca_bueno(), pg_temp.aca_version());
  if r ? 'error' then raise exception 'guardar: %', r; end if;
  j := pg_temp.aca_corre(ana, 'select public.ajustes_leads_leer()');
  if (select array_agg(k order by k) from jsonb_object_keys(j -> 'acomodo') k) <> array['actualizado_en', 'valor']
     or j #> '{acomodo,valor}' <> pg_temp.aca_bueno()
     or (j #>> '{acomodo,actualizado_en}')::timestamptz <> pg_temp.aca_version()
     or jsonb_path_query_first(j, '$.acomodo.valor.tarjetas[1].campos[1].ancho') <> '"tercio"'::jsonb then
    raise exception 'ajustes_leads_leer: %', j -> 'acomodo';
  end if;
  j := pg_temp.aca_corre(ana, 'select public.lead_alta_contexto()');
  if j -> 'acomodo' <> pg_temp.aca_bueno()
     or jsonb_path_query_first(j, '$.acomodo.tarjetas[0].columna') <> '1'::jsonb then
    raise exception 'lead_alta_contexto: %', j -> 'acomodo';
  end if;
end $$;
rollback;

-- @test acomodo del alta: el lado de una tarjeta, de sus campos y de uno se guarda y se lee igual
begin;
select pg_temp.aca_duena();
do $$
declare
  gala uuid := pg_temp.aca_gala();
  ana uuid := pg_temp.aca_persona('Ana Prueba', array['leads.ver:propios', 'leads.crear:todos']);
  v jsonb := jsonb_set(jsonb_set(pg_temp.aca_con('{tarjetas,1,alineacion}', '"abajo"'), '{tarjetas,1,alineacion_campos}', '"abajo"'),
                       '{tarjetas,1,campos,0,alineacion}', '"arriba"');
  r jsonb; j jsonb;
begin
  r := pg_temp.aca_guardar(gala, v, pg_temp.aca_version());
  if r ? 'error' then raise exception 'guardar: %', r; end if;
  j := pg_temp.aca_corre(ana, 'select public.ajustes_leads_leer()') #> '{acomodo,valor}';
  if j is distinct from v
     or jsonb_path_query_first(j, '$.tarjetas[1].alineacion') is distinct from '"abajo"'::jsonb
     or jsonb_path_query_first(j, '$.tarjetas[1].alineacion_campos') is distinct from '"abajo"'::jsonb
     or jsonb_path_query_first(j, '$.tarjetas[1].campos[0].alineacion') is distinct from '"arriba"'::jsonb
     or (j #> '{tarjetas,0}') ? 'alineacion' then
    raise exception 'ajustes_leads_leer: %', j;
  end if;
  j := pg_temp.aca_corre(ana, 'select public.lead_alta_contexto()') -> 'acomodo';
  if j is distinct from v then raise exception 'lead_alta_contexto: %', j; end if;
end $$;
rollback;

-- @test acomodo del alta: la versión (vieja = PT409 con quién y cuándo; otra ventana; nula; sin cambios no la mueve; nulo restablece y la mueve)
begin;
select pg_temp.aca_duena();
do $$
declare
  gala uuid := pg_temp.aca_gala(); rosa uuid := pg_temp.aca_gala(); v timestamptz := pg_temp.aca_version(); v2 timestamptz; v3 timestamptz;
  r jsonb; antes record;
begin
  select embudo_actualizado_en, portal_actualizado_en, telefonos_actualizado_en, datos_principales_actualizado_en, alta_actualizado_en
    into antes from public.ajustes_leads where id = 1;
  update public.perfiles set nombre = 'Rosa Prueba' where id = rosa;
  -- Sin versión: el mensaje de siempre (P0001).
  r := pg_temp.aca_guardar(gala, pg_temp.aca_bueno(), null);
  if r ->> 'error' is distinct from 'P0001' then raise exception 'versión nula: %', r; end if;
  -- Gala guarda: la versión avanza y queda a su nombre.
  r := pg_temp.aca_guardar(gala, pg_temp.aca_bueno(), v);
  v2 := (r #>> '{}')::timestamptz;
  if v2 is null or v2 <= v then raise exception 'la versión no avanzó: %', r; end if;
  if (select alta_acomodo_actualizado_por from public.ajustes_leads where id = 1) is distinct from gala then
    raise exception 'no quedó a nombre de Gala';
  end if;
  -- Lo mismo otra vez: la misma versión.
  r := pg_temp.aca_guardar(gala, pg_temp.aca_bueno(), v2);
  if (r #>> '{}')::timestamptz is distinct from v2 then raise exception 'sin cambios movió la versión: %', r; end if;
  -- Rosa con la versión vieja: PT409 que nombra a Gala.
  r := pg_temp.aca_guardar(rosa, null, v);
  if r ->> 'error' is distinct from 'PT409' or position('Gala Prueba cambió el acomodo del formulario de alta' in r ->> 'mensaje') <> 1 then
    raise exception 'versión vieja de otra persona: %', r;
  end if;
  -- Gala con la versión vieja (otra ventana): «Cambiaste…».
  r := pg_temp.aca_guardar(gala, null, v2 - interval '1 microsecond');
  if r ->> 'error' is distinct from 'PT409' or position('Cambiaste el acomodo del formulario de alta' in r ->> 'mensaje') <> 1
     or position('desde otra ventana. Recarga para seguir desde ahí.' in r ->> 'mensaje') = 0 then
    raise exception 'versión vieja propia: %', r;
  end if;
  -- Restablecer (nulo, también el null de JSON): vuelve al de fábrica y mueve la versión.
  r := pg_temp.aca_guardar(gala, 'null'::jsonb, v2);
  v3 := (r #>> '{}')::timestamptz;
  if v3 is null or v3 <= v2 or (select alta_acomodo from public.ajustes_leads where id = 1) is not null then
    raise exception 'restablecer: %', r;
  end if;
  r := pg_temp.aca_corre(gala, format('select to_jsonb(public.alta_acomodo_guardar(null, %L::timestamptz))', v3));
  if (r #>> '{}')::timestamptz is distinct from v3 then raise exception 'restablecer dos veces movió la versión: %', r; end if;
  -- Las otras versiones no se tocan.
  if (select embudo_actualizado_en is distinct from antes.embudo_actualizado_en
             or portal_actualizado_en is distinct from antes.portal_actualizado_en
             or telefonos_actualizado_en is distinct from antes.telefonos_actualizado_en
             or datos_principales_actualizado_en is distinct from antes.datos_principales_actualizado_en
             or alta_actualizado_en is distinct from antes.alta_actualizado_en
        from public.ajustes_leads where id = 1) then
    raise exception 'movió otra versión';
  end if;
end $$;
rollback;

-- @test acomodo del alta: la forma (cada motivo, 22023 con hint acomodo, y no cambia nada)
begin;
select pg_temp.aca_duena();
do $$
declare
  gala uuid := pg_temp.aca_gala(); v timestamptz := pg_temp.aca_version(); r jsonb; c record;
  v_veintiuna jsonb := (select jsonb_build_object('version', 1, 'tarjetas', jsonb_agg(jsonb_build_object(
      'id', 't-' || n, 'titulo', null, 'nota', null, 'columna', 1, 'fila', n, 'ancho', 12, 'alto', 1,
      'campos', case n when 1 then '[{"clave": "telefono_principal", "ancho": "entera"}, {"clave": "nombre", "ancho": "entera"}]'::jsonb
                       else '[]'::jsonb end)))
    from generate_series(1, 21) n);
  -- Con todo lo válido no se llega a 32 KB: el tope frena lo que no es un acomodo (una clave de más con mucho texto).
  v_grande jsonb := pg_temp.aca_con('{relleno}', to_jsonb(repeat('x', 33000)));
begin
  for c in select * from (values
      ('sin teléfono', pg_temp.aca_con('{tarjetas,0,campos}', '[{"clave": "nombre", "ancho": "entera"}]'),
       'Nombre y teléfono tienen que estar en el formulario.'),
      ('sin nombre', pg_temp.aca_con('{tarjetas,0,campos}', '[{"clave": "telefono_principal", "ancho": "entera"}]'),
       'Nombre y teléfono tienen que estar en el formulario.'),
      ('se pisan', pg_temp.aca_con('{tarjetas,1,columna}', '6'), 'Dos tarjetas se pisan: «contacto» y «Cómo llegó».'),
      ('se sale', jsonb_set(pg_temp.aca_con('{tarjetas,1,columna}', '10'), '{tarjetas,1,ancho}', '4'),
       '«Cómo llegó» se sale de las 12 columnas.'),
      ('repetida', pg_temp.aca_con('{tarjetas,1,campos,1,clave}', '"nombre"'), 'El campo «nombre» está dos veces en el formulario.'),
      ('versión 2', pg_temp.aca_con('{version}', '2'), 'Este acomodo no tiene una forma que se conozca: recarga la página.'),
      ('21 tarjetas', v_veintiuna, 'Hasta 20 tarjetas.'),
      ('ancho de campo', pg_temp.aca_con('{tarjetas,0,campos,0,ancho}', '"doble"'),
       'Un campo de «contacto» no tiene una clave o un ancho válidos.'),
      ('más de 32 KB', v_grande, 'El acomodo pasa de 32 KB: quita tarjetas o acorta sus textos.'),
      ('sin tarjetas', pg_temp.aca_con('{tarjetas}', '[]'), 'El formulario necesita al menos una tarjeta.'),
      ('id repetido', pg_temp.aca_con('{tarjetas,1,id}', '"contacto"'), 'Dos tarjetas tienen el mismo id: «contacto».'),
      ('título largo', pg_temp.aca_con('{tarjetas,1,titulo}', to_jsonb(repeat('a', 61))),
       'El título de «clasificacion» tiene de 1 a 60 letras, sin espacios en los bordes.'),
      ('título con blancos', pg_temp.aca_con('{tarjetas,1,titulo}', '" Cómo"'),
       'El título de «clasificacion» tiene de 1 a 60 letras, sin espacios en los bordes.'),
      ('nota larga', pg_temp.aca_con('{tarjetas,1,nota}', to_jsonb(repeat('a', 121))), 'La descripción de «Cómo llegó» tiene hasta 120 letras.'),
      ('alto 7', pg_temp.aca_con('{tarjetas,1,alto}', '7'),
       'El lugar de «Cómo llegó» va de la columna 1 a la 12, de la fila 1 a la 200, con hasta 6 filas de alto.'),
      ('columna decimal', pg_temp.aca_con('{tarjetas,1,columna}', '7.5'), 'El lugar de «Cómo llegó» no se puede leer.'),
      ('lado de la tarjeta', pg_temp.aca_con('{tarjetas,1,alineacion}', '"medio"'), '«Cómo llegó» va arriba o abajo: elige una de las dos.'),
      ('lado de sus campos', pg_temp.aca_con('{tarjetas,1,alineacion_campos}', '"medio"'),
       'Los campos de «Cómo llegó» van arriba o abajo: elige una de las dos.'),
      ('lado del campo', pg_temp.aca_con('{tarjetas,0,campos,1,alineacion}', '"medio"'),
       'El campo «nombre» va arriba o abajo: elige una de las dos.'),
      ('lado nulo', pg_temp.aca_con('{tarjetas,0,campos,1,alineacion}', 'null'),
       'El campo «nombre» va arriba o abajo: elige una de las dos.')
    ) t(caso, acomodo, mensaje)
  loop
    r := pg_temp.aca_guardar(gala, c.acomodo, v);
    if r ->> 'error' is distinct from '22023' or r ->> 'hint' is distinct from 'acomodo' or r ->> 'mensaje' is distinct from c.mensaje then
      raise exception '%: %', c.caso, r;
    end if;
  end loop;
  -- El de 32 KB pasa del tope de verdad.
  if octet_length(v_grande::text) <= 32768 then raise exception 'el grande no pasa de 32 KB: %', octet_length(v_grande::text); end if;
  if (select alta_acomodo from public.ajustes_leads where id = 1) is not null or pg_temp.aca_version() <> v then
    raise exception 'un rechazo cambió algo';
  end if;
end $$;
rollback;

-- @test acomodo del alta: nadie lo escribe directo (sin grant de update; y el check frena uno que no sirve)
begin;
select pg_temp.aca_duena();
do $$
declare gala uuid := pg_temp.aca_gala(); r jsonb; v_codigo text := 'sin error';
begin
  r := pg_temp.aca_corre(gala, format('update public.ajustes_leads set alta_acomodo = %L::jsonb where id = 1 returning to_jsonb(id)', pg_temp.aca_bueno()));
  if r ->> 'error' is distinct from '42501' then raise exception 'update directo: %', r; end if;
  begin
    update public.ajustes_leads set alta_acomodo = pg_temp.aca_con('{tarjetas,1,columna}', '6') where id = 1;
  exception when others then v_codigo := sqlstate;
  end;
  if v_codigo <> '23514' then raise exception 'uno que se pisa dio %', v_codigo; end if;
  update public.ajustes_leads set alta_acomodo = pg_temp.aca_bueno() where id = 1;
end $$;
rollback;

-- @test acomodo del alta: telefonos_extra es una clave reservada (ningún campo configurable se llama como un control fijo)
do $$
begin
  if not public._lead_clave_reservada('telefonos_extra') or not public._lead_clave_reservada('telefono_principal')
     or public._lead_clave_reservada('c_color') then
    raise exception 'las claves reservadas no incluyen telefonos_extra';
  end if;
end $$;
