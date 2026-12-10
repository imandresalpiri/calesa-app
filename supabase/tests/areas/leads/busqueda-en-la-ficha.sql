-- La búsqueda en un bloque de la ficha del lead (`docs/GLOSARIO.md` › «Búsqueda en un bloque»): el `p_texto` de las lecturas de cada bloque.
-- No depende de otro archivo (`SOLO=areas/leads/busqueda-en-la-ficha.sql`).
--
-- Qué asegura:
--   BF1. `_patron_de_la_ficha()`: nulo con menos de 2 caracteres; sin tildes ni mayúsculas; `\ % _` escapados; a lo sumo 60 caracteres.
--   BF2. Seguimientos: el público de otra persona se encuentra por título, por nota con tilde («nandu» → «Ñandú») y por nombre del tipo.
--   BF3. Seguimientos: el privado de otra persona no se encuentra ni con su texto exacto (ni la página ni `hay_mas` lo insinúan); el propio sí.
--   BF4. Seguimientos: con 1 carácter, la lectura es la de siempre; el cursor sigue valiendo con texto.
--   BF5. Recordatorios: por título, sólo los propios; el de otra persona no se encuentra.

create or replace function pg_temp.bf_persona(p_claves text[], p_alcance text default 'propios') returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid; c text;
begin
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  insert into public.roles (clave, nombre) values ('bf_' || substr(v_id::text, 1, 8), 'BF ' || substr(v_id::text, 1, 8)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  foreach c in array p_claves loop
    insert into public.roles_permisos (rol_id, permiso_clave, alcance) values (v_rol, c, p_alcance::public.alcance_permiso);
  end loop;
  return v_id;
end $f$;

create or replace function pg_temp.bf_como(p_id uuid) returns void language plpgsql as $f$
begin
  perform set_config('request.jwt.claim.sub', p_id::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
end $f$;

-- Los títulos que devuelve una página, en su orden.
create or replace function pg_temp.bf_titulos(p jsonb, p_clave text) returns text[] language sql as $f$
  select coalesce(array_agg(x ->> 'titulo' order by o), '{}') from jsonb_array_elements(p -> p_clave) with ordinality as e(x, o)
$f$;

-- @test _patron_de_la_ficha: el mínimo, las tildes, el escape y el largo (BF1)
begin;
do $$
begin
  if public._patron_de_la_ficha(null) is not null or public._patron_de_la_ficha(' a ') is not null or public._patron_de_la_ficha('  ') is not null then
    raise exception 'BF1: con menos de 2 caracteres debía dar nulo';
  end if;
  if public._patron_de_la_ficha('  Ñandú ') <> '%nandu%' then raise exception 'BF1: sin tildes ni mayúsculas: %', public._patron_de_la_ficha('  Ñandú '); end if;
  if public._patron_de_la_ficha('10%_a\b') <> '%10\%\_a\\b%' then raise exception 'BF1: escape: %', public._patron_de_la_ficha('10%_a\b'); end if;
  if char_length(public._patron_de_la_ficha(repeat('x', 80))) <> 62 then raise exception 'BF1: a lo sumo 60 caracteres'; end if;
  if public._patron_de_la_ficha(repeat('x', 59) || ' y') <> '%' || repeat('x', 59) || '%' then
    raise exception 'BF1: lo cortado no termina en blanco: %', public._patron_de_la_ficha(repeat('x', 59) || ' y');
  end if;
  -- `like` con el patrón: un `%` escrito es un `%`, no un comodín.
  if '10 por ciento' like public._patron_de_la_ficha('10%') then raise exception 'BF1: el %% escrito actuó de comodín'; end if;
  if not public._sin_tildes('Subió 10% el flete') like public._patron_de_la_ficha('10%') then
    raise exception 'BF1: el %% escrito no se encontró';
  end if;
end $$;
rollback;

-- @test seguimientos: título, nota con tilde y tipo; el privado ajeno no aparece ni se insinúa; 1 carácter y cursor (BF2 a BF4)
begin;
do $$
declare
  duena uuid; a uuid; b uuid; v_lead uuid := gen_random_uuid();
  v_tipo uuid := (select id from public.tipos_seguimiento order by orden, id limit 1);
  v_tipo_raro uuid;
  p jsonb; v_titulos text[];
begin
  duena := pg_temp.bf_persona(array['leads.ver']);   -- con `SOLO=`, la primera cuenta nace dueña
  a := pg_temp.bf_persona(array['leads.ver', 'leads.crear', 'leads.editar'], 'todos');
  b := pg_temp.bf_persona(array['leads.ver', 'leads.crear', 'leads.editar'], 'todos');
  insert into public.tipos_seguimiento (clave, nombre, orden) values ('bf_tasacion', 'BF Tasación en sitio', 900) returning id into v_tipo_raro;
  perform pg_temp.bf_como(a);
  set local role authenticated;
  perform public.crear_lead(v_lead, jsonb_build_object('nombre', 'BF Lucía Buscada', 'telefono_principal', '72841101',
    'origen_lead_id', (select id from public.origenes_lead where clave = 'web')));
  reset role;
  insert into public.seguimientos (lead_id, usuario_id, tipo_id, titulo, detalle_texto, visibilidad, ocurrido_en) values
    (v_lead, a, v_tipo, 'BF llamada de presentación', 'Quiere un ñandú de peluche', 'publico', now() - interval '6 days'),
    (v_lead, a, v_tipo_raro, 'BF visita', null, 'publico', now() - interval '5 days'),
    (v_lead, a, v_tipo, 'BF Secreto de A', 'nota secreta de a', 'privado', now() - interval '4 days'),
    (v_lead, b, v_tipo, 'BF Mío de B', 'secreto de b', 'privado', now() - interval '3 days'),
    (v_lead, a, v_tipo, 'BF otro público', null, 'publico', now() - interval '2 days');

  perform pg_temp.bf_como(b); set local role authenticated;
  -- BF2: por título, por nota sin tilde y por nombre del tipo, ajenos y públicos.
  v_titulos := pg_temp.bf_titulos(public.lead_seguimientos(v_lead, null, null, 20, 'PRESENTACION'), 'seguimientos');
  if v_titulos <> array['BF llamada de presentación'] then raise exception 'BF2: por título: %', v_titulos; end if;
  v_titulos := pg_temp.bf_titulos(public.lead_seguimientos(v_lead, null, null, 20, 'nandu'), 'seguimientos');
  if v_titulos <> array['BF llamada de presentación'] then raise exception 'BF2: por nota con tilde: %', v_titulos; end if;
  v_titulos := pg_temp.bf_titulos(public.lead_seguimientos(v_lead, null, null, 20, 'tasacion'), 'seguimientos');
  if v_titulos <> array['BF visita'] then raise exception 'BF2: por tipo: %', v_titulos; end if;
  -- BF3: el privado de A no aparece para B, ni por título ni por nota exactos, ni como «hay más».
  p := public.lead_seguimientos(v_lead, null, null, 20, 'BF Secreto de A');
  if jsonb_array_length(p -> 'seguimientos') <> 0 or (p -> 'hay_mas')::boolean then raise exception 'BF3: el privado ajeno se encontró: %', p; end if;
  p := public.lead_seguimientos(v_lead, null, null, 20, 'secreta');
  if jsonb_array_length(p -> 'seguimientos') <> 0 then raise exception 'BF3: la nota privada ajena se encontró: %', p; end if;
  -- «secreto» está en lo de B (suyo) y en el título de A (ajeno): sólo llega lo de B.
  p := public.lead_seguimientos(v_lead, null, null, 1, 'secreto');
  v_titulos := pg_temp.bf_titulos(p, 'seguimientos');
  if v_titulos <> array['BF Mío de B'] or (p -> 'hay_mas')::boolean then raise exception 'BF3: sólo lo propio, sin insinuar: % %', v_titulos, p -> 'hay_mas'; end if;
  -- BF4: 1 carácter es la lectura de siempre (lo visible para B: 3 públicos y el suyo).
  if jsonb_array_length(public.lead_seguimientos(v_lead, null, null, 20, 'b') -> 'seguimientos') <> 4 then raise exception 'BF4: 1 carácter filtró'; end if;
  -- BF4: con cursor, el texto sigue: «BF» da los 4, de a 1, en orden.
  p := public.lead_seguimientos(v_lead, null, null, 1, 'bf');
  if pg_temp.bf_titulos(p, 'seguimientos') <> array['BF otro público'] or not (p -> 'hay_mas')::boolean then raise exception 'BF4: página 1: %', p; end if;
  p := public.lead_seguimientos(v_lead, (p #>> '{seguimientos,0,ocurrido_en}')::timestamptz, (p #>> '{seguimientos,0,id}')::uuid, 1, 'presentacion');
  if pg_temp.bf_titulos(p, 'seguimientos') <> array['BF llamada de presentación'] or (p -> 'hay_mas')::boolean then raise exception 'BF4: con cursor: %', p; end if;
  reset role;

  -- A sí encuentra su privado.
  perform pg_temp.bf_como(a); set local role authenticated;
  v_titulos := pg_temp.bf_titulos(public.lead_seguimientos(v_lead, null, null, 20, 'secreto de a'), 'seguimientos');
  if v_titulos <> array['BF Secreto de A'] then raise exception 'BF3: la autora no encontró su privado: %', v_titulos; end if;
  reset role;
end $$;
rollback;

-- @test recordatorios: por título, sólo los propios (BF5)
begin;
do $$
declare
  duena uuid; a uuid; b uuid; v_lead uuid := gen_random_uuid(); p jsonb; v_titulos text[];
begin
  duena := pg_temp.bf_persona(array['leads.ver']);
  a := pg_temp.bf_persona(array['leads.ver', 'leads.crear', 'leads.editar'], 'todos');
  b := pg_temp.bf_persona(array['leads.ver', 'leads.crear', 'leads.editar'], 'todos');
  perform pg_temp.bf_como(a);
  set local role authenticated;
  perform public.crear_lead(v_lead, jsonb_build_object('nombre', 'BF Recordada', 'telefono_principal', '72841102',
    'origen_lead_id', (select id from public.origenes_lead where clave = 'web')));
  reset role;
  insert into public.recordatorios (usuario_id, lead_id, titulo, recordar_en, completado_en) values
    (a, v_lead, 'BF Llamar por la cotización', now() + interval '1 day', null),
    (a, v_lead, 'BF Mandar fotos', now() + interval '2 days', null),
    (a, v_lead, 'BF Cotización vieja', now() - interval '2 days', now() - interval '1 day'),
    (b, v_lead, 'BF Cotización de B', now() + interval '1 hour', null);

  perform pg_temp.bf_como(a); set local role authenticated;
  p := public.lead_recordatorios(v_lead, false, null, null, 20, 'cotizacion');
  v_titulos := pg_temp.bf_titulos(p, 'recordatorios');
  if v_titulos <> array['BF Llamar por la cotización'] then raise exception 'BF5: pendientes de A: %', v_titulos; end if;
  if not (p -> 'hay_completados')::boolean then raise exception 'BF5: el completado que coincide debía contar: %', p; end if;
  if (public.lead_recordatorios(v_lead, false, null, null, 20, 'fotos') -> 'hay_completados')::boolean then
    raise exception 'BF5: ningún completado coincide con «fotos»';
  end if;
  v_titulos := pg_temp.bf_titulos(public.lead_recordatorios(v_lead, true, null, null, 20, 'COTIZACION'), 'recordatorios');
  if v_titulos <> array['BF Cotización vieja'] then raise exception 'BF5: completados de A: %', v_titulos; end if;
  reset role;

  perform pg_temp.bf_como(b); set local role authenticated;
  v_titulos := pg_temp.bf_titulos(public.lead_recordatorios(v_lead, false, null, null, 20, 'llamar por'), 'recordatorios');
  if v_titulos <> '{}' then raise exception 'BF5: B encontró un recordatorio de A: %', v_titulos; end if;
  v_titulos := pg_temp.bf_titulos(public.lead_recordatorios(v_lead, false, null, null, 20, 'cotizacion'), 'recordatorios');
  if v_titulos <> array['BF Cotización de B'] then raise exception 'BF5: B ve sólo lo suyo: %', v_titulos; end if;
  reset role;
end $$;
rollback;
