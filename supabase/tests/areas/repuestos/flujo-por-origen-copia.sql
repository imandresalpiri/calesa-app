-- La copia del flujo de repuestos a un origen y el paso de sus proyectos (`_repuestos_copiar_flujo_a_origen`). No depende de otro archivo
-- (`SOLO=areas/repuestos/flujo-por-origen-copia.sql`). Se va con la función en el próximo aplastado (docs/PENDIENTES.md).
--
-- Qué asegura:
--   C1. La copia lleva reglas, fases (también la jubilada, con su posición y su marca de llegada), roles, salidas, requisitos, tipos propios y oferta
--       de transporte; el flujo «Sin vehículo» queda igual; un flujo que ya tiene algo no se copia encima.
--   C2. Los proyectos de los vehículos del origen (abierto, cerrado, eliminado) pasan con todos sus ítems (en fase, en stock, eliminado, en una
--       jubilada, sin fase), su historial y sus documentos a la fase y al tipo equivalentes; el de otro origen y el externo no se tocan.
--   C3. Nada cambia de versión ni de `fase_desde`, no se audita y los triggers quedan encendidos.
--   C4. Las esperas: las de la logística del origen a los repuestos pasan a la copia; las de otro origen, no; las de repuestos a la logística, tal cual.

create or replace function pg_temp.rfc_sembrar() returns jsonb language plpgsql as $f$
declare
  s text := substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
  o1 uuid; o2 uuid; sin uuid; f1 uuid; f2 uuid; f3 uuid; fj uuid; td uuid; tg uuid; t12 uuid; rol uuid; l1 uuid; l2 uuid; h1 uuid; h2 uuid; v uuid; p uuid; i uuid; k text;
  r jsonb := '{}'::jsonb;
