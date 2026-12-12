-- Si la ayuda al cotizar repuestos queda abierta (`repuestos.cotizar.ayuda`): la base sólo admite un booleano.
-- No depende de otro archivo (`SOLO=areas/equipo/preferencia-de-la-ayuda-al-cotizar-repuestos.sql`).
--
-- Qué asegura:
--   P1. `repuestos.cotizar.ayuda` acepta true y false; rechaza «si», 1, null de jsonb, un objeto o una lista (23514).

create or replace function pg_temp.pac_persona() returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid();
begin
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  return v_id;
end $f$;

-- Guarda la preferencia como `p_quien`: 'ok' o el código del error.
create or replace function pg_temp.pac_guardar(p_quien uuid, p_valor text) returns text language plpgsql as $f$
declare v_e text;
begin
  perform set_config('request.jwt.claim.sub', p_quien::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  set local role authenticated;
  begin
    insert into public.preferencias_usuario (usuario_id, clave, valor) values (p_quien, 'repuestos.cotizar.ayuda', p_valor::jsonb)
      on conflict (usuario_id, clave) do update set valor = excluded.valor;
  exception when others then
    get stacked diagnostics v_e = returned_sqlstate;
    reset role;
    return v_e;
  end;
  reset role;
  return 'ok';
end $f$;

-- @test preferencia de la ayuda al cotizar repuestos: sólo admite un booleano (P1)
begin;
do $$
declare p uuid := pg_temp.pac_persona(); c record; v text;
begin
  for c in select * from (values ('true'), ('false')) t (valor) loop
    v := pg_temp.pac_guardar(p, c.valor);
    if v <> 'ok' then raise exception 'P1: % debía aceptarse: %', c.valor, v; end if;
  end loop;
  for c in select * from (values ('"si"'), ('"true"'), ('1'), ('null'), ('{}'), ('[]')) t (valor) loop
    v := pg_temp.pac_guardar(p, c.valor);
    if v <> '23514' then raise exception 'P1: % debía rechazarse por el check: %', c.valor, v; end if;
  end loop;
end $$;
rollback;
