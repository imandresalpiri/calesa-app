-- La preferencia del campo que abre activo en «Nuevo lead» (`leads.alta.campo_activo`): la base sólo admite la clave de un control (la forma
-- de la columna de la empresa) y cada persona escribe la suya. Que siga en el alta lo decide el navegador al abrir.
-- No depende de otro archivo (`SOLO=areas/equipo/preferencia-del-campo-activo.sql`).
--
-- Qué asegura:
--   C1. Acepta una clave bien formada (`telefono_principal`, `nombre`, `notas`, una que ya no existe); rechaza un número, un texto con
--       espacios o mayúsculas, uno vacío, null de jsonb, un objeto o una lista (23514).
--   C2. Una persona no escribe la preferencia de otra (la policy de siempre).

create or replace function pg_temp.pca_persona() returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid();
begin
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  return v_id;
end $f$;

-- Guarda esa preferencia como `p_quien` para `p_duena`: 'ok' o el código del error.
create or replace function pg_temp.pca_guardar(p_quien uuid, p_duena uuid, p_valor text) returns text language plpgsql as $f$
declare v_e text;
begin
  perform set_config('request.jwt.claim.sub', p_quien::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  set local role authenticated;
  begin
    insert into public.preferencias_usuario (usuario_id, clave, valor) values (p_duena, 'leads.alta.campo_activo', p_valor::jsonb)
      on conflict (usuario_id, clave) do update set valor = excluded.valor;
  exception when others then
    get stacked diagnostics v_e = returned_sqlstate;
    reset role;
    return v_e;
  end;
  reset role;
  return 'ok';
end $f$;

-- @test preferencia del campo activo: sólo la clave de un control (C1)
begin;
do $$
declare p uuid := pg_temp.pca_persona(); c record; v text;
begin
  for c in select * from (values ('"telefono_principal"'), ('"nombre"'), ('"notas"'), ('"campo_que_ya_no_esta"')) t (valor) loop
    v := pg_temp.pca_guardar(p, p, c.valor);
    if v <> 'ok' then raise exception 'C1: % debía aceptarse: %', c.valor, v; end if;
  end loop;
  for c in select * from (values ('1'), ('"X Y"'), ('"Nombre"'), ('""'), ('"a"'), ('null'), ('{}'), ('[]'), ('true')) t (valor) loop
    v := pg_temp.pca_guardar(p, p, c.valor);
    if v <> '23514' then raise exception 'C1: % debía rechazarse por el check: %', c.valor, v; end if;
  end loop;
end $$;
rollback;

-- @test preferencia del campo activo: nadie escribe la de otra persona (C2)
begin;
do $$
declare ana uuid := pg_temp.pca_persona(); beto uuid := pg_temp.pca_persona(); v text;
begin
  v := pg_temp.pca_guardar(beto, ana, '"nombre"');
  if v <> '42501' then raise exception 'C2: Beto escribió la preferencia de Ana: %', v; end if;
  if exists (select 1 from public.preferencias_usuario where usuario_id = ana) then raise exception 'C2: quedó una fila de Ana'; end if;
end $$;
rollback;
