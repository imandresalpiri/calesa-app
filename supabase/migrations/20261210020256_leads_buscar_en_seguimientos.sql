-- La búsqueda en un bloque de la ficha del lead (`docs/GLOSARIO.md` › «Búsqueda en un bloque»): el texto que se busca dentro de lo de un
-- lead, desde 2 caracteres, sin tildes ni mayúsculas. Seguimientos y recordatorios suman `p_texto` (nulo o corto: la lectura de siempre).

-- El patrón `like` de un término: `btrim`, a lo sumo 60 caracteres, sin tildes, con `\ % _` escapados y entre `%`. Nulo con menos de 2
-- caracteres. Espejo de `terminoDelBloque()` (`src/shared/lib/filtros/busqueda-en-un-bloque.ts`).
create function public._patron_de_la_ficha(p_texto text) returns text
  language sql immutable parallel safe
  set search_path = ''
as $$
  select case
    when char_length(btrim(coalesce(p_texto, ''), e' \t\r\n')) < 2 then null
    else '%' || replace(replace(replace(
           public._sin_tildes(rtrim(left(btrim(p_texto, e' \t\r\n'), 60), e' \t\r\n')),
           '\', '\\'), '%', '\%'), '_', '\_') || '%'
  end
$$;

revoke all on function public._patron_de_la_ficha(text) from public, anon;
grant execute on function public._patron_de_la_ficha(text) to authenticated, service_role;

-- Los ids de los seguimientos de un lead que coinciden con un texto (`_patron_de_la_ficha()`: título, nota o nombre del tipo), de los
-- que quien llama ve, del más reciente al más viejo, hasta `p_tamano` + 1, desde un cursor opcional; nulo o corto, ninguno. Definidora
-- porque la policy de `seguimientos` pregunta `puede_lead()` por fila (≈ 0,4 ms): un texto que no coincide recorre todo lo del lead, y
-- bajo la RLS 5.000 notas costaban 1,9 s. Acá se pregunta una vez y se aplica el resto de la policy a mano: vivos, y los propios o los
-- públicos (cada rama por su índice, `seguimientos_lead_autor_idx` y `seguimientos_lead_publicos_idx`). Un privado ajeno no está en
-- ninguna rama. Devuelve sólo ids: `lead_seguimientos()` los lee otra vez por la PK, bajo la RLS.
create function public._seguimientos_del_lead_que_coinciden(
  p_lead uuid,
  p_texto text,
  p_antes_en timestamptz default null,
  p_antes_id uuid default null,
  p_tamano integer default 20
) returns uuid[]
  language plpgsql stable security definer
  set search_path = ''
as $$
declare
  v_n int := public._acotar_pagina(p_tamano, 20, 50) + 1;
  v_yo uuid := (select auth.uid());
  v_patron text := public._patron_de_la_ficha(p_texto);
  v_tipos uuid[];
  -- La condición del `if` va a una variable: un `if` de plpgsql termina en el primer `then`.
  v_ve boolean := v_yo is not null and v_patron is not null and p_lead is not null and public.puede_lead(p_lead, 'leads.ver');
begin
  if not v_ve then
    return '{}'::uuid[];
  end if;
  -- Los tipos cuyo nombre coincide: una lista corta (un catálogo), leída antes de la consulta.
  v_tipos := array(select t.id from public.tipos_seguimiento t where public._sin_tildes(t.nombre) like v_patron);
  -- `union` (no `all`): uno mío y público llega por las dos ramas.
  if p_antes_en is null then
    return array(select u.id from (
      (select s.id, s.ocurrido_en from public.seguimientos s
        where s.lead_id = p_lead and s.usuario_id = v_yo and s.eliminado_en is null
          and (public._sin_tildes(s.titulo) like v_patron or public._sin_tildes(s.detalle_texto) like v_patron or s.tipo_id = any (v_tipos))
        order by s.ocurrido_en desc, s.id desc limit v_n)
      union
      (select s.id, s.ocurrido_en from public.seguimientos s
        where s.lead_id = p_lead and s.visibilidad = 'publico' and s.eliminado_en is null
          and (public._sin_tildes(s.titulo) like v_patron or public._sin_tildes(s.detalle_texto) like v_patron or s.tipo_id = any (v_tipos))
        order by s.ocurrido_en desc, s.id desc limit v_n)) u
      order by u.ocurrido_en desc, u.id desc limit v_n);
  end if;
  return array(select u.id from (
    (select s.id, s.ocurrido_en from public.seguimientos s
      where s.lead_id = p_lead and s.usuario_id = v_yo and s.eliminado_en is null
        and (s.ocurrido_en, s.id) < (p_antes_en, p_antes_id)
        and (public._sin_tildes(s.titulo) like v_patron or public._sin_tildes(s.detalle_texto) like v_patron or s.tipo_id = any (v_tipos))
      order by s.ocurrido_en desc, s.id desc limit v_n)
    union
    (select s.id, s.ocurrido_en from public.seguimientos s
      where s.lead_id = p_lead and s.visibilidad = 'publico' and s.eliminado_en is null
        and (s.ocurrido_en, s.id) < (p_antes_en, p_antes_id)
        and (public._sin_tildes(s.titulo) like v_patron or public._sin_tildes(s.detalle_texto) like v_patron or s.tipo_id = any (v_tipos))
      order by s.ocurrido_en desc, s.id desc limit v_n)) u
    order by u.ocurrido_en desc, u.id desc limit v_n);
end;
$$;

revoke all on function public._seguimientos_del_lead_que_coinciden(uuid, text, timestamptz, uuid, integer) from public, anon;
grant execute on function public._seguimientos_del_lead_que_coinciden(uuid, text, timestamptz, uuid, integer) to authenticated, service_role;

-- Los seguimientos que quien mira ve de un lead: los suyos (`seguimientos_lead_autor_idx`) y los públicos (`seguimientos_lead_publicos_idx`),
-- por cursor. Con `p_texto` (2 caracteres o más), los que coinciden: sus ids salen de `_seguimientos_del_lead_que_coinciden()` y se leen por
-- la PK, bajo la RLS; sin él, las consultas de siempre.
drop function public.lead_seguimientos(uuid, timestamptz, uuid, integer);

create function public.lead_seguimientos(
  p_lead uuid,
  p_antes_en timestamptz default null,
  p_antes_id uuid default null,
  p_tamano integer default 20,
  p_texto text default null
) returns jsonb
  language plpgsql stable
  set search_path = ''
as $$
declare
  v_tamano int := public._acotar_pagina(p_tamano, 20, 50);
  v_yo uuid := (select auth.uid());
  v_busca boolean := public._patron_de_la_ficha(p_texto) is not null;
  v_ids uuid[];
  v_filas public.seguimientos[];
  v_json jsonb;
begin
  if v_busca then
    v_ids := public._seguimientos_del_lead_que_coinciden(p_lead, p_texto, p_antes_en, p_antes_id, v_tamano);
    select array_agg(s order by s.ocurrido_en desc, s.id desc) into v_filas
      from public.seguimientos s where s.id = any (v_ids);
  -- `union` (no `all`): uno mío y público llega por las dos ramas.
  elsif p_antes_en is null then
    select array_agg(x.s order by (x.s).ocurrido_en desc, (x.s).id desc) into v_filas from (
      select u.s from (
        (select s from public.seguimientos s
          where s.lead_id = p_lead and s.usuario_id = v_yo and s.eliminado_en is null
          order by s.ocurrido_en desc, s.id desc limit v_tamano + 1)
        union
        (select s from public.seguimientos s
          where s.lead_id = p_lead and s.visibilidad = 'publico' and s.eliminado_en is null
          order by s.ocurrido_en desc, s.id desc limit v_tamano + 1)) u
      order by (u.s).ocurrido_en desc, (u.s).id desc limit v_tamano + 1) x;
  else
    select array_agg(x.s order by (x.s).ocurrido_en desc, (x.s).id desc) into v_filas from (
      select u.s from (
        (select s from public.seguimientos s
          where s.lead_id = p_lead and s.usuario_id = v_yo and s.eliminado_en is null
            and (s.ocurrido_en, s.id) < (p_antes_en, p_antes_id)
          order by s.ocurrido_en desc, s.id desc limit v_tamano + 1)
        union
        (select s from public.seguimientos s
          where s.lead_id = p_lead and s.visibilidad = 'publico' and s.eliminado_en is null
            and (s.ocurrido_en, s.id) < (p_antes_en, p_antes_id)
          order by s.ocurrido_en desc, s.id desc limit v_tamano + 1)) u
      order by (u.s).ocurrido_en desc, (u.s).id desc limit v_tamano + 1) x;
  end if;
  -- La forma de siempre (la misma que `lead_seguimiento()`). La RLS de `vehiculos` vacía el join si
  -- quien mira no ve ese vehículo.
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', u.id, 'lead_id', u.lead_id,
           'tipo_id', u.tipo_id, 'tipo_nombre', t.nombre, 'tipo_icono', t.icono,
           'titulo', u.titulo, 'detalle_doc', u.detalle_doc, 'detalle_texto', u.detalle_texto,
           'visibilidad', u.visibilidad, 'ocurrido_en', u.ocurrido_en, 'actualizado_en', u.actualizado_en,
           'eliminado', false,
           'autor_id', u.usuario_id, 'autor_nombre', nullif(btrim(p.nombre), ''),
           'es_mio', u.usuario_id = v_yo,
           'vehiculo', case when v.id is not null then
                         jsonb_build_object('id', v.id, 'titulo', v.titulo, 'numero', v.numero) end,
           'vehiculo_oculto', u.vehiculo_id is not null and v.id is null and u.usuario_id = v_yo)
           order by u.ordinality), '[]'::jsonb)
    into v_json
    from unnest(v_filas[1:v_tamano]) with ordinality as u
    join public.tipos_seguimiento t on t.id = u.tipo_id
    left join public.perfiles p on p.id = u.usuario_id
    left join public.vehiculos v on v.id = u.vehiculo_id;
  return jsonb_build_object(
    'seguimientos', v_json, 'hay_mas', coalesce(cardinality(v_filas), 0) > v_tamano,
    'puedo_anotar', public.en_cartera(p_lead) and public.puede_lead(p_lead, 'leads.editar'));
