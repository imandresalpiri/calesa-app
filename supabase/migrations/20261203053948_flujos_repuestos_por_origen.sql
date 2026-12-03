-- Cada origen con su flujo de repuestos (docs/GLOSARIO.md › «Flujo de repuestos»): el flujo de hoy queda como «Sin vehículo», cada origen
-- recibe su copia, los proyectos guardan su flujo y cada origen dice si usa repuestos.

-- ── 1. Esquema ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

alter table public.flujos add column origen_repuestos_id uuid constraint flujos_origen_repuestos_id_fkey references public.origenes (id) on delete cascade;
alter table public.flujos add constraint flujos_origen_repuestos_check check (origen_repuestos_id is null or ambito = 'repuestos');
drop index public.flujos_repuestos_unico;
-- Uno por origen (y el índice de la llave foránea) y uno solo sin origen: el de los proyectos sin vehículo.
create unique index flujos_origen_repuestos_unico on public.flujos (origen_repuestos_id);
create unique index flujos_sin_vehiculo_unico on public.flujos (ambito) where ambito = 'repuestos' and origen_repuestos_id is null;

-- Los orígenes de hoy usan repuestos; uno nuevo nace apagado. El valor por defecto los rellena sin un `update` (ni versión, ni auditoría).
alter table public.origenes add column usa_repuestos boolean not null default true;
alter table public.origenes alter column usa_repuestos set default false;

alter table public.repuestos_proyectos add column flujo_id uuid constraint repuestos_proyectos_flujo_id_fkey references public.flujos (id);

comment on table public.flujos is 'Dos flujos por origen (ambito vehiculos, origen_id; ambito repuestos, origen_repuestos_id) y uno de repuestos sin origen: el de los proyectos sin vehículo. Es la unidad de configuración: fases, transiciones, requisitos, reglas y tipos de documento cuelgan de acá.';
comment on column public.flujos.origen_repuestos_id is 'El origen cuyo flujo de repuestos es éste. Nula en los de vehículos (usan origen_id) y en el de los proyectos sin vehículo.';
comment on table public.origenes is 'Origen configurable de vehículos. tipo=subasta usa la preconfiguración apibara (lote, link, plataforma…); tipo=manual la preconfiguración de venta directa. Cada origen tiene exactamente un flujo de logística (flujos.origen_id), uno de repuestos (flujos.origen_repuestos_id) y una serie de fórmulas de cotización.';
comment on column public.origenes.usa_repuestos is 'Si el origen usa repuestos (docs/GLOSARIO.md › «Usa repuestos»). Apagado: no se crean proyectos para sus vehículos y no aparece en /repuestos salvo por los abiertos. Se escribe por origen_usa_repuestos_guardar().';
comment on table public.repuestos_proyectos is 'Un proyecto de repuestos por vehículo (o externo). El cliente es dato propio con vínculo opcional a un lead. Sus ítems recorren flujo_id.';
comment on column public.repuestos_proyectos.flujo_id is 'El flujo que recorren sus ítems: el de repuestos del origen de su vehículo, o el de los proyectos sin vehículo. Lo fija el trigger repuesto_proyecto_flujo al crear y no cambia después, aunque el vehículo cambie de origen, vaya a la papelera o se purgue. Sin grant de update.';

-- ── 2. La copia y el paso de los proyectos ─────────────────────────────────────────────────────────────────────────────────────────

