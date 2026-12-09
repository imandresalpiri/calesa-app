-- Lo que la tarjeta de /leads pide además de la fila: `leads_de_la_pagina()` (oportunidades abiertas de quien mira, el nombre del dueño, la
-- pista de etapas y cuántos embudos tienen una abierta) y la preferencia `leads.vista`. No depende de otro archivo
-- (`SOLO=areas/leads/tarjetas-de-la-pagina.sql`).
--
-- Qué asegura:
--   TP1. `leads.vista` acepta «tabla» y «tarjetas»; rechaza otra palabra, otra mayúscula, un número o un objeto (23514).
--   TP2. Un lead recién creado trae su oportunidad base abierta (1); al cerrarla, 0; las de otra persona sobre el mismo lead no cuentan.
--   TP3. El nombre es el del dueño vigente; un id que quien mira no ve no devuelve fila.
--   TP4. La pista es la abierta del embudo por defecto aunque otra sea más reciente; cerrada o eliminada esa, la abierta más reciente; sin
--        abiertas, nula. Las de otra persona sobre el mismo lead nunca entran.
--   TP5. `embudos_con_abierta` cuenta los embudos con una abierta (0, 1, 2); la pista lleva los nombres de embudo y etapa de la base.
--   TP6. `anon` no ejecuta la función y un lead que no se ve no devuelve fila.