end;
$$;

revoke all on function public.lead_seguimientos(uuid, timestamptz, uuid, integer, text) from public, anon;
grant execute on function public.lead_seguimientos(uuid, timestamptz, uuid, integer, text) to authenticated, service_role;

-- Los recordatorios de quien mira sobre un lead (sólo los suyos), pendientes (`recordatorios_lead_pendientes_idx`) o completados
-- (`recordatorios_lead_completados_idx`), por cursor. Con `p_texto` (2 caracteres o más), los que coinciden por título.
drop function public.lead_recordatorios(uuid, boolean, timestamptz, uuid, integer);

create function public.lead_recordatorios(
  p_lead uuid,
  p_completados boolean default false,
  p_desde_en timestamptz default null,
  p_desde_id uuid default null,
  p_tamano integer default 20,
  p_texto text default null
) returns jsonb
  language plpgsql stable
  set search_path = ''
as $$
declare
  v_tamano int := public._acotar_pagina(p_tamano, 20, 50);
  v_yo uuid := (select auth.uid());
  v_patron text := public._patron_de_la_ficha(p_texto);
  v_lead record;
  v_filas public.recordatorios[];
  v_json jsonb;
  v_hay_completados boolean;
begin
  select l.id, l.nombre, g.numero, np.numero as numero_propio into v_lead
    from public.leads l
    left join public.leads_numeros_globales g on g.lead_id = l.id
    left join public.leads_numeros_propios np on np.lead_id = l.id
   where l.id = p_lead;
  if not found then
    return jsonb_build_object('recordatorios', '[]'::jsonb, 'hay_mas', false, 'hay_completados', false,
                              'puedo_agendar', false);
  end if;
  -- Con texto, las mismas consultas con el título filtrado antes del `limit` (con cursor y sin cursor, dos consultas: un `v_patron is null or`
  -- en las de siempre les cambiaría el plan genérico).
  if coalesce(p_completados, false) then
    if v_patron is not null and p_desde_en is null then
      select array_agg(x.r order by (x.r).completado_en desc, (x.r).id desc) into v_filas from (
        select r from public.recordatorios r
         where r.usuario_id = v_yo and r.lead_id = p_lead and r.completado_en is not null and r.eliminado_en is null
           and public._sin_tildes(r.titulo) like v_patron
         order by r.completado_en desc, r.id desc limit v_tamano + 1) x;
    elsif v_patron is not null then
      select array_agg(x.r order by (x.r).completado_en desc, (x.r).id desc) into v_filas from (
        select r from public.recordatorios r
         where r.usuario_id = v_yo and r.lead_id = p_lead and r.completado_en is not null and r.eliminado_en is null
           and (r.completado_en, r.id) < (p_desde_en, p_desde_id)
           and public._sin_tildes(r.titulo) like v_patron
         order by r.completado_en desc, r.id desc limit v_tamano + 1) x;
    elsif p_desde_en is null then
      select array_agg(x.r order by (x.r).completado_en desc, (x.r).id desc) into v_filas from (
        select r from public.recordatorios r
         where r.usuario_id = v_yo and r.lead_id = p_lead and r.completado_en is not null and r.eliminado_en is null
         order by r.completado_en desc, r.id desc limit v_tamano + 1) x;
    else
      select array_agg(x.r order by (x.r).completado_en desc, (x.r).id desc) into v_filas from (
        select r from public.recordatorios r
         where r.usuario_id = v_yo and r.lead_id = p_lead and r.completado_en is not null and r.eliminado_en is null
           and (r.completado_en, r.id) < (p_desde_en, p_desde_id)
         order by r.completado_en desc, r.id desc limit v_tamano + 1) x;
    end if;
    v_hay_completados := true;
  else
    if v_patron is not null and p_desde_en is null then
      select array_agg(x.r order by (x.r).recordar_en, (x.r).id) into v_filas from (
        select r from public.recordatorios r
         where r.usuario_id = v_yo and r.lead_id = p_lead and r.completado_en is null and r.eliminado_en is null
           and public._sin_tildes(r.titulo) like v_patron
         order by r.recordar_en, r.id limit v_tamano + 1) x;
    elsif v_patron is not null then
      select array_agg(x.r order by (x.r).recordar_en, (x.r).id) into v_filas from (
        select r from public.recordatorios r
         where r.usuario_id = v_yo and r.lead_id = p_lead and r.completado_en is null and r.eliminado_en is null
           and (r.recordar_en, r.id) > (p_desde_en, p_desde_id)
           and public._sin_tildes(r.titulo) like v_patron
         order by r.recordar_en, r.id limit v_tamano + 1) x;
    elsif p_desde_en is null then
      select array_agg(x.r order by (x.r).recordar_en, (x.r).id) into v_filas from (
        select r from public.recordatorios r
         where r.usuario_id = v_yo and r.lead_id = p_lead and r.completado_en is null and r.eliminado_en is null
         order by r.recordar_en, r.id limit v_tamano + 1) x;
    else
      select array_agg(x.r order by (x.r).recordar_en, (x.r).id) into v_filas from (
        select r from public.recordatorios r
         where r.usuario_id = v_yo and r.lead_id = p_lead and r.completado_en is null and r.eliminado_en is null
           and (r.recordar_en, r.id) > (p_desde_en, p_desde_id)
         order by r.recordar_en, r.id limit v_tamano + 1) x;
    end if;
    -- Un sí o un no (el primero que aparece por `recordatorios_lead_completados_idx`): con texto, uno completado que coincida.
    v_hay_completados := exists (
      select 1 from public.recordatorios r
       where r.usuario_id = v_yo and r.lead_id = p_lead and r.completado_en is not null and r.eliminado_en is null
         and (v_patron is null or public._sin_tildes(r.titulo) like v_patron));
  end if;
  -- La forma de `recordatorios_vista`; la RLS de `vehiculos` vacía el join si quien mira no lo ve.
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', u.id, 'titulo', u.titulo, 'recordar_en', u.recordar_en, 'notificado_en', u.notificado_en,
           'completado_en', u.completado_en, 'creado_en', u.creado_en, 'actualizado_en', u.actualizado_en,
           'lead_id', v_lead.id, 'lead_nombre', v_lead.nombre, 'lead_numero', v_lead.numero, 'lead_numero_propio', v_lead.numero_propio,
           'vehiculo_id', v.id, 'vehiculo_titulo', v.titulo, 'vehiculo_numero', v.numero,
           'vehiculo_oculto', u.vehiculo_id is not null and v.id is null) order by u.ordinality), '[]'::jsonb)
    into v_json
    from unnest(v_filas[1:v_tamano]) with ordinality as u
    left join public.vehiculos v on v.id = u.vehiculo_id;
  return jsonb_build_object(
    'recordatorios', v_json, 'hay_mas', coalesce(cardinality(v_filas), 0) > v_tamano,
    'hay_completados', v_hay_completados,
    'puedo_agendar', public.en_cartera(p_lead) and public.puede_lead(p_lead, 'leads.editar'));
end;
$$;

revoke all on function public.lead_recordatorios(uuid, boolean, timestamptz, uuid, integer, text) from public, anon;
grant execute on function public.lead_recordatorios(uuid, boolean, timestamptz, uuid, integer, text) to authenticated, service_role;
