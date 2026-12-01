-- La preferencia de la acción rápida (`menu.accion_rapida`): la base sólo admite una clave de «Nuevo» y cada persona escribe la suya.
-- No depende de otro archivo (`SOLO=areas/equipo/preferencia-de-la-accion-rapida.sql`).
--
-- Qué asegura:
--   A1. `menu.accion_rapida` acepta cada una de las nueve claves de «Nuevo»; rechaza otro texto, mayúsculas, un número, null de jsonb, un objeto o una lista (23514).
--   A2. Una persona no escribe la preferencia de otra (la policy de siempre).

create or replace function pg_temp.pa_persona() returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid();
begin
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  return v_id;
end $f$;

-- Guarda esa preferencia como `p_quien` para `p_duena`: 'ok' o el código del error.
create or replace function pg_temp.pa_guardar(p_quien uuid, p_duena uuid, p_clave text, p_valor text) returns text language plpgsql as $f$
declare v_e text;
begin
  perform set_config('request.jwt.claim.sub', p_quien::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  set local role authenticated;
  begin
    insert into public.preferencias_usuario (usuario_id, clave, valor) values (p_duena, p_clave, p_valor::jsonb)
      on conflict (usuario_id, clave) do update set valor = excluded.valor;
  exception when others then
    get stacked diagnostics v_e = returned_sqlstate;
    reset role;
    return v_e;
  end;
  reset role;
  return 'ok';
end $f$;

-- @test preferencia de la acción rápida: sólo admite una clave de «Nuevo» (A1)
begin;
do $$
declare p uuid := pg_temp.pa_persona(); c record; v text;
begin
  for c in select * from (values ('"lead"'), ('"vehiculo"'), ('"vehiculo-al-cotizar"'), ('"cotizacion"'), ('"proyecto"'),
                                 ('"seguimiento"'), ('"recordatorio"'), ('"evento"'), ('"tarea"')) t (valor) loop
    v := pg_temp.pa_guardar(p, p, 'menu.accion_rapida', c.valor);
    if v <> 'ok' then raise exception 'A1: % debía aceptarse: %', c.valor, v; end if;
  end loop;
  for c in select * from (values ('"Lead"'), ('"otra"'), ('""'), ('1'), ('true'), ('null'), ('{}'), ('[]')) t (valor) loop
    v := pg_temp.pa_guardar(p, p, 'menu.accion_rapida', c.valor);
    if v <> '23514' then raise exception 'A1: % debía rechazarse por el check: %', c.valor, v; end if;
  end loop;
end $$;
rollback;

-- @test preferencia de la acción rápida: nadie escribe la de otra persona (A2)
begin;
do $$
declare ana uuid := pg_temp.pa_persona(); beto uuid := pg_temp.pa_persona(); v text;
begin
  v := pg_temp.pa_guardar(beto, ana, 'menu.accion_rapida', '"lead"');
  if v <> '42501' then raise exception 'A2: Beto escribió la preferencia de Ana: %', v; end if;
  if exists (select 1 from public.preferencias_usuario where usuario_id = ana) then raise exception 'A2: quedó una fila de Ana'; end if;
end $$;
rollback;