-- Copia el flujo «Sin vehículo» al de repuestos de un origen (que debe estar vacío) y le pasa los proyectos de sus vehículos, con sus ítems,
-- su historial y sus documentos. Sin efectos laterales: ni versión, ni fase_desde, ni auditoría. Sólo la usan esta migración y su prueba
-- (docs/PENDIENTES.md: al aplastar, se van las dos).
create function public._repuestos_copiar_flujo_a_origen(p_origen uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_viejo uuid; v_nuevo uuid; v_fases jsonb; v_tipos jsonb; v_transiciones jsonb;
begin
  -- flujos_sin_vehiculo_unico y flujos_origen_repuestos_unico.
  select f.id into strict v_viejo from public.flujos f where f.ambito = 'repuestos' and f.origen_repuestos_id is null;
  select f.id into strict v_nuevo from public.flujos f where f.origen_repuestos_id = p_origen;
  if exists (select 1 from public.fases f where f.flujo_id = v_nuevo)
     or exists (select 1 from public.repuestos_proyectos p where p.flujo_id = v_nuevo)
     or exists (select 1 from public.tipos_documento t where t.flujo_id = v_nuevo) then
    raise exception 'El flujo de repuestos de este origen no está vacío.' using errcode = '23514';
  end if;

  -- Las reglas, antes que las fases. El viejo y el nuevo de cada id, como objeto: son decenas.
  insert into public.flujos_reglas (flujo_id, regla, activa)
  select v_nuevo, r.regla, r.activa from public.flujos_reglas r where r.flujo_id = v_viejo
  on conflict (flujo_id, regla) do update set activa = excluded.activa;
  insert into public.flujos_transporte_oferta (flujo_id, tipo, puerto_id, naviera_id)
  select v_nuevo, o.tipo, o.puerto_id, o.naviera_id from public.flujos_transporte_oferta o where o.flujo_id = v_viejo;
  select coalesce(jsonb_object_agg(f.id, gen_random_uuid()), '{}'::jsonb) into v_fases from public.fases f where f.flujo_id = v_viejo;
  select coalesce(jsonb_object_agg(t.id, gen_random_uuid()), '{}'::jsonb) into v_tipos from public.tipos_documento t where t.flujo_id = v_viejo;
  select coalesce(jsonb_object_agg(t.id, gen_random_uuid()), '{}'::jsonb) into v_transiciones from public.fases_transiciones t where t.flujo_id = v_viejo;

  -- Por nombre y sólo éstos: session_replication_role apagaría también las llaves foráneas.
  set constraints all immediate;
  alter table public.repuestos_items disable trigger trg_actualizado_en, disable trigger trg_auditar;
  alter table public.repuestos_proyectos disable trigger trg_actualizado_en;
  alter table public.documentos disable trigger trg_auditar, disable trigger trg_documento_exigido, disable trigger trg_documento_sellos, disable trigger trg_documento_version;
  alter table public.tipos_documento disable trigger trg_actualizado_en, disable trigger trg_tipo_documento_version;
  alter table public.fases disable trigger trg_actualizado_en, disable trigger trg_auditar, disable trigger trg_auditar_cambio, disable trigger trg_fase_situacion, disable trigger trg_fase_validar, disable trigger web_revalidar;
  alter table public.fases_requisitos disable trigger trg_auditar, disable trigger trg_fase_requisito_validar;
  alter table public.fases_transiciones disable trigger trg_auditar;

  insert into public.tipos_documento (id, flujo_id, nombre, descripcion, activo, orden, visible_portal_permitido, proposito, modo_vencimiento, vigencia_dias, aviso_dias, formatos)
  select (v_tipos ->> t.id::text)::uuid, v_nuevo, t.nombre, t.descripcion, t.activo, t.orden, t.visible_portal_permitido, t.proposito, t.modo_vencimiento, t.vigencia_dias, t.aviso_dias, t.formatos
  from public.tipos_documento t where t.flujo_id = v_viejo;

  insert into public.fases (id, flujo_id, nombre, descripcion, color, icono, orden, es_inicial, es_final, activa, es_logistica, demora_dias, alerta_cada_horas, nota_obligatoria,
                            permite_contenedor, permite_aduana, cuenta_llegada_repuestos, publica_web, visible_portal, alias_portal, descripcion_portal, es_subasta, posicion_x, posicion_y)
  select (v_fases ->> f.id::text)::uuid, v_nuevo, f.nombre, f.descripcion, f.color, f.icono, f.orden, f.es_inicial, f.es_final, f.activa, f.es_logistica, f.demora_dias, f.alerta_cada_horas, f.nota_obligatoria,
         f.permite_contenedor, f.permite_aduana, f.cuenta_llegada_repuestos, f.publica_web, f.visible_portal, f.alias_portal, f.descripcion_portal, f.es_subasta, f.posicion_x, f.posicion_y
  from public.fases f where f.flujo_id = v_viejo;
  insert into public.fases_roles (fase_id, rol_id)
  select (v_fases ->> r.fase_id::text)::uuid, r.rol_id from public.fases_roles r join public.fases f on f.id = r.fase_id where f.flujo_id = v_viejo;

  insert into public.fases_transiciones (id, flujo_id, de_fase_id, a_fase_id, accion, nota_obligatoria)
  select (v_transiciones ->> t.id::text)::uuid, v_nuevo, (v_fases ->> t.de_fase_id::text)::uuid, (v_fases ->> t.a_fase_id::text)::uuid, t.accion, t.nota_obligatoria
  from public.fases_transiciones t where t.flujo_id = v_viejo;
  insert into public.fases_transiciones_roles (transicion_id, rol_id)
  select (v_transiciones ->> r.transicion_id::text)::uuid, r.rol_id
  from public.fases_transiciones_roles r join public.fases_transiciones t on t.id = r.transicion_id where t.flujo_id = v_viejo;

  -- Las esperas (a un vehículo) pasan como están, también las que miran la logística de otro origen: hoy quedan sin cumplir y así siguen.
  insert into public.fases_requisitos (fase_id, tipo, bloqueante, orden, notas, tipo_documento_id, min_archivos, max_archivos, formatos, clave_dato, config, espera_fase_id, espera_ambito)
  select (v_fases ->> q.fase_id::text)::uuid, q.tipo, q.bloqueante, q.orden, q.notas, coalesce((v_tipos ->> q.tipo_documento_id::text)::uuid, q.tipo_documento_id),
         q.min_archivos, q.max_archivos, q.formatos, q.clave_dato, q.config, q.espera_fase_id, q.espera_ambito
  from public.fases_requisitos q join public.fases f on f.id = q.fase_id where f.flujo_id = v_viejo;

  -- Los proyectos de sus vehículos, también los cerrados y los eliminados.
  update public.repuestos_proyectos p set flujo_id = v_nuevo
  from public.vehiculos v where v.id = p.vehiculo_id and v.origen_id = p_origen and p.flujo_id = v_viejo;
  update public.repuestos_items i set fase_id = (v_fases ->> i.fase_id::text)::uuid
  from public.repuestos_proyectos p where p.id = i.proyecto_id and p.flujo_id = v_nuevo and i.fase_id is not null;
  update public.historial_fases h
     set flujo_id = v_nuevo, de_fase_id = (v_fases ->> h.de_fase_id::text)::uuid, a_fase_id = (v_fases ->> h.a_fase_id::text)::uuid
  from public.repuestos_items i join public.repuestos_proyectos p on p.id = i.proyecto_id
  where h.repuesto_id = i.id and p.flujo_id = v_nuevo and h.flujo_id = v_viejo;
  update public.documentos d set tipo_documento_id = (v_tipos ->> d.tipo_documento_id::text)::uuid
  from public.repuestos_items i join public.repuestos_proyectos p on p.id = i.proyecto_id
  where d.repuesto_id = i.id and p.flujo_id = v_nuevo and v_tipos ? d.tipo_documento_id::text;

  -- Lo que su logística esperaba de los repuestos, en la copia.
  update public.fases_requisitos q set espera_fase_id = (v_fases ->> q.espera_fase_id::text)::uuid
  from public.fases f join public.flujos fl on fl.id = f.flujo_id
  where f.id = q.fase_id and fl.origen_id = p_origen and v_fases ? q.espera_fase_id::text;

  set constraints all immediate;
  alter table public.repuestos_items enable trigger trg_actualizado_en, enable trigger trg_auditar;
  alter table public.repuestos_proyectos enable trigger trg_actualizado_en;
  alter table public.documentos enable trigger trg_auditar, enable trigger trg_documento_exigido, enable trigger trg_documento_sellos, enable trigger trg_documento_version;
  alter table public.tipos_documento enable trigger trg_actualizado_en, enable trigger trg_tipo_documento_version;
  alter table public.fases enable trigger trg_actualizado_en, enable trigger trg_auditar, enable trigger trg_auditar_cambio, enable trigger trg_fase_situacion, enable trigger trg_fase_validar, enable trigger web_revalidar;
  alter table public.fases_requisitos enable trigger trg_auditar, enable trigger trg_fase_requisito_validar;
  alter table public.fases_transiciones enable trigger trg_auditar;
end;
$$;
comment on function public._repuestos_copiar_flujo_a_origen(uuid) is 'Interna: copia el flujo de repuestos sin vehículo al de repuestos (vacío) de un origen y le pasa los proyectos de sus vehículos con sus ítems, historial y documentos, sin tocar versiones, fase_desde ni auditoría. La usan la migración que la creó y su prueba; se va con el próximo aplastado (docs/PENDIENTES.md).';
revoke all on function public._repuestos_copiar_flujo_a_origen(uuid) from public, anon, authenticated, service_role;

do $$
declare
  v_viejo uuid; v_origenes uuid[]; v_origen uuid; v_items bigint; v_historial bigint; v_documentos bigint;
begin
  -- flujos_sin_vehiculo_unico.
  select f.id into v_viejo from public.flujos f where f.ambito = 'repuestos' and f.origen_repuestos_id is null;
  if v_viejo is null then
    insert into public.flujos (ambito, nombre) values ('repuestos', 'Repuestos sin vehículo') returning id into v_viejo;
  end if;
  select count(*) into v_items from public.repuestos_items i where i.fase_id is not null;
  select count(*) into v_historial from public.historial_fases h where h.repuesto_id is not null;
  select count(*) into v_documentos from public.documentos d where d.repuesto_id is not null;

  alter table public.repuestos_proyectos disable trigger trg_actualizado_en;
  alter table public.flujos disable trigger trg_flujo_version;
  update public.flujos set nombre = 'Repuestos sin vehículo' where id = v_viejo;
  update public.repuestos_proyectos set flujo_id = v_viejo;
  set constraints all immediate;
  alter table public.repuestos_proyectos enable trigger trg_actualizado_en;
  alter table public.flujos enable trigger trg_flujo_version;

  insert into public.flujos (ambito, origen_repuestos_id, nombre, activo)
  select 'repuestos', o.id, 'Repuestos ' || o.nombre, f.activo from public.origenes o cross join public.flujos f where f.id = v_viejo;
  -- La lista, antes del bucle: la función hace `alter table` y no admite un cursor abierto sobre lo que toca.
  v_origenes := coalesce((select array_agg(o.id order by o.orden, o.id) from public.origenes o), array[]::uuid[]);
  foreach v_origen in array v_origenes loop
    perform public._repuestos_copiar_flujo_a_origen(v_origen);
  end loop;

  -- Nada se pierde ni se cruza: si algo no cuadra, la migración entera se deshace.
  if v_items <> (select count(*) from public.repuestos_items i join public.repuestos_proyectos p on p.id = i.proyecto_id
                   join public.fases f on f.id = i.fase_id and f.flujo_id = p.flujo_id) then
    raise exception 'Un ítem quedó sin fase o en una fase de otro flujo.';
  end if;
  if v_historial <> (select count(*) from public.historial_fases h join public.repuestos_items i on i.id = h.repuesto_id
                       join public.repuestos_proyectos p on p.id = i.proyecto_id and p.flujo_id = h.flujo_id
                       join public.fases a on a.id = h.a_fase_id and a.flujo_id = h.flujo_id
                       left join public.fases de on de.id = h.de_fase_id
                      where h.de_fase_id is null or de.flujo_id = h.flujo_id) then
    raise exception 'Un movimiento quedó en un flujo que no es el de su proyecto.';
  end if;
  if v_documentos <> (select count(*) from public.documentos d join public.tipos_documento t on t.id = d.tipo_documento_id
                        join public.repuestos_items i on i.id = d.repuesto_id join public.repuestos_proyectos p on p.id = i.proyecto_id
                       where t.flujo_id is null or t.flujo_id = p.flujo_id) then
    raise exception 'Un documento quedó con un tipo que no es del flujo de su proyecto.';
  end if;
  if exists (select 1 from public.repuestos_proyectos p join public.vehiculos v on v.id = p.vehiculo_id join public.flujos f on f.id = p.flujo_id
              where f.origen_repuestos_id is distinct from v.origen_id) then
    raise exception 'Un proyecto quedó fuera del flujo del origen de su vehículo.';
  end if;
end;
$$;

alter table public.repuestos_proyectos alter column flujo_id set not null;
-- El listado de un flujo (numero desc) y la llave foránea; los abiertos, para saber si quedan y contarlos con tope.
create index repuestos_proyectos_flujo_idx on public.repuestos_proyectos (flujo_id, numero desc);
create index repuestos_proyectos_flujo_abiertos_idx on public.repuestos_proyectos (flujo_id) where cerrado_en is null and eliminado_en is null;

-- ── 3. El flujo de cada proyecto ───────────────────────────────────────────────────────────────────────────────────────────────────

create function public.repuesto_proyecto_flujo() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.flujo_id is null then
    -- vehiculos_pkey y flujos_origen_repuestos_unico; sin vehículo, flujos_sin_vehiculo_unico.
    if new.vehiculo_id is not null then
      select f.id into new.flujo_id from public.vehiculos v join public.flujos f on f.origen_repuestos_id = v.origen_id where v.id = new.vehiculo_id;
    else
      select f.id into new.flujo_id from public.flujos f where f.ambito = 'repuestos' and f.origen_repuestos_id is null;
    end if;
  end if;
  return new;
end;
$$;
comment on function public.repuesto_proyecto_flujo() is 'Trigger: el flujo de un proyecto de repuestos al crearlo, el de repuestos del origen de su vehículo o el de los proyectos sin vehículo. Después no cambia.';
revoke all on function public.repuesto_proyecto_flujo() from public, anon, authenticated;
create trigger trg_repuesto_proyecto_flujo before insert on public.repuestos_proyectos for each row execute function public.repuesto_proyecto_flujo();

CREATE OR REPLACE FUNCTION "public"."_repuesto_fase_de_entrada"("p_item" "uuid") RETURNS "uuid"
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare v_iniciales uuid[]; f public.fases;
begin
  select array_agg(fa.id) into v_iniciales
  from public.repuestos_items i
  join public.repuestos_proyectos pr on pr.id = i.proyecto_id
  join public.fases fa on fa.flujo_id = pr.flujo_id
  where i.id = p_item and fa.es_inicial and fa.activa;
  if coalesce(cardinality(v_iniciales), 0) <> 1 then return null; end if;
  select * into f from public.fases where id = v_iniciales[1];
  if f.nota_obligatoria then return null; end if;
  if exists (select 1 from public.evaluar_requisitos(null, p_item, f.id) e where e.bloqueante and not e.cumplido) then return null; end if;
  if exists (select 1 from public.fases_roles fr where fr.fase_id = f.id)
     and not exists (
       select 1 from public.fases_roles fr join public.usuarios_roles ur on ur.rol_id = fr.rol_id
       where fr.fase_id = f.id and ur.usuario_id = (select auth.uid())) then
    return null;
  end if;
  return f.id;
end;
$$;

CREATE OR REPLACE FUNCTION "public"."_dinero_regla_activa"("p_vehiculo" "uuid", "p_repuesto" "uuid", "p_regla" "text") RETURNS boolean
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
  select coalesce(case
    when p_vehiculo is not null then (
      select public.flujo_regla_activa(coalesce(f.flujo_id, (select fl.id from public.flujos fl where fl.ambito = 'vehiculos' and fl.origen_id = v.origen_id)), p_regla)
        from public.vehiculos v left join public.fases f on f.id = v.fase_id
       where v.id = p_vehiculo)
    when p_repuesto is not null then (
      select public.flujo_regla_activa(coalesce(f.flujo_id, (select pr.flujo_id from public.repuestos_proyectos pr where pr.id = r.proyecto_id)), p_regla)
        from public.repuestos_items r left join public.fases f on f.id = r.fase_id
       where r.id = p_repuesto)
  end, false);
$$;

CREATE OR REPLACE FUNCTION "public"."_documento_tipo_de"("p_vehiculos" "uuid"[], "p_repuesto" "uuid", "p_tipo" "uuid") RETURNS "public"."tipos_documento"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
declare td public.tipos_documento;
begin
  select * into td from public.tipos_documento t where t.id = p_tipo and t.activo;
  if not found
     or (td.flujo_id is not null and p_repuesto is not null
         and not exists (select 1 from public.repuestos_items i join public.repuestos_proyectos pr on pr.id = i.proyecto_id
                         where i.id = p_repuesto and pr.flujo_id = td.flujo_id))
     or (td.flujo_id is not null and p_repuesto is null
         and exists (select 1 from unnest(p_vehiculos) u join public.vehiculos v on v.id = u
                     where not exists (select 1 from public.flujos f where f.id = td.flujo_id and f.origen_id = v.origen_id))) then
    raise exception 'Ese tipo de documento no existe o no es de este flujo.' using errcode = '22023', hint = 'tipo';
  end if;
  return td;
end;
$$;

CREATE OR REPLACE FUNCTION "public"."_transporte_unidad"("p_vehiculo" "uuid", "p_repuesto" "uuid", "p_bloquear" boolean, OUT "flujo" "uuid", OUT "fase_id" "uuid", OUT "titulo" "text") RETURNS "record"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
  if p_vehiculo is not null then
    if p_bloquear then
      select f.id, v.fase_id, v.titulo into flujo, fase_id, titulo
        from public.vehiculos v left join public.flujos f on f.origen_id = v.origen_id
       where v.id = p_vehiculo and v.eliminado_en is null
         for share of v;
    else
      select f.id, v.fase_id, v.titulo into flujo, fase_id, titulo
        from public.vehiculos v left join public.flujos f on f.origen_id = v.origen_id
       where v.id = p_vehiculo and v.eliminado_en is null;
    end if;
  elsif p_bloquear then
    select pr.flujo_id, i.fase_id, i.descripcion into flujo, fase_id, titulo
      from public.repuestos_items i join public.repuestos_proyectos pr on pr.id = i.proyecto_id
     where i.id = p_repuesto and i.eliminado_en is null
       for share of i;
  else
    select pr.flujo_id, i.fase_id, i.descripcion into flujo, fase_id, titulo
      from public.repuestos_items i join public.repuestos_proyectos pr on pr.id = i.proyecto_id
     where i.id = p_repuesto and i.eliminado_en is null;
  end if;
  if not found then
    raise exception 'Esa unidad ya no existe o está en la papelera. Recarga.' using errcode = 'PT409';
  end if;
end;
$$;

CREATE OR REPLACE FUNCTION "public"."_embarque_validar"("p_origen" "uuid", "o" "public"."datos_de_transporte", "n" "public"."datos_de_transporte") RETURNS "void"
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare v_flujo uuid; c record;
begin
  if p_origen is null then
    select f.id into v_flujo from public.flujos f where f.ambito = 'repuestos' and f.origen_repuestos_id is null;  -- flujos_sin_vehiculo_unico
  else
    select f.id into v_flujo from public.flujos f where f.ambito = 'vehiculos' and f.origen_id = p_origen;          -- flujos_origen_unico
  end if;
  for c in
    select * from (values
      ('naviera_id', 'naviera', n.naviera_id, o.naviera_id, 'Esa naviera'),
      ('puerto_origen_id', 'puerto_origen', n.puerto_origen_id, o.puerto_origen_id, 'Ese puerto de origen'),
      ('puerto_destino_id', 'puerto_destino', n.puerto_destino_id, o.puerto_destino_id, 'Ese puerto de destino')
    ) x (campo, tipo, nuevo, viejo, sujeto)
    where x.nuevo is not null and x.nuevo is distinct from x.viejo
  loop
    if c.tipo = 'naviera' then
      if not exists (select 1 from public.navieras v where v.id = c.nuevo and v.activo) then
        raise exception '% no existe o está inactiva.', c.sujeto using errcode = '22023', hint = c.campo;
      end if;
      if exists (select 1 from public.navieras v where v.id = c.nuevo and v.origen_id is not null and v.origen_id is distinct from p_origen) then
        raise exception '% es de otro origen.', c.sujeto using errcode = '22023', hint = c.campo;
      end if;
      if exists (select 1 from public.flujos_transporte_oferta t where t.flujo_id = v_flujo and t.tipo = 'naviera')
         and not exists (select 1 from public.flujos_transporte_oferta t where t.flujo_id = v_flujo and t.tipo = 'naviera' and t.naviera_id = c.nuevo) then
        raise exception '% no se ofrece en este origen.', c.sujeto using errcode = '23514', hint = c.campo;
      end if;
    else
      if not exists (select 1 from public.puertos v where v.id = c.nuevo and v.activo) then
        raise exception '% no existe o está inactivo.', c.sujeto using errcode = '22023', hint = c.campo;
      end if;
      if exists (select 1 from public.puertos v where v.id = c.nuevo and v.origen_id is not null and v.origen_id is distinct from p_origen) then
        raise exception '% es de otro origen.', c.sujeto using errcode = '22023', hint = c.campo;
      end if;
      if exists (select 1 from public.flujos_transporte_oferta t where t.flujo_id = v_flujo and t.tipo = c.tipo)
         and not exists (select 1 from public.flujos_transporte_oferta t where t.flujo_id = v_flujo and t.tipo = c.tipo and t.puerto_id = c.nuevo) then
        raise exception '% no se ofrece en este origen.', c.sujeto using errcode = '23514', hint = c.campo;
      end if;
    end if;
  end loop;
  if (n.zarpe_el, n.eta_el, n.arribo_el) is distinct from (o.zarpe_el, o.eta_el, o.arribo_el) then
    if n.eta_el < n.zarpe_el then
      raise exception 'La ETA no puede ser antes del zarpe.' using errcode = '22023', hint = 'eta_el';
    end if;
    if n.arribo_el < n.zarpe_el then
      raise exception 'El arribo no puede ser antes del zarpe.' using errcode = '22023', hint = 'arribo_el';
    end if;
  end if;
end;
$$;

CREATE OR REPLACE FUNCTION "public"."previsualizar_cambio_fase"("p_vehiculo" "uuid", "p_repuesto" "uuid", "p_fase_destino" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
  v_flujo uuid; v_actual uuid; v_destino public.fases; motivos text[] := '{}'::text[]; codigos text[] := '{}'::text[]; req jsonb; faltan jsonb; v_nota boolean;
begin
  if num_nonnulls(p_vehiculo, p_repuesto) <> 1 then raise exception 'Una unidad por vez.' using errcode = '22023', hint = 'unidad'; end if;
  if p_vehiculo is not null then
    select f.id, v.fase_id into v_flujo, v_actual from public.vehiculos v join public.flujos f on f.origen_id = v.origen_id
     where v.id = p_vehiculo and v.eliminado_en is null;
  else
    select pr.flujo_id, i.fase_id into v_flujo, v_actual from public.repuestos_items i join public.repuestos_proyectos pr on pr.id = i.proyecto_id
     where i.id = p_repuesto and i.eliminado_en is null;
  end if;
  if v_flujo is null or not public.puede_unidad(p_vehiculo, p_repuesto, 'logistica.ver', 'repuestos.ver') then
    return jsonb_build_object('ok', false, 'motivos', array[public._unidad_sin_acceso(p_vehiculo)], 'codigos', array['acceso'], 'fase_actual', null,
      'requisitos', '[]'::jsonb, 'faltan', '[]'::jsonb, 'nota_obligatoria', false);
  end if;
  select * into v_destino from public.fases where id = p_fase_destino;
  if v_destino.id is null or v_destino.flujo_id <> v_flujo then
    motivos := array_append(motivos, 'La fase destino no pertenece a este flujo.'); codigos := array_append(codigos, 'transicion');
  end if;
  if v_destino.id is not null and not v_destino.activa then
    motivos := array_append(motivos, 'La fase destino está jubilada.'); codigos := array_append(codigos, 'transicion');
  end if;
  if v_actual is null and v_destino.id is not null and not v_destino.es_inicial then
    motivos := array_append(motivos, 'La primera fase tiene que ser una inicial.'); codigos := array_append(codigos, 'transicion');
  end if;
  if v_actual is not null and v_destino.id is not null
     and not exists (select 1 from public.fases_transiciones where de_fase_id = v_actual and a_fase_id = v_destino.id) then
    motivos := array_append(motivos, 'No hay transición desde la fase actual.'); codigos := array_append(codigos, 'transicion');
  end if;
  if v_destino.id is not null and not public._puede_mover(v_flujo, v_actual, v_destino.id) then
    motivos := array_append(motivos, 'Tu rol no puede mover a esta fase.'); codigos := array_append(codigos, 'rol');
  end if;
  select jsonb_agg(to_jsonb(e)), jsonb_agg(to_jsonb(e)) filter (where e.bloqueante and not e.cumplido)
    into req, faltan from public.evaluar_requisitos(p_vehiculo, p_repuesto, p_fase_destino) e;
  if faltan is not null then
    motivos := array_append(motivos, ('Faltan ' || jsonb_array_length(faltan) || ' requisito(s) bloqueante(s).')); codigos := array_append(codigos, 'requisitos');
  end if;
  v_nota := coalesce(v_destino.nota_obligatoria, false)
    or exists (select 1 from public.fases_transiciones t where t.de_fase_id = v_actual and t.a_fase_id = p_fase_destino and t.nota_obligatoria);
  return jsonb_build_object('ok', coalesce(array_length(motivos, 1), 0) = 0, 'motivos', motivos, 'codigos', codigos, 'fase_actual', v_actual,
    'requisitos', coalesce(req, '[]'::jsonb), 'faltan', coalesce(faltan, '[]'::jsonb), 'nota_obligatoria', v_nota);
end;
$$;

-- ── 4. Permisos del flujo y textos ─────────────────────────────────────────────────────────────────────────────────────────────────

create or replace function public.puede_configurar_flujo(p_flujo uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  -- El de un origen (logística o repuestos) con flujos.configurar en ese origen, que aquí nunca es nulo; el de los proyectos sin vehículo, con repuestos.configurar.
  select exists (
    select 1 from public.flujos f where f.id = p_flujo
      and case when coalesce(f.origen_id, f.origen_repuestos_id) is null then public.tiene_permiso('repuestos.configurar')
               else public.tiene_permiso('flujos.configurar', coalesce(f.origen_id, f.origen_repuestos_id)) end
  );
$$;

CREATE OR REPLACE FUNCTION "public"."_tipo_documento_exigir_permiso"("p_flujo" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" STABLE
    SET "search_path" TO ''
    AS $$
begin
  if p_flujo is null then
    perform public.assert_permiso('logistica.catalogos.gestionar');
    return;
  end if;
  perform public.assert_activo();
  if not (public.puede_configurar_flujo(p_flujo)
          or exists (select 1 from public.flujos f                                                      -- flujos_pkey
                      where f.id = p_flujo and coalesce(f.origen_id, f.origen_repuestos_id) is not null
                        and public.tiene_permiso('logistica.catalogos.gestionar', coalesce(f.origen_id, f.origen_repuestos_id)))) then
    raise exception 'No puedes configurar los tipos de documento de este flujo.' using errcode = '42501';
  end if;
end;
$$;

CREATE OR REPLACE FUNCTION "public"."_tipo_documento_repetido"("p_nombre" "text", "p_flujo" "uuid") RETURNS "text"
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
  select 'Ya hay un tipo de documento «' || p_nombre || '» '
         || case when p_flujo is null then 'compartido con todos los orígenes.'
                 when f.ambito = 'repuestos' then coalesce('en los repuestos de ' || o.nombre || '.', 'en el flujo de repuestos sin vehículo.')
                 else 'en ' || coalesce(o.nombre, 'este flujo') || '.' end
    from (select 1) x
    left join public.flujos f on f.id = p_flujo                                                        -- flujos_pkey
    left join public.origenes o on o.id = coalesce(f.origen_id, f.origen_repuestos_id);                -- origenes_pkey
$$;

-- ── 5. Esperas y copia entre flujos ────────────────────────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION "public"."fase_requisito_validar"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
  v_flujo uuid;
  v_ambito public.ambito_flujo;
  v_ambito_espera public.ambito_flujo;
  v_origen uuid;
  v_origen_espera uuid;
  v_espera_activa boolean;
  v_formatos text[];
  v_mira_dato boolean;
  v_mira_documento boolean;
  v_mira_espera boolean;
begin
  if tg_op = 'INSERT' then
    v_mira_dato := true;
    v_mira_documento := true;
    v_mira_espera := true;
  else
    v_mira_dato := new.fase_id is distinct from old.fase_id or new.tipo is distinct from old.tipo
      or new.clave_dato is distinct from old.clave_dato or new.config is distinct from old.config;
    v_mira_documento := new.fase_id is distinct from old.fase_id or new.tipo is distinct from old.tipo
      or new.tipo_documento_id is distinct from old.tipo_documento_id or new.formatos is distinct from old.formatos;
    v_mira_espera := new.fase_id is distinct from old.fase_id or new.tipo is distinct from old.tipo
      or new.espera_fase_id is distinct from old.espera_fase_id or new.espera_ambito is distinct from old.espera_ambito;
  end if;
  v_mira_dato := v_mira_dato and new.tipo = 'dato';
  v_mira_documento := v_mira_documento and new.tipo = 'documento';
  v_mira_espera := v_mira_espera and new.tipo = 'espera';

  select f.flujo_id, fl.ambito, coalesce(fl.origen_id, fl.origen_repuestos_id) into v_flujo, v_ambito, v_origen
  from public.fases f join public.flujos fl on fl.id = f.flujo_id where f.id = new.fase_id;

  if v_mira_dato then
    if not (new.clave_dato = any (public.claves_dato_requisito(v_ambito))) then
      raise exception 'Clave de dato desconocida para este flujo: %', new.clave_dato using errcode = '22023', hint = 'clave_dato';
    end if;
    if new.clave_dato = 'pagos.umbral_pct' and coalesce((new.config ->> 'pct')::numeric, -1) not between 0 and 100 then
      raise exception 'pagos.umbral_pct necesita config.pct entre 0 y 100' using errcode = '22023', hint = 'config';
    end if;
  end if;

  if v_mira_documento then
    select formatos into v_formatos from public.tipos_documento where id = new.tipo_documento_id for share;
    if new.formatos is not null and not (new.formatos <@ v_formatos) then
      raise exception 'Los formatos del requisito deben estar entre los del tipo de documento.' using errcode = '22023', hint = 'formatos';
    end if;
    if exists (select 1 from public.tipos_documento td where td.id = new.tipo_documento_id and td.flujo_id is not null and td.flujo_id <> v_flujo) then
      raise exception 'El tipo de documento pertenece a otro flujo.' using errcode = '22023', hint = 'tipo_documento_id';
    end if;
  end if;

  if v_mira_espera then
    if not public.flujo_regla_activa(v_flujo, 'esperas') then
      raise exception 'Las esperas están apagadas en este flujo.' using errcode = '23514', hint = 'espera_fase_id';
    end if;
    select fl.ambito, f.activa, coalesce(fl.origen_id, fl.origen_repuestos_id) into v_ambito_espera, v_espera_activa, v_origen_espera
    from public.fases f join public.flujos fl on fl.id = f.flujo_id where f.id = new.espera_fase_id;
    if v_ambito_espera = v_ambito then
      raise exception 'Una espera apunta a una fase de OTRO flujo (vehículos ↔ repuestos).' using errcode = '22023', hint = 'espera_fase_id';
    end if;
    -- Las guardadas no se revalidan (`v_mira_espera`): sólo la nueva o la que cambia.
    if v_origen is null then
      raise exception 'Un proyecto sin vehículo no espera a ninguno: este flujo no admite esperas.' using errcode = '22023', hint = 'espera_fase_id';
    end if;
    if v_origen_espera is distinct from v_origen then
      raise exception 'Una espera apunta a una fase del mismo origen.' using errcode = '22023', hint = 'espera_fase_id';
    end if;
    if not v_espera_activa then
      raise exception 'No se puede esperar a una fase jubilada.' using errcode = '22023', hint = 'espera_fase_id';
    end if;
    if (v_ambito = 'vehiculos' and new.espera_ambito <> 'hijos') or (v_ambito = 'repuestos' and new.espera_ambito <> 'padre') then
      raise exception 'Un vehículo espera a sus hijos (repuestos); un repuesto espera a su padre (vehículo).' using errcode = '22023', hint = 'espera_fase_id';
    end if;
  end if;
  return new;
end $$;

CREATE OR REPLACE FUNCTION "public"."flujo_copiar_fases"("p_flujo" "uuid", "p_actualizado_en_esperado" timestamp with time zone, "p_desde" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
  v_destino public.flujos;
  v_ambito_desde public.ambito_flujo;
  v_origen uuid;
  v_subasta boolean;
  v_esperas boolean;
  v_tope_saltado constant int := 50;
  v_tope_tipos constant int := public._tipos_documento_tope();
  v_fases jsonb;
  v_salidas jsonb;
  v_tipos jsonb := '{}'::jsonb;
  v_saltado jsonb := '[]'::jsonb;
  v_n_fases int := 0;
  v_n_salidas int := 0;
  v_n_req int := 0;
  v_n_tipos int := 0;
  v_n_existentes int;
  v_reusado uuid;
  v_nuevo uuid;
  v_tipo uuid;
  v_formatos text[];
  v_motivo text;
  v_version timestamptz;
  t record;
  r record;
begin
  -- Forma. Los textos los pone la app según código y hint (sólo el PT409 se muestra tal cual).
  if p_desde is null or p_desde = p_flujo then
    raise exception 'Elige otro flujo de donde copiar.' using errcode = '22023', hint = 'desde';
  end if;
  select fl.ambito into v_ambito_desde from public.flujos fl where fl.id = p_desde;
  if not found then
    raise exception 'Ese flujo no se puede copiar.' using errcode = '22023', hint = 'desde';
  end if;
  if p_flujo is null or not exists (select 1 from public.flujos where id = p_flujo) then
    raise exception 'Este flujo ya no existe. Recarga e intenta de nuevo.' using errcode = 'PT409';
  end if;

  -- Los dos permisos antes de todo candado: quien no puede no espera ni hace esperar.
  if not public.puede_configurar_flujo(p_flujo) then
    raise exception 'No tienes permiso para configurar este flujo.' using errcode = '42501';
  end if;
  if not public.puede_configurar_flujo(p_desde) then
    raise exception 'No tienes permiso para configurar el flujo de donde copias.' using errcode = '42501', hint = 'desde';
  end if;

  -- Candados en orden de id: dos copias cruzadas (A→B y B→A) no se bloquean entre sí. El de donde se copia, `for share`: frena a quien lo
  -- edita (`_flujo_para_editar` toma `for no key update`) mientras dura la copia; el destino, con el contrato de siempre.
  if p_desde < p_flujo then
    perform 1 from public.flujos where id = p_desde for share;
  end if;
  v_destino := public._flujo_para_editar(p_flujo, p_actualizado_en_esperado);
  if p_desde > p_flujo then
    perform 1 from public.flujos where id = p_desde for share;
  end if;

  -- Estado, ya con los candados.
  if v_destino.ambito <> v_ambito_desde then
    raise exception 'Sólo se copian fases entre dos flujos de logística o entre dos de repuestos.' using errcode = '22023', hint = 'destino';
  end if;
  v_origen := coalesce(v_destino.origen_id, v_destino.origen_repuestos_id);
  -- fases_flujo_id_nombre_key (flujo_id primero). También las jubiladas: «sin fases» es ninguna fila.
  if exists (select 1 from public.fases where flujo_id = p_flujo) then
    raise exception 'Este flujo ya tiene fases.' using errcode = '23514', hint = 'destino';
  end if;
  if not exists (select 1 from public.fases where flujo_id = p_desde and activa) then
    raise exception 'Ese flujo no tiene fases para copiar.' using errcode = '22023', hint = 'desde';
  end if;
  v_subasta := public._flujo_de_subasta(p_flujo);
  v_esperas := public.flujo_regla_activa(p_desde, 'esperas');

  -- 1. Las reglas, antes que las fases (`fase_validar` y `fase_requisito_validar` las miran): el destino queda con exactamente las del origen.
  -- Apagar o borrar una regla del destino no choca con `flujo_regla_apagar_validar`: sin fases no hay uso.
  delete from public.flujos_reglas d
   where d.flujo_id = p_flujo
     and not exists (select 1 from public.flujos_reglas o where o.flujo_id = p_desde and o.regla = d.regla);
  insert into public.flujos_reglas (flujo_id, regla, activa)
  select p_flujo, o.regla, o.activa from public.flujos_reglas o where o.flujo_id = p_desde
  on conflict (flujo_id, regla) do update set activa = excluded.activa;

  -- 2. Los tipos «Sólo de este flujo», todos (activos o no) y en su orden. El candado y la regla del nombre, los de `tipo_documento_crear`
  -- (`_tipo_documento_nombre_libre`): un nombre que ya está en el destino, o en uno de la empresa activo si el tipo es activo, se reusa y se dice.
  lock table public.tipos_documento in share row exclusive mode;
  -- tipos_documento_flujo_clave_key (flujo_id primero); a lo sumo el tope + 1.
  select count(*) into v_n_existentes
    from (select 1 from public.tipos_documento x where x.flujo_id = p_flujo limit v_tope_tipos + 1) q;
  for t in
    select x.* from public.tipos_documento x where x.flujo_id = p_desde order by x.orden, x.id limit v_tope_tipos + 1
  loop
    select x.id into v_reusado
      from public.tipos_documento x
     where (x.flujo_id = p_flujo or (t.activo and x.flujo_id is null and x.activo))
       and public._catalogo_clave(x.nombre) = public._catalogo_clave(t.nombre)
     order by (x.flujo_id is null), x.id
     limit 1;
    if v_reusado is not null then
      v_tipos := v_tipos || jsonb_build_object(t.id::text, v_reusado);
      v_saltado := v_saltado || jsonb_build_array(jsonb_build_object('motivo', 'tipo_documento_reusado', 'nombre', t.nombre));
    else
      if v_n_existentes + v_n_tipos >= v_tope_tipos then
        raise exception 'No caben más tipos de documento en este flujo.' using errcode = '22023', hint = 'tipos_documento';
      end if;
      v_nuevo := gen_random_uuid();
      insert into public.tipos_documento (id, flujo_id, nombre, descripcion, activo, orden, visible_portal_permitido, proposito,
                                          modo_vencimiento, vigencia_dias, aviso_dias, formatos)
      values (v_nuevo, p_flujo, t.nombre, t.descripcion, t.activo, t.orden, t.visible_portal_permitido, null,
              t.modo_vencimiento, t.vigencia_dias, t.aviso_dias, t.formatos);
      v_tipos := v_tipos || jsonb_build_object(t.id::text, v_nuevo);
      v_n_tipos := v_n_tipos + 1;
    end if;
  end loop;

  -- 3. Las fases activas, con id nuevo y todas sus columnas. «Es la subasta» sólo si el destino es un origen de subasta; si no, se dice.
  select coalesce(jsonb_object_agg(f.id::text, gen_random_uuid()), '{}'::jsonb) into v_fases
    from public.fases f where f.flujo_id = p_desde and f.activa;
  if not v_subasta then
    v_saltado := v_saltado || coalesce((
      select jsonb_agg(jsonb_build_object('motivo', 'subasta', 'nombre', f.nombre) order by f.orden, f.id)
        from public.fases f where f.flujo_id = p_desde and f.activa and f.es_subasta), '[]'::jsonb);
  end if;
  insert into public.fases (id, flujo_id, nombre, descripcion, color, icono, orden, es_inicial, es_final, activa, es_logistica, demora_dias,
                            alerta_cada_horas, nota_obligatoria, permite_contenedor, permite_aduana, cuenta_llegada_repuestos, publica_web,
                            visible_portal, alias_portal, descripcion_portal, es_subasta, posicion_x, posicion_y)
  select (v_fases ->> f.id::text)::uuid, p_flujo, f.nombre, f.descripcion, f.color, f.icono, f.orden, f.es_inicial, f.es_final, true,
         f.es_logistica, f.demora_dias, f.alerta_cada_horas, f.nota_obligatoria, f.permite_contenedor, f.permite_aduana,
         f.cuenta_llegada_repuestos, f.publica_web, f.visible_portal, f.alias_portal, f.descripcion_portal, f.es_subasta and v_subasta,
         f.posicion_x, f.posicion_y
    from public.fases f
   where f.flujo_id = p_desde and f.activa
   order by f.orden, f.id;
  get diagnostics v_n_fases = row_count;

  -- 4. Los roles de cada fase (fases_roles_pkey, fase_id primero).
  insert into public.fases_roles (fase_id, rol_id)
  select (v_fases ->> fr.fase_id::text)::uuid, fr.rol_id
    from public.fases_roles fr join public.fases f on f.id = fr.fase_id
   where f.flujo_id = p_desde and f.activa;

  -- 5. Las salidas entre fases activas (fases_transiciones_flujo_id_idx) y sus roles. Las que van a una jubilada no se copian.
  select coalesce(jsonb_object_agg(s.id::text, gen_random_uuid()), '{}'::jsonb) into v_salidas
    from public.fases_transiciones s
   where s.flujo_id = p_desde and v_fases ? s.de_fase_id::text and v_fases ? s.a_fase_id::text;
  insert into public.fases_transiciones (id, flujo_id, de_fase_id, a_fase_id, accion, nota_obligatoria)
  select (v_salidas ->> s.id::text)::uuid, p_flujo, (v_fases ->> s.de_fase_id::text)::uuid, (v_fases ->> s.a_fase_id::text)::uuid,
         s.accion, s.nota_obligatoria
    from public.fases_transiciones s
   where s.flujo_id = p_desde and v_salidas ? s.id::text;
  get diagnostics v_n_salidas = row_count;
  insert into public.fases_transiciones_roles (transicion_id, rol_id)
  select (v_salidas ->> sr.transicion_id::text)::uuid, sr.rol_id
    from public.fases_transiciones_roles sr join public.fases_transiciones s on s.id = sr.transicion_id
   where s.flujo_id = p_desde and v_salidas ? s.id::text;

  -- 6. Los requisitos de las fases activas (fases_requisitos_fase_id_idx), en su orden. Un documento del flujo apunta al tipo copiado (o al
  -- reusado: si sus formatos no caben, el requisito queda sin acotar); uno de la empresa, al mismo. Una espera que el destino no aceptaría
  -- se filtra antes del insert y se dice: así no sale un 23514 crudo a mitad de la copia.
  for r in
    select q.*, f.nombre as fase_nombre, fe.activa as esperada_activa, fle.ambito as esperada_ambito,
           coalesce(fle.origen_id, fle.origen_repuestos_id) as esperada_origen
      from public.fases f
      join public.fases_requisitos q on q.fase_id = f.id
      left join public.fases fe on fe.id = q.espera_fase_id
      left join public.flujos fle on fle.id = fe.flujo_id
     where f.flujo_id = p_desde and f.activa
     order by f.orden, f.id, q.orden, q.id
  loop
    v_motivo := null;
    v_tipo := r.tipo_documento_id;
    v_formatos := r.formatos;
    if r.tipo = 'espera' then
      v_motivo := case
        when not v_esperas then 'espera_apagada'
        when not r.esperada_activa then 'espera_jubilada'
        when r.esperada_ambito = v_destino.ambito or v_origen is null or r.esperada_origen is distinct from v_origen then 'espera_otro_flujo'
      end;
    elsif r.tipo = 'documento' then
      v_tipo := coalesce((v_tipos ->> r.tipo_documento_id::text)::uuid, r.tipo_documento_id);
      if v_formatos is not null
         and not (v_formatos <@ (select x.formatos from public.tipos_documento x where x.id = v_tipo)) then
        v_formatos := null;
      end if;
    end if;
    if v_motivo is not null then
      v_saltado := v_saltado || jsonb_build_array(jsonb_build_object('motivo', v_motivo, 'nombre', r.fase_nombre));
      continue;
    end if;
    insert into public.fases_requisitos (fase_id, tipo, bloqueante, orden, notas, tipo_documento_id, min_archivos, max_archivos, formatos,
                                         clave_dato, config, espera_fase_id, espera_ambito)
    values ((v_fases ->> r.fase_id::text)::uuid, r.tipo, r.bloqueante, r.orden, r.notas, v_tipo, r.min_archivos, r.max_archivos, v_formatos,
            r.clave_dato, r.config, r.espera_fase_id, r.espera_ambito);
    v_n_req := v_n_req + 1;
  end loop;

  -- 7. La actividad y la versión.
  perform public.registrar_actividad('flujo.copiado', 'flujos', p_flujo::text, null, null,
    jsonb_build_object('desde', p_desde, 'fases', v_n_fases, 'saltados', jsonb_array_length(v_saltado)));
  v_version := public._flujo_tocar(p_flujo);
  return jsonb_build_object(
    'version', v_version,
    'copiado', jsonb_build_object('fases', v_n_fases, 'salidas', v_n_salidas, 'requisitos', v_n_req, 'tipos_documento', v_n_tipos),
    'saltado', coalesce((select jsonb_agg(e.valor order by e.i)
                           from jsonb_array_elements(v_saltado) with ordinality as e(valor, i)
                          where e.i <= v_tope_saltado), '[]'::jsonb),
    'saltado_hay_mas', jsonb_array_length(v_saltado) > v_tope_saltado);
end $$;

-- ── 6. El origen ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION "public"."origen_crear_flujo"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare v_flujo uuid;
begin
  insert into public.flujos (ambito, origen_id, nombre) values ('vehiculos', new.id, 'Logística ' || new.nombre) returning id into v_flujo;
  insert into public.flujos_reglas (flujo_id, regla, activa)
  select v_flujo, r, true from unnest(array['logistica', 'alerta_demora', 'vitrina_web', 'portal_cliente', 'transporte', 'contenedor', 'gastos', 'pagos', 'esperas']) r;
  if new.tipo = 'subasta' then
    insert into public.flujos_reglas (flujo_id, regla, activa) values (v_flujo, 'aduana', true);
  end if;
  -- El de repuestos nace sin fases y apagado (`origenes.usa_repuestos` es falso al crear).
  insert into public.flujos (ambito, origen_repuestos_id, nombre) values ('repuestos', new.id, 'Repuestos ' || new.nombre) returning id into v_flujo;
  insert into public.flujos_reglas (flujo_id, regla, activa)
  select v_flujo, r, true from unnest(array['logistica', 'alerta_demora', 'transporte', 'contenedor', 'gastos', 'pagos', 'esperas']) r;
  return new;
end;
$$;

CREATE OR REPLACE FUNCTION "public"."origen_guardar"("p_origen" "uuid", "p_actualizado_en_esperado" timestamp with time zone, "p_nombre" "text" DEFAULT NULL::"text", "p_sustantivo" "text" DEFAULT NULL::"text", "p_genero" "public"."genero_gramatical" DEFAULT NULL::"public"."genero_gramatical", "p_color" "text" DEFAULT NULL::"text", "p_activo" boolean DEFAULT NULL::boolean, "p_apibara_plataformas" "text"[] DEFAULT NULL::"text"[]) RETURNS timestamp with time zone
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $_$
declare
  v public.origenes; v_nombre text; v_color text; v_nueva timestamptz;
begin
  perform public.assert_permiso('origenes.gestionar');
  select * into v from public.origenes o where o.id = p_origen for update;
  if not found then raise exception 'Ese origen ya no existe.' using errcode = 'PT409'; end if;
  perform public._exigir_version(v.actualizado_en, p_actualizado_en_esperado, 'Otra persona cambió este origen mientras lo editabas.');

  v_nombre := case when p_nombre is null then v.nombre else public._origen_nombre_valido(p_nombre, 'el nombre del origen', 60) end;
  v_color := lower(coalesce(p_color, v.color));
  if v_color !~ '^#[0-9a-f]{6}$' then
    raise exception 'El color tiene que ser un valor hexadecimal como #465fff.';
  end if;
  if p_apibara_plataformas is not null then
    if v.tipo <> 'subasta' and cardinality(p_apibara_plataformas) > 0 then
      raise exception 'Las plataformas de apibara sólo se eligen en un origen de subasta.';
    end if;
    if exists (select 1 from unnest(p_apibara_plataformas) x where x !~ '^[a-z][a-z0-9_]{1,20}$') then
      raise exception 'Una plataforma de apibara no es válida.';
    end if;
  end if;

  begin
    update public.origenes o set
      nombre = v_nombre,
      sustantivo = case when p_sustantivo is null then o.sustantivo else lower(public._origen_nombre_valido(p_sustantivo, 'el sustantivo de lo que entra', 30)) end,
      genero = coalesce(p_genero, o.genero),
      color = v_color,
      activo = coalesce(p_activo, o.activo),
      apibara_plataformas = coalesce(p_apibara_plataformas, o.apibara_plataformas)
    where o.id = p_origen
    returning o.actualizado_en into v_nueva;
  exception when unique_violation then
    raise exception 'Ya existe un origen llamado «%».', v_nombre using errcode = '23505';
  end;

  -- Los flujos nacen llamándose «Logística <origen>» y «Repuestos <origen>»: si seguían así, acompañan al nombre nuevo.
  if v_nombre <> v.nombre then
    update public.flujos f set nombre = 'Logística ' || v_nombre
    where f.origen_id = p_origen and f.ambito = 'vehiculos' and f.nombre = 'Logística ' || v.nombre;
    update public.flujos f set nombre = 'Repuestos ' || v_nombre
    where f.origen_repuestos_id = p_origen and f.nombre = 'Repuestos ' || v.nombre;
  end if;
  return v_nueva;
end;
$_$;

CREATE OR REPLACE FUNCTION "public"."origen_eliminar"("p_origen" "uuid", "p_actualizado_en_esperado" timestamp with time zone) RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
  v public.origenes; v_vehiculos int; v_cotizaciones int; v_movimientos int; v_formulas int; v_proyectos int; v_esperas int; v_motivos text[] := '{}';
begin
  perform public.assert_permiso('origenes.gestionar');
  select * into v from public.origenes o where o.id = p_origen for update;
  if not found then raise exception 'Ese origen ya no existe.' using errcode = 'PT409'; end if;
  perform public._exigir_version(v.actualizado_en, p_actualizado_en_esperado, 'Otra persona cambió este origen mientras lo editabas.');

  select count(*) into v_vehiculos from public.vehiculos x where x.origen_id = p_origen;
  select count(*) into v_cotizaciones from public.cotizaciones x where x.origen_id = p_origen;
  select count(*) into v_movimientos from public.historial_fases h join public.fases f on f.id = h.a_fase_id join public.flujos fl on fl.id = f.flujo_id
   where fl.origen_id = p_origen or fl.origen_repuestos_id = p_origen;
  -- También los eliminados y los de un vehículo que ya no está: guardan su flujo (repuestos_proyectos_flujo_idx).
  select count(*) into v_proyectos from public.repuestos_proyectos x join public.flujos fl on fl.id = x.flujo_id where fl.origen_repuestos_id = p_origen;
  -- Las que otro flujo tiene puestas en una fase de éste (fases_requisitos_espera_fase_id_idx): son de otro origen y no se borran solas.
  select count(*) into v_esperas from public.fases_requisitos q
    join public.fases fe on fe.id = q.espera_fase_id join public.flujos fle on fle.id = fe.flujo_id
    join public.fases fp on fp.id = q.fase_id join public.flujos flp on flp.id = fp.flujo_id
   where (fle.origen_id = p_origen or fle.origen_repuestos_id = p_origen)
     and flp.origen_id is distinct from p_origen and flp.origen_repuestos_id is distinct from p_origen;
  select count(*) into v_formulas from public.formulas x where x.origen_id = p_origen and x.estado <> 'borrador';
  if v_vehiculos > 0 then v_motivos := v_motivos || (v_vehiculos || case when v_vehiculos = 1 then ' vehículo' else ' vehículos' end); end if;
  if v_cotizaciones > 0 then v_motivos := v_motivos || (v_cotizaciones || case when v_cotizaciones = 1 then ' cotización' else ' cotizaciones' end); end if;
  if v_movimientos > 0 then v_motivos := v_motivos || (v_movimientos || case when v_movimientos = 1 then ' movimiento de fase' else ' movimientos de fase' end); end if;
  if v_proyectos > 0 then v_motivos := v_motivos || (v_proyectos || case when v_proyectos = 1 then ' proyecto de repuestos' else ' proyectos de repuestos' end); end if;
  if v_esperas > 0 then v_motivos := v_motivos || (v_esperas || case when v_esperas = 1 then ' espera desde otro flujo' else ' esperas desde otros flujos' end); end if;
  if v_formulas > 0 then v_motivos := v_motivos || 'una fórmula publicada'::text; end if;
  if cardinality(v_motivos) > 0 then
    raise exception '«%» tiene %. Desactívalo en vez de eliminarlo.', v.nombre, array_to_string(v_motivos, ', ') using errcode = '23503';
  end if;
  -- Las esperas entre sus dos flujos, antes: `espera_fase_id` es RESTRICT y la cascada se lleva los flujos de a uno.
  delete from public.fases_requisitos q using public.fases f, public.flujos fl
   where f.id = q.fase_id and fl.id = f.flujo_id and (fl.origen_id = p_origen or fl.origen_repuestos_id = p_origen) and q.espera_fase_id is not null;
  delete from public.origenes where id = p_origen;
end;
$$;

create function public._repuestos_abiertos_del_origen(p_origen uuid) returns integer
language sql volatile security definer set search_path = '' as $$
  -- flujos_origen_repuestos_unico y repuestos_proyectos_flujo_abiertos_idx. Hasta 200, más uno para decir «200+». Volátil a propósito:
  -- dentro de origen_usa_repuestos_guardar lee lo que se confirmó mientras esperaba el candado.
  select count(*)::int from (
    select 1 from public.flujos f join public.repuestos_proyectos p on p.flujo_id = f.id
    where f.origen_repuestos_id = p_origen and p.cerrado_en is null and p.eliminado_en is null
    limit 201) t;
$$;
comment on function public._repuestos_abiertos_del_origen(uuid) is 'Interna: cuántos proyectos de repuestos abiertos tiene un origen, hasta 201.';
revoke all on function public._repuestos_abiertos_del_origen(uuid) from public, anon, authenticated;

create function public.origen_repuestos_abiertos(p_origen uuid) returns integer
language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_permiso('origenes.gestionar');
  return public._repuestos_abiertos_del_origen(p_origen);
end;
$$;
comment on function public.origen_repuestos_abiertos(uuid) is 'Cuántos proyectos de repuestos abiertos tiene un origen, hasta 201 (más de 200 se dice «200+»): lo que confirma quien apaga «Usa repuestos». Exige origenes.gestionar.';
revoke all on function public.origen_repuestos_abiertos(uuid) from public, anon;
grant execute on function public.origen_repuestos_abiertos(uuid) to authenticated, service_role;

create function public.origen_usa_repuestos_guardar(p_origen uuid, p_usa boolean, p_actualizado_en_esperado timestamptz, p_abiertos_vistos integer default null)
returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  v public.origenes; v_version timestamptz;
begin
  perform public.assert_permiso('origenes.gestionar');
  if p_usa is null then
    raise exception 'Falta decir si el origen usa repuestos.' using errcode = '22023', hint = 'usa_repuestos';
  end if;
  select * into v from public.origenes o where o.id = p_origen for update;
  if not found then raise exception 'Ese origen ya no existe.' using errcode = 'PT409'; end if;
  perform public._exigir_version(v.actualizado_en, p_actualizado_en_esperado, 'Otra persona cambió este origen mientras lo editabas.');
  if v.usa_repuestos = p_usa then
    return v.actualizado_en;
  end if;
  -- Ya con el candado: un proyecto que se estaba creando (`for share`) terminó y se cuenta; uno que empiece ahora lo verá apagado.
  if not p_usa and public._repuestos_abiertos_del_origen(p_origen) > coalesce(p_abiertos_vistos, 0) then
    raise exception 'Este origen tiene más proyectos de repuestos abiertos que los que confirmaste. Revísalos y confirma de nuevo.' using errcode = 'PT409', hint = 'abiertos';
  end if;
  update public.origenes o set usa_repuestos = p_usa where o.id = p_origen returning o.actualizado_en into v_version;
  return v_version;
end;
$$;
comment on function public.origen_usa_repuestos_guardar(uuid, boolean, timestamptz, integer) is 'Enciende o apaga «Usa repuestos» en un origen, con su versión (PT409 si cambió). Exige origenes.gestionar. Apagar con proyectos abiertos pide en p_abiertos_vistos los que se confirmaron (origen_repuestos_abiertos); con más, PT409 (hint abiertos). Devuelve la versión del origen.';
revoke all on function public.origen_usa_repuestos_guardar(uuid, boolean, timestamptz, integer) from public, anon;
grant execute on function public.origen_usa_repuestos_guardar(uuid, boolean, timestamptz, integer) to authenticated, service_role;

-- ── 7. Repuestos ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION "public"."repuesto_proyecto_crear"("p_id" "uuid", "p_datos" "jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
  p public.repuestos_proyectos;
  v_datos jsonb := coalesce(p_datos, '{}'::jsonb);
  k text;
  v_vehiculo uuid; v_lead uuid;
  v_etiqueta text; v_vin text; v_cliente text; v_telefono text; v_notas text;
  v_origen uuid; v_nombre text; v_usa boolean;
begin
  if p_id is null then
    raise exception 'Falta el identificador del proyecto.' using errcode = '22023', hint = 'id';
  end if;
  perform public.assert_permiso('repuestos.editar');

  select * into p from public.repuestos_proyectos x where x.id = p_id;
  if found then
    if p.creado_por is distinct from (select auth.uid()) then
      raise exception 'Ese identificador ya está en uso. Cierra el formulario y vuelve a abrirlo.' using errcode = '23505', hint = 'id';
    end if;
    return jsonb_build_object('id', p.id, 'numero', p.numero, 'actualizado_en', p.actualizado_en);
  end if;

  if jsonb_typeof(v_datos) <> 'object' then
    raise exception 'Los datos del proyecto no son válidos.' using errcode = '22023', hint = 'datos';
  end if;
  for k in select jsonb_object_keys(v_datos) loop
    if k <> all (array['vehiculo_id', 'vehiculo_etiqueta', 'vin', 'lead_id', 'cliente_nombre', 'cliente_telefono', 'notas']) then
      raise exception 'El dato «%» no es de un proyecto.', k using errcode = '22023', hint = k;
    end if;
  end loop;
  begin
    v_vehiculo := nullif(btrim(v_datos ->> 'vehiculo_id'), '')::uuid;
  exception when invalid_text_representation then
    raise exception 'El vehículo no es válido.' using errcode = '22023', hint = 'vehiculo_id';
  end;
  begin
    v_lead := nullif(btrim(v_datos ->> 'lead_id'), '')::uuid;
  exception when invalid_text_representation then
    raise exception 'El lead no es válido.' using errcode = '22023', hint = 'lead_id';
  end;
  v_etiqueta := nullif(btrim(v_datos ->> 'vehiculo_etiqueta'), '');
  v_vin := nullif(btrim(v_datos ->> 'vin'), '');
  v_cliente := nullif(btrim(v_datos ->> 'cliente_nombre'), '');
  v_telefono := nullif(btrim(v_datos ->> 'cliente_telefono'), '');
  v_notas := nullif(btrim(v_datos ->> 'notas'), '');

  if v_vehiculo is not null then
    -- El mismo texto exista o no: no se revela un vehículo que no se ve.
    if not public.puede_vehiculo(v_vehiculo, 'vehiculos.ver') then
      raise exception 'No encontramos este vehículo o no tienes acceso.' using errcode = '42501', hint = 'vehiculo_id';
    end if;
    if v_etiqueta is not null or v_vin is not null then
      raise exception 'Un proyecto de un vehículo toma sus datos del vehículo.' using errcode = '22023', hint = 'vehiculo_etiqueta';
    end if;
    -- El origen, `for share`: apagarlo (`origen_usa_repuestos_guardar`, for update) espera a este proyecto y lo cuenta, o este lo ve apagado.
    select v.origen_id into v_origen from public.vehiculos v where v.id = v_vehiculo;
    select o.nombre, o.usa_repuestos into v_nombre, v_usa from public.origenes o where o.id = v_origen for share;
    if v_usa is not true then
      raise exception '«%» no usa repuestos: no se puede crear un proyecto para sus vehículos.', v_nombre
        using errcode = '23514', hint = 'vehiculo_id', detail = 'origen_sin_repuestos:' || v_origen;
    end if;
    -- flujos_origen_repuestos_unico y fases_flujo_id_nombre_key.
    if not exists (select 1 from public.flujos fl join public.fases fa on fa.flujo_id = fl.id where fl.origen_repuestos_id = v_origen and fa.activa) then
      raise exception 'El flujo de repuestos de «%» no tiene fases.', v_nombre
        using errcode = '23514', hint = 'vehiculo_id', detail = 'origen_sin_fases:' || v_origen;
    end if;
  elsif v_etiqueta is null then
    raise exception 'Escribe qué vehículo es.' using errcode = '22023', hint = 'vehiculo_etiqueta';
  end if;

  begin
    insert into public.repuestos_proyectos (id, vehiculo_id, vehiculo_etiqueta, vin, lead_id, cliente_nombre, cliente_telefono, notas, creado_por)
    values (p_id, v_vehiculo, v_etiqueta, v_vin, v_lead, v_cliente, v_telefono, v_notas, (select auth.uid()))
    returning * into p;
  exception when unique_violation then
    raise exception 'Ese vehículo ya tiene un proyecto.' using errcode = '23505', hint = 'vehiculo_id';
  end;
  return jsonb_build_object('id', p.id, 'numero', p.numero, 'actualizado_en', p.actualizado_en);
end;
$$;

CREATE OR REPLACE FUNCTION "public"."repuestos_proyectos_listar"("p_cursor" bigint, "p_tamano" integer, "p_q" "text", "p_estado" "text") RETURNS TABLE("id" "uuid", "numero" bigint, "vehiculo_id" "uuid", "vehiculo_titulo" "text", "vehiculo_etiqueta" "text", "vin" "text", "cliente_nombre" "text", "cerrado_en" timestamp with time zone, "items" integer, "pendientes" integer, "en_stock" integer, "terminados" integer, "ultima_actividad" timestamp with time zone, "actualizado_en" timestamp with time zone)
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $_$
#variable_conflict use_column
declare
  -- TAMANO_DE_PAGINA_POR_DEFECTO (50), máximo 100, más una para saber si hay otra.
  v_n integer := public._acotar_pagina(p_tamano, 50, 100) + 1;
  v_q text := nullif(btrim(p_q), '');
  v_numero bigint;
  v_patron text;
  v_ids uuid[];
  -- Los flujos de los orígenes apagados (decenas a lo sumo): sus proyectos cerrados no se listan; los abiertos, hasta cerrarse.
  v_apagados uuid[];
begin
  perform public.assert_activo();
  if p_estado is not null and p_estado not in ('abiertos', 'cerrados') then
    raise exception 'El estado de la lista no es válido.' using errcode = '22023', hint = 'estado';
  end if;
  if not public.tiene_permiso('repuestos.ver') then
    return;
  end if;
  if v_q ~ '^[0-9]{1,18}$' then
    v_numero := v_q::bigint;
  end if;
  if v_q is not null and (v_numero is not null or char_length(v_q) >= 3) then
    v_patron := '%' || replace(replace(replace(v_q, '\', '\\'), '%', '\%'), '_', '\_') || '%';
  end if;

  v_apagados := coalesce((select array_agg(fl.id) from public.flujos fl join public.origenes o on o.id = fl.origen_repuestos_id where not o.usa_repuestos),
                         array[]::uuid[]);

  -- repuestos_proyectos_numero_key: (numero). El cursor queda como condición de índice; estado y texto, como filtro.
  if p_cursor is null then
    select array_agg(x.id order by x.numero desc) into v_ids
    from (
      select p.id, p.numero from public.repuestos_proyectos p
      where p.eliminado_en is null
        and (p_estado is null or (p_estado = 'cerrados') = (p.cerrado_en is not null))
        and (p.cerrado_en is null or p.flujo_id <> all (v_apagados))
        and (v_patron is null or p.numero = v_numero or p.vehiculo_etiqueta ilike v_patron or p.vin ilike v_patron or p.cliente_nombre ilike v_patron)
      order by p.numero desc
      limit v_n
    ) x;
  else
    select array_agg(x.id order by x.numero desc) into v_ids
    from (
      select p.id, p.numero from public.repuestos_proyectos p
      where p.numero < p_cursor and p.eliminado_en is null
        and (p_estado is null or (p_estado = 'cerrados') = (p.cerrado_en is not null))
        and (p.cerrado_en is null or p.flujo_id <> all (v_apagados))
        and (v_patron is null or p.numero = v_numero or p.vehiculo_etiqueta ilike v_patron or p.vin ilike v_patron or p.cliente_nombre ilike v_patron)
      order by p.numero desc
      limit v_n
    ) x;
  end if;
  if v_ids is null then
    return;
  end if;

  return query
    select p.id, p.numero, p.vehiculo_id,
           case when p.vehiculo_id is not null and public.puede_vehiculo(p.vehiculo_id, 'vehiculos.ver') then v.titulo end,
           p.vehiculo_etiqueta, p.vin, p.cliente_nombre, p.cerrado_en,
           coalesce(c.items, 0)::integer,
           (coalesce(c.items, 0) - coalesce(c.en_stock, 0) - coalesce(c.terminados, 0))::integer,
           coalesce(c.en_stock, 0)::integer,
           coalesce(c.terminados, 0)::integer,
           greatest(p.actualizado_en, c.ultima),
           p.actualizado_en
      from unnest(v_ids) with ordinality as u(id, n)
      join public.repuestos_proyectos p on p.id = u.id
      left join public.vehiculos v on v.id = p.vehiculo_id
      left join lateral (
        select count(*) as items,
               count(*) filter (where i.en_stock_desde is not null) as en_stock,
               count(*) filter (where i.en_stock_desde is null and f.es_final) as terminados,
               max(i.actualizado_en) as ultima
          from (select i2.fase_id, i2.en_stock_desde, i2.actualizado_en
                  from public.repuestos_items i2
                 where i2.proyecto_id = p.id and i2.eliminado_en is null
                 limit 201) i
          left join public.fases f on f.id = i.fase_id
      ) c on true
     order by u.n;
end;
$_$;

create function public.repuestos_flujos_visibles()
returns table (flujo_id uuid, origen_id uuid, nombre text, color text, usa_repuestos boolean, tiene_abiertos boolean)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  perform public.assert_activo();
  if not public.tiene_permiso('repuestos.ver') then
    return;
  end if;
  -- flujos_origen_repuestos_unico y, por flujo, un exists sobre repuestos_proyectos_flujo_abiertos_idx.
  return query
    select t.id, t.origen, t.nombre, t.color, t.usa, t.abiertos
      from (select f.id, o.id as origen, coalesce(o.nombre, 'Sin vehículo') as nombre, o.color, coalesce(o.usa_repuestos, true) as usa, o.orden,
                   exists (select 1 from public.repuestos_proyectos p where p.flujo_id = f.id and p.cerrado_en is null and p.eliminado_en is null) as abiertos
              from public.flujos f left join public.origenes o on o.id = f.origen_repuestos_id
             where f.ambito = 'repuestos') t
     where t.usa or t.abiertos
     order by t.origen is null, t.orden, t.nombre, t.id
     limit 201;
end;
$$;
comment on function public.repuestos_flujos_visibles() is 'Los flujos de repuestos que se ven en /repuestos: los de los orígenes que usan repuestos, los de los apagados mientras tengan proyectos abiertos, en el orden de los orígenes, y al final el de los proyectos sin vehículo (origen_id nulo). Con repuestos.ver; sin él, vacía.';
revoke all on function public.repuestos_flujos_visibles() from public, anon;
grant execute on function public.repuestos_flujos_visibles() to authenticated, service_role;