begin
  insert into public.origenes (clave, nombre, tipo) values ('rfc1_' || s, 'rfc uno ' || s, 'manual') returning id into o1;
  insert into public.origenes (clave, nombre, tipo) values ('rfc2_' || s, 'rfc dos ' || s, 'manual') returning id into o2;
  insert into public.roles (clave, nombre) values ('rfc_' || s, 'rfc ' || s) returning id into rol;
  select id into sin from public.flujos where ambito = 'repuestos' and origen_repuestos_id is null;
  update public.fases set cuenta_llegada_repuestos = false where flujo_id = sin and cuenta_llegada_repuestos;
  insert into public.fases (flujo_id, nombre, orden, posicion_x, posicion_y, demora_dias) values (sin, 'rfc pedido', 1001, 10, 20, 4) returning id into f1;
  insert into public.fases (flujo_id, nombre, orden, cuenta_llegada_repuestos) values (sin, 'rfc llegó', 1002, true) returning id into f2;
  insert into public.fases (flujo_id, nombre, orden, es_final) values (sin, 'rfc perdido', 1003, true) returning id into f3;
  insert into public.fases (flujo_id, nombre, orden, activa) values (sin, 'rfc jubilada', 1004, false) returning id into fj;
  insert into public.fases_roles (fase_id, rol_id) values (f2, rol);
  insert into public.fases_transiciones (flujo_id, de_fase_id, a_fase_id, accion, nota_obligatoria) values (sin, f1, f2, 'rfc traer', true) returning id into t12;
  insert into public.fases_transiciones (flujo_id, de_fase_id, a_fase_id) values (sin, f1, f3);
  insert into public.fases_transiciones_roles (transicion_id, rol_id) values (t12, rol);
  insert into public.tipos_documento (flujo_id, nombre, proposito) values (sin, 'rfc factura ' || s, 'rfc') returning id into td;
  insert into public.tipos_documento (nombre) values ('rfc general ' || s) returning id into tg;
  insert into public.fases_requisitos (fase_id, tipo, bloqueante, tipo_documento_id, orden) values (f2, 'documento', true, td, 1), (f2, 'documento', false, tg, 2);
  update public.flujos_reglas set activa = false where flujo_id = sin and regla = 'gastos';

  -- La logística de los dos orígenes: cada una espera a los repuestos, y los repuestos esperan a la del primero (guardado de antes: sin validar).
  insert into public.fases (flujo_id, nombre, orden) select f.id, 'rfc taller', 10 from public.flujos f where f.origen_id = o1 returning id into l1;
  insert into public.fases (flujo_id, nombre, orden) select f.id, 'rfc taller', 10 from public.flujos f where f.origen_id = o2 returning id into l2;
  alter table public.fases_requisitos disable trigger trg_fase_requisito_validar;
  insert into public.fases_requisitos (fase_id, tipo, espera_fase_id, espera_ambito) values (l1, 'espera', f2, 'hijos') returning id into h1;
  insert into public.fases_requisitos (fase_id, tipo, espera_fase_id, espera_ambito) values (l2, 'espera', f2, 'hijos') returning id into h2;
  insert into public.fases_requisitos (fase_id, tipo, espera_fase_id, espera_ambito) values (f3, 'espera', l1, 'padre');
  set constraints all immediate;
  alter table public.fases_requisitos enable trigger trg_fase_requisito_validar;

  -- Los proyectos, todos en «Sin vehículo» como antes de la copia.
  foreach k in array array['abierto', 'cerrado', 'eliminado', 'ajeno', 'externo'] loop
    v := null;
    if k <> 'externo' then
      insert into public.vehiculos (origen_id, titulo) values (case when k = 'ajeno' then o2 else o1 end, 'rfc ' || k) returning id into v;
    end if;
    insert into public.repuestos_proyectos (flujo_id, vehiculo_id, vehiculo_etiqueta, cerrado_en, eliminado_en)
    values (sin, v, case when v is null then 'rfc externo' end, case when k = 'cerrado' then now() end, case when k = 'eliminado' then now() end) returning id into p;
    insert into public.repuestos_items (proyecto_id, descripcion, fase_id, fase_desde) values (p, 'rfc en fase', f2, now() - interval '9 days') returning id into i;
    insert into public.historial_fases (flujo_id, repuesto_id, de_fase_id, a_fase_id) values (sin, i, null, f1), (sin, i, f1, f2);
    insert into public.documentos (repuesto_id, tipo_documento_id, estado, ruta, nombre_archivo) values (i, td, 'subido', 'rfc/' || i, 'a.pdf'), (i, tg, 'subido', 'rfc/g' || i, 'b.pdf');
    insert into public.repuestos_items (proyecto_id, descripcion, fase_id, en_stock_desde, stock_cantidad) values (p, 'rfc en stock', f2, now(), 1);
    insert into public.repuestos_items (proyecto_id, descripcion, fase_id, eliminado_en) values (p, 'rfc eliminado', f1, now());
    insert into public.repuestos_items (proyecto_id, descripcion, fase_id) values (p, 'rfc en jubilada', fj);
    insert into public.repuestos_items (proyecto_id, descripcion) values (p, 'rfc sin fase');
    r := r || jsonb_build_object(k, p);
  end loop;
  return r || jsonb_build_object('o1', o1, 'o2', o2, 'sin', sin, 'nuevo', (select id from public.flujos where origen_repuestos_id = o1), 'td', td, 'tg', tg, 'rol', rol,
    'h1', h1, 'h2', h2, 'l1', l1, 'f2', f2);
end $f$;

-- La forma de un flujo sin ids: para comparar la copia con su fuente.
create or replace function pg_temp.rfc_forma(p_flujo uuid) returns jsonb language sql as $f$
  select jsonb_build_object(
    'fases', (select jsonb_agg(to_jsonb(f) - 'id' - 'flujo_id' - 'creado_en' - 'actualizado_en' order by f.orden, f.nombre) from public.fases f where f.flujo_id = p_flujo),
    'roles', (select jsonb_agg(f.nombre || ':' || r.rol_id order by f.nombre, r.rol_id) from public.fases_roles r join public.fases f on f.id = r.fase_id where f.flujo_id = p_flujo),
    'salidas', (select jsonb_agg(d.nombre || '>' || a.nombre || ':' || coalesce(t.accion, '-') || ':' || t.nota_obligatoria || ':'
                                 || (select count(*) from public.fases_transiciones_roles tr where tr.transicion_id = t.id) order by d.nombre, a.nombre)
                  from public.fases_transiciones t join public.fases d on d.id = t.de_fase_id join public.fases a on a.id = t.a_fase_id where t.flujo_id = p_flujo),
    'tipos', (select jsonb_agg(to_jsonb(t) - 'id' - 'flujo_id' - 'creado_en' - 'actualizado_en' order by t.nombre) from public.tipos_documento t where t.flujo_id = p_flujo),
    'reglas', (select jsonb_agg(r.regla || ':' || r.activa order by r.regla) from public.flujos_reglas r where r.flujo_id = p_flujo),
    'requisitos', (select jsonb_agg((to_jsonb(q) - 'id' - 'fase_id' - 'tipo_documento_id') || jsonb_build_object('fase', f.nombre, 'doc', td.nombre)
                                    order by f.nombre, q.tipo, q.orden, td.nombre, q.clave_dato)
                     from public.fases_requisitos q join public.fases f on f.id = q.fase_id left join public.tipos_documento td on td.id = q.tipo_documento_id where f.flujo_id = p_flujo));
