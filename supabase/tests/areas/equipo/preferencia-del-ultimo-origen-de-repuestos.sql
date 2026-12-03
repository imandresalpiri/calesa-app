-- El último origen de Repuestos (`repuestos.ultimo_origen`): la base sólo admite un uuid o «sin-vehiculo», como texto. Que nadie escriba la de otra persona
-- es la policy de siempre (UO2 de `preferencia-del-ultimo-origen-de-logistica.sql`). No depende de otro archivo
-- (`SOLO=areas/equipo/preferencia-del-ultimo-origen-de-repuestos.sql`).
--
-- Qué asegura:
--   UR1. Acepta un uuid (también en mayúsculas) y «sin-vehiculo»; rechaza (23514) otro texto, un número, un objeto y null de jsonb.

-- Guarda esa preferencia como `p_quien`: 'ok' o el código del error.
create or replace function pg_temp.ur_guardar(p_quien uuid, p_valor jsonb) returns text language plpgsql as $f$
declare v_e text;
begin
  perform set_config('request.jwt.claim.sub', p_quien::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  set local role authenticated;
  begin
    insert into public.preferencias_usuario (usuario_id, clave, valor) values (p_quien, 'repuestos.ultimo_origen', p_valor)
      on conflict (usuario_id, clave) do update set valor = excluded.valor;
  exception when others then
    get stacked diagnostics v_e = returned_sqlstate;
    reset role;
    return v_e;
  end;
  reset role;
  return 'ok';
end $f$;

-- @test último origen de repuestos: un uuid o «sin-vehiculo» como texto (UR1)
begin;
do $$
declare p uuid := gen_random_uuid(); c record; v text;
begin
  insert into auth.users (id, email, raw_app_meta_data) values (p, p || '@ejemplo.com', '{"invitado": true}');
  for c in select * from (values
    (to_jsonb(gen_random_uuid()::text)),
    (to_jsonb(upper(gen_random_uuid()::text))),
    ('"sin-vehiculo"'::jsonb)
  ) t (valor) loop
    v := pg_temp.ur_guardar(p, c.valor);
    if v <> 'ok' then raise exception 'UR1: % debía aceptarse: %', c.valor, v; end if;
  end loop;
  for c in select * from (values
    ('"x"'::jsonb),
    ('"sin-vehiculo "'::jsonb),
    ('7'::jsonb),
    (jsonb_build_object('id', gen_random_uuid())),
    ('null'::jsonb)
  ) t (valor) loop
    v := pg_temp.ur_guardar(p, c.valor);
    if v <> '23514' then raise exception 'UR1: % debía rechazarse por el check: %', c.valor, v; end if;
  end loop;
end $$;
rollback;