create or replace function pg_temp.tjl_persona(p_nombre text, p_claves text[], p_alcance text default 'propios') returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid; c text;
begin
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  update public.perfiles set nombre = p_nombre where id = v_id;
  insert into public.roles (clave, nombre) values ('tp_' || substr(v_id::text, 1, 8), 'TP ' || substr(v_id::text, 1, 8)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  foreach c in array p_claves loop
    insert into public.roles_permisos (rol_id, permiso_clave, alcance) values (v_rol, c, p_alcance::public.alcance_permiso);
  end loop;
  return v_id;
end $f$;

create or replace function pg_temp.tjl_como(p_id uuid) returns void language plpgsql as $f$
begin
  perform set_config('request.jwt.claim.sub', p_id::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
end $f$;

-- Guarda la preferencia como su dueña: 'ok' o el código del error.
create or replace function pg_temp.tjl_guardar(p_quien uuid, p_valor text) returns text language plpgsql as $f$
declare v_e text;
begin
  perform pg_temp.tjl_como(p_quien);
  set local role authenticated;
  begin
    insert into public.preferencias_usuario (usuario_id, clave, valor) values (p_quien, 'leads.vista', p_valor::jsonb)
      on conflict (usuario_id, clave) do update set valor = excluded.valor;
  exception when others then
    get stacked diagnostics v_e = returned_sqlstate;
    reset role;
    return v_e;
  end;
  reset role;
  return 'ok';
end $f$;

-- Las oportunidades abiertas que quien mira ve en la página de un lead, y el dueño.
create or replace function pg_temp.tjl_pagina(p_quien uuid, p_lead uuid) returns jsonb language plpgsql as $f$
declare r record;
begin
  perform pg_temp.tjl_como(p_quien);
  set local role authenticated;
  select * into r from public.leads_de_la_pagina(array[p_lead]);
  reset role;
  return to_jsonb(r);
end $f$;

-- @test preferencia de la vista de leads: sólo tabla o tarjetas (TP1)
begin;
do $$
declare p uuid := pg_temp.tjl_persona('TP Uno', array['leads.ver']); c record; v text;
begin
  for c in select * from (values ('"tabla"'), ('"tarjetas"')) t (valor) loop
    v := pg_temp.tjl_guardar(p, c.valor);
    if v <> 'ok' then raise exception 'TP1: la vista % debía aceptarse: %', c.valor, v; end if;
  end loop;
  for c in select * from (values ('"lista"'), ('"Tabla"'), ('1'), ('null'), ('{}'), ('true')) t (valor) loop
    v := pg_temp.tjl_guardar(p, c.valor);
    if v <> '23514' then raise exception 'TP1: la vista % debía rechazarse por el check: %', c.valor, v; end if;
  end loop;
end $$;
rollback;

-- @test leads_de_la_pagina: oportunidades abiertas de quien mira y el dueño por su nombre (TP2, TP3)
begin;
do $$
declare
  dueno uuid; otra uuid; ajena uuid;
  l1 uuid := gen_random_uuid(); l_ajeno uuid := gen_random_uuid();
  r jsonb;
begin
  perform pg_temp.tjl_persona('TP Primera', array['leads.ver']);   -- con `SOLO=`, la primera cuenta nace dueña
  dueno := pg_temp.tjl_persona('Ana Dueña', array['leads.ver', 'leads.crear', 'leads.editar']);
  otra := pg_temp.tjl_persona('Berta Otra', array['leads.ver']);
  ajena := pg_temp.tjl_persona('Carla Ajena', array['leads.ver', 'leads.crear']);
  perform pg_temp.tjl_como(dueno);
  set local role authenticated;
  perform public.crear_lead(l1, jsonb_build_object('nombre', 'TP Uno', 'telefono_principal', '72850001', 'origen_lead_id', (select id from public.origenes_lead where clave = 'web')));
  reset role;
  perform pg_temp.tjl_como(ajena);
  set local role authenticated;
  perform public.crear_lead(l_ajeno, jsonb_build_object('nombre', 'TP Ajeno', 'telefono_principal', '72850004', 'origen_lead_id', (select id from public.origenes_lead where clave = 'web')));
  reset role;

  -- TP2: la oportunidad base está abierta
  r := pg_temp.tjl_pagina(dueno, l1);
  if (r ->> 'oportunidades_abiertas') is distinct from '1' then raise exception 'TP2: el lead nuevo debía tener 1 abierta: %', r; end if;
  -- TP3: el dueño, por su nombre
  if (r ->> 'dueno_nombre') is distinct from 'Ana Dueña' then raise exception 'TP3: el dueño debía ser Ana Dueña: %', r; end if;

  -- Otra persona que ve todo ve el lead, nombra al mismo dueño y no cuenta las oportunidades ajenas.
  update public.roles_permisos set alcance = 'todos'
   where permiso_clave = 'leads.ver' and rol_id = (select rol_id from public.usuarios_roles where usuario_id = otra);
  r := pg_temp.tjl_pagina(otra, l1);
  if (r ->> 'lead_id') is null then raise exception 'TP3: quien ve todos debía ver el lead'; end if;
  if (r ->> 'oportunidades_abiertas') <> '0' then raise exception 'TP2: las oportunidades de otra persona no cuentan: %', r; end if;
  if (r ->> 'dueno_nombre') is distinct from 'Ana Dueña' then raise exception 'TP3: el dueño visto por otra persona: %', r; end if;

  -- TP3: un lead que no se ve no devuelve fila
  r := pg_temp.tjl_pagina(dueno, l_ajeno);
  if (r ->> 'lead_id') is not null then raise exception 'TP3: un lead ajeno no devuelve fila: %', r; end if;

  -- TP2: cerrada, no cuenta
  update public.oportunidades set estado = 'perdida', motivo_perdida = 'TP' where lead_id = l1 and usuario_id = dueno;
  r := pg_temp.tjl_pagina(dueno, l1);
  if (r ->> 'oportunidades_abiertas') is distinct from '0' then raise exception 'TP2: una perdida no cuenta: %', r; end if;

  -- TP3: sin dueño vigente (acceso revocado) el lead está en el limbo: ni quien ve todos recibe fila ni se dice un nombre; y la función no es de `anon`.
  update public.leads_asesores set revocado_en = now() where lead_id = l1 and usuario_id = dueno;
  r := pg_temp.tjl_pagina(otra, l1);
  if (r ->> 'lead_id') is not null or (r ->> 'dueno_nombre') is not null then raise exception 'TP3: un lead sin dueño no devuelve nada: %', r; end if;
  if has_function_privilege('anon', 'public.leads_de_la_pagina(uuid[])', 'execute') then
    raise exception 'TP3: anon no ejecuta leads_de_la_pagina';
  end if;
end $$;
rollback;

-- @test leads_de_la_pagina: la pista de etapas y los embudos con una abierta (TP4, TP5, TP6)
begin;
do $$
declare
  dueno uuid; otra uuid; ajena uuid;
  l1 uuid := gen_random_uuid(); l_ajeno uuid := gen_random_uuid();
  v_defecto uuid; v_segundo uuid := gen_random_uuid(); v_base uuid; v_nueva uuid := gen_random_uuid();
  r jsonb;
begin
  perform pg_temp.tjl_persona('TP Primera', array['leads.ver']);   -- con `SOLO=`, la primera cuenta nace dueña
  dueno := pg_temp.tjl_persona('Ana Dueña', array['leads.ver', 'leads.crear', 'leads.editar']);
  otra := pg_temp.tjl_persona('Berta Otra', array['leads.ver', 'leads.editar'], 'todos');
  ajena := pg_temp.tjl_persona('Carla Ajena', array['leads.ver', 'leads.crear']);
  perform pg_temp.tjl_como(dueno);
  set local role authenticated;
  perform public.crear_lead(l1, jsonb_build_object('nombre', 'TP Pista', 'telefono_principal', '72850011', 'origen_lead_id', (select id from public.origenes_lead where clave = 'web')));
  perform public.embudo_crear(v_segundo, 'TP Postventa');
  reset role;
  perform pg_temp.tjl_como(ajena);
  set local role authenticated;
  perform public.crear_lead(l_ajeno, jsonb_build_object('nombre', 'TP Ajeno', 'telefono_principal', '72850014', 'origen_lead_id', (select id from public.origenes_lead where clave = 'web')));
  reset role;
  v_defecto := (select id from public.embudos where usuario_id = dueno and es_default);
  v_base := (select id from public.oportunidades where lead_id = l1 and usuario_id = dueno);

  -- TP5: sólo la base, en el embudo por defecto, con sus nombres de la base
  r := pg_temp.tjl_pagina(dueno, l1);
  if (r ->> 'embudos_con_abierta') is distinct from '1' then raise exception 'TP5: con la base, 1 embudo con abierta: %', r; end if;
  if (r -> 'pista' ->> 'id') is distinct from v_base::text then raise exception 'TP4: la pista es la base: %', r; end if;
  if (r -> 'pista' ->> 'embudo_id') is distinct from v_defecto::text
     or (r -> 'pista' ->> 'embudo_nombre') is distinct from (select nombre from public.embudos where id = v_defecto)
     or (r -> 'pista' ->> 'etapa_id') is distinct from (select etapa_id::text from public.oportunidades where id = v_base)
     or (r -> 'pista' ->> 'etapa_nombre') is distinct from (select s.nombre from public.oportunidades o join public.embudos_etapas s on s.id = o.etapa_id where o.id = v_base)
     or (r -> 'pista' ->> 'titulo') is distinct from (select titulo from public.oportunidades where id = v_base) then
    raise exception 'TP5: la pista lleva el embudo y la etapa de la base: %', r;
  end if;
  if (select array_agg(k order by k) from jsonb_object_keys(r -> 'pista') k)
     is distinct from array['embudo_id', 'embudo_nombre', 'etapa_id', 'etapa_nombre', 'id', 'titulo'] then
    raise exception 'TP4: las claves de la pista: %', r -> 'pista';
  end if;

  -- TP4: otra abierta, más reciente, en el segundo embudo: la pista sigue en el por defecto y hay 2 embudos con abierta
  perform pg_temp.tjl_como(dueno);
  set local role authenticated;
  perform public.oportunidad_crear(v_nueva, l1, jsonb_build_object('titulo', 'TP Postventa', 'embudo_id', v_segundo));
  reset role;
  update public.oportunidades set ultima_actividad_en = now() + interval '1 hour' where id = v_nueva;
  r := pg_temp.tjl_pagina(dueno, l1);
  if (r ->> 'embudos_con_abierta') is distinct from '2' then raise exception 'TP5: 2 embudos con abierta: %', r; end if;
  if (r -> 'pista' ->> 'id') is distinct from v_base::text then raise exception 'TP4: la del por defecto gana a la más reciente: %', r; end if;

  -- TP4: la de otra persona sobre el mismo lead, más reciente y en su embudo por defecto, no entra en la pista de Ana
  perform public._embudo_defecto_de(otra);
  insert into public.oportunidades (lead_id, usuario_id, embudo_id, etapa_id, titulo, moneda, ultima_actividad_en)
  select l1, otra, e.id, s.id, 'TP De Berta', 'USD', now() + interval '2 hours'
    from public.embudos e join public.embudos_etapas s on s.embudo_id = e.id and s.es_inicial
   where e.usuario_id = otra and e.es_default;
  r := pg_temp.tjl_pagina(dueno, l1);
  if (r -> 'pista' ->> 'id') is distinct from v_base::text or (r ->> 'embudos_con_abierta') is distinct from '2' then
    raise exception 'TP4: la de Berta no entra en la pista de Ana: %', r;
  end if;
  r := pg_temp.tjl_pagina(otra, l1);
  if (r -> 'pista' ->> 'titulo') is distinct from 'TP De Berta' or (r ->> 'embudos_con_abierta') is distinct from '1' then
    raise exception 'TP4: Berta ve sólo la suya: %', r;
  end if;

  -- TP4: cerrada la del por defecto, la pista pasa a la más reciente
  update public.oportunidades set estado = 'perdida', motivo_perdida = 'TP' where id = v_base;
  r := pg_temp.tjl_pagina(dueno, l1);
  if (r -> 'pista' ->> 'id') is distinct from v_nueva::text or (r -> 'pista' ->> 'embudo_nombre') is distinct from 'TP Postventa' then
    raise exception 'TP4: cerrada la del por defecto, va la más reciente: %', r;
  end if;
  if (r ->> 'embudos_con_abierta') is distinct from '1' then raise exception 'TP5: 1 embudo con abierta: %', r; end if;

  -- TP4: abierta otra vez pero eliminada, tampoco
  update public.oportunidades set estado = 'abierta', motivo_perdida = null, eliminado_en = now() where id = v_base;
  r := pg_temp.tjl_pagina(dueno, l1);
  if (r -> 'pista' ->> 'id') is distinct from v_nueva::text then raise exception 'TP4: una eliminada no va en la pista: %', r; end if;

  -- TP4/TP5: sin abiertas, la fila sigue con la pista nula y 0 embudos
  update public.oportunidades set eliminado_en = now() where id = v_nueva;
  r := pg_temp.tjl_pagina(dueno, l1);
  if (r ->> 'lead_id') is null or jsonb_typeof(r -> 'pista') is distinct from 'null' or (r ->> 'embudos_con_abierta') is distinct from '0' then
    raise exception 'TP4: sin abiertas, pista nula y 0 embudos: %', r;
  end if;

  -- TP6: un lead que no se ve no devuelve fila; la función es de authenticated y no de anon
  r := pg_temp.tjl_pagina(dueno, l_ajeno);
  if (r ->> 'lead_id') is not null then raise exception 'TP6: un lead ajeno no devuelve fila: %', r; end if;
  if has_function_privilege('anon', 'public.leads_de_la_pagina(uuid[])', 'execute')
     or not has_function_privilege('authenticated', 'public.leads_de_la_pagina(uuid[])', 'execute') then
    raise exception 'TP6: la función es de authenticated y no de anon';
  end if;
end $$;
rollback;