$f$;

-- @test repuestos por origen: la copia lleva todo el flujo, deja igual «Sin vehículo» y no se hace sobre uno que ya tiene algo (C1, C4)
begin;
do $$
declare t jsonb := pg_temp.rfc_sembrar(); sin uuid := (t ->> 'sin')::uuid; nuevo uuid := (t ->> 'nuevo')::uuid; antes jsonb := pg_temp.rfc_forma(sin);
begin
  perform public._repuestos_copiar_flujo_a_origen((t ->> 'o1')::uuid);
  if pg_temp.rfc_forma(sin) is distinct from antes then raise exception 'C1: el flujo «Sin vehículo» cambió'; end if;
  if pg_temp.rfc_forma(nuevo) is distinct from antes then raise exception 'C1: la copia no es igual a su fuente: % y %', pg_temp.rfc_forma(nuevo), antes; end if;
  if not exists (select 1 from public.fases where flujo_id = nuevo and nombre = 'rfc llegó' and cuenta_llegada_repuestos)
     or not exists (select 1 from public.fases where flujo_id = nuevo and nombre = 'rfc pedido' and posicion_x = 10 and posicion_y = 20) then
    raise exception 'C1: la marca de llegada o la posición no pasaron';
  end if;
  -- El tipo propio es otro; el general, el mismo.
  if exists (select 1 from public.fases_requisitos q join public.fases f on f.id = q.fase_id where f.flujo_id = nuevo and q.tipo_documento_id = (t ->> 'td')::uuid)
     or not exists (select 1 from public.fases_requisitos q join public.fases f on f.id = q.fase_id where f.flujo_id = nuevo and q.tipo_documento_id = (t ->> 'tg')::uuid) then
    raise exception 'C1: el requisito debía pedir el tipo propio de la copia y el mismo general';
  end if;
  -- Las esperas.
  if (select f.flujo_id from public.fases_requisitos q join public.fases f on f.id = q.espera_fase_id where q.id = (t ->> 'h1')::uuid) is distinct from nuevo
     or (select f.nombre from public.fases_requisitos q join public.fases f on f.id = q.espera_fase_id where q.id = (t ->> 'h1')::uuid) is distinct from 'rfc llegó'
     or (select espera_fase_id from public.fases_requisitos where id = (t ->> 'h2')::uuid) is distinct from (t ->> 'f2')::uuid
     or not exists (select 1 from public.fases_requisitos q join public.fases f on f.id = q.fase_id where f.flujo_id = nuevo and q.espera_fase_id = (t ->> 'l1')::uuid and q.espera_ambito = 'padre') then
    raise exception 'C4: las esperas no quedaron como debían';
  end if;
  begin
    perform public._repuestos_copiar_flujo_a_origen((t ->> 'o1')::uuid);
    raise exception 'C1: copiar sobre un flujo con fases debía fallar' using errcode = 'P0002';
  exception when check_violation then null;
  end;
end $$;
rollback;

-- @test repuestos por origen: los proyectos del origen pasan sin perder un ítem, un movimiento ni un documento; el ajeno y el externo no se tocan (C2)
begin;
do $$
declare
  t jsonb := pg_temp.rfc_sembrar(); sin uuid := (t ->> 'sin')::uuid; nuevo uuid := (t ->> 'nuevo')::uuid; k text; f uuid; n int; antes jsonb; despues jsonb;
  suyos uuid[] := array[(t ->> 'abierto')::uuid, (t ->> 'cerrado')::uuid, (t ->> 'eliminado')::uuid];
begin
  create temp view rfc_items as
    select i.id, i.proyecto_id, i.descripcion, fa.nombre as fase,
           (select jsonb_agg(coalesce(d.nombre, '-') || '>' || a.nombre order by h.id) from public.historial_fases h left join public.fases d on d.id = h.de_fase_id join public.fases a on a.id = h.a_fase_id where h.repuesto_id = i.id) as historial,
           (select jsonb_agg(td.nombre order by td.nombre) from public.documentos d join public.tipos_documento td on td.id = d.tipo_documento_id where d.repuesto_id = i.id) as documentos
      from public.repuestos_items i left join public.fases fa on fa.id = i.fase_id;
  select jsonb_agg(to_jsonb(x) order by x.id) into antes from rfc_items x;
  perform public._repuestos_copiar_flujo_a_origen((t ->> 'o1')::uuid);
  select jsonb_agg(to_jsonb(x) order by x.id) into despues from rfc_items x;
  -- Por nombre, cada ítem sigue en la misma fase, con los mismos movimientos y los mismos documentos.
  if antes is distinct from despues then raise exception 'C2: un ítem, un movimiento o un documento cambió de nombre'; end if;
  foreach k in array array['abierto', 'cerrado', 'eliminado', 'ajeno', 'externo'] loop
    f := case when k in ('ajeno', 'externo') then sin else nuevo end;
    if (select flujo_id from public.repuestos_proyectos where id = (t ->> k)::uuid) is distinct from f then raise exception 'C2: el proyecto % no quedó en su flujo', k; end if;
    select count(*) into n from public.repuestos_items i left join public.fases fa on fa.id = i.fase_id
     where i.proyecto_id = (t ->> k)::uuid and (i.fase_id is null or fa.flujo_id = f);
    if n <> 5 then raise exception 'C2: % debía quedar con 5 ítems en su flujo y quedó con %', k, n; end if;
    select count(*) into n from public.historial_fases h join public.repuestos_items i on i.id = h.repuesto_id join public.fases a on a.id = h.a_fase_id
     where i.proyecto_id = (t ->> k)::uuid and h.flujo_id = f and a.flujo_id = f;
    if n <> 2 then raise exception 'C2: % debía tener 2 movimientos en su flujo y tiene %', k, n; end if;
    select count(*) into n from public.documentos d join public.repuestos_items i on i.id = d.repuesto_id join public.tipos_documento td on td.id = d.tipo_documento_id
     where i.proyecto_id = (t ->> k)::uuid and (td.flujo_id = f or td.id = (t ->> 'tg')::uuid);
    if n <> 2 then raise exception 'C2: % debía tener sus 2 documentos con tipos de su flujo y tiene %', k, n; end if;
  end loop;
  if (select count(*) from public.repuestos_proyectos where flujo_id = nuevo) <> cardinality(suyos) then raise exception 'C2: pasaron proyectos de más'; end if;
end $$;
rollback;

-- @test repuestos por origen: la copia no mueve versiones ni fase_desde, no audita y deja los triggers encendidos (C3)
begin;
do $$
declare t jsonb := pg_temp.rfc_sembrar(); n bigint := (select count(*) from public.actividad); m int; apagados text; antes text; x text;
begin
  create temp view rfc_versiones as
    select id, actualizado_en, fase_desde from public.repuestos_items union all select id, actualizado_en, cerrado_en from public.repuestos_proyectos
    union all select id, actualizado_en, vence_el from public.documentos union all select id, actualizado_en, null from public.origenes
    union all select id, actualizado_en, null from public.flujos;
  select md5(string_agg(v::text, '|' order by v.id, v.fase_desde)) into antes from rfc_versiones v;
  perform public._repuestos_copiar_flujo_a_origen((t ->> 'o1')::uuid);
  select md5(string_agg(v::text, '|' order by v.id, v.fase_desde)) into x from rfc_versiones v;
  if x is distinct from antes then raise exception 'C3: cambió una versión o un fase_desde'; end if;
  if (select count(*) from public.actividad) <> n then raise exception 'C3: la copia no debía auditar'; end if;
  select string_agg(tg.tgrelid::regclass || '.' || tg.tgname, ', '), count(*) into apagados, m from pg_catalog.pg_trigger tg
   join pg_catalog.pg_class c on c.oid = tg.tgrelid where c.relnamespace = 'public'::regnamespace and not tg.tgisinternal and tg.tgenabled = 'D';
  if m > 0 then raise exception 'C3: quedaron triggers apagados: %', apagados; end if;
  if has_function_privilege('authenticated', 'public._repuestos_copiar_flujo_a_origen(uuid)', 'execute')
     or has_function_privilege('service_role', 'public._repuestos_copiar_flujo_a_origen(uuid)', 'execute') then
    raise exception 'C3: la copia no la ejecuta nadie de la app';
  end if;
end $$;
rollback;
