-- La búsqueda en el bloque «Oportunidades» de la ficha del lead (`docs/GLOSARIO.md` › «Búsqueda en un bloque»): `lead_oportunidades` suma
-- `p_texto` (nulo o corto: la lectura de siempre). Coincide el título de la oportunidad, el nombre de su embudo o el de su etapa, sin tildes
-- ni mayúsculas. Los embudos y las etapas que coinciden se buscan antes, entre los de quien mira (diez embudos como mucho, por
-- `embudos_nombre_unico` y `embudos_etapas_nombre_unico`); cada consulta filtra después por su índice del lead, antes de su `limit`.
drop function public.lead_oportunidades(uuid, boolean, timestamptz, uuid, integer);

create function public.lead_oportunidades(
  p_lead uuid,
  p_antes_abierta boolean default null,
  p_antes_en timestamptz default null,
  p_antes_id uuid default null,
  p_tamano integer default null,
  p_texto text default null
) returns jsonb
  language plpgsql stable
  set search_path = ''
as $$
declare
  v_n integer := public._acotar_pagina(p_tamano, 20, 100);
  v_yo uuid := (select auth.uid());
  v_patron text := public._patron_de_la_ficha(p_texto);
  v_embudos uuid[] := '{}'::uuid[];
  v_etapas uuid[] := '{}'::uuid[];
  v_filas public.oportunidades[];
  v_abiertas jsonb;
begin
  if p_antes_en is not null and (p_antes_abierta is null or p_antes_id is null) then
    raise exception 'El cursor de las oportunidades está incompleto.' using errcode = '22023', hint = 'cursor';
  end if;
  if v_patron is not null then
    -- Los embudos de quien mira (embudos_nombre_unico) y sus etapas (embudos_etapas_nombre_unico) cuyo nombre coincide.
    v_embudos := array(select e.id from public.embudos e
                        where e.usuario_id = v_yo and public._sin_tildes(e.nombre) like v_patron);
    v_etapas := array(select s.id from public.embudos e join public.embudos_etapas s on s.embudo_id = e.id
                       where e.usuario_id = v_yo and public._sin_tildes(s.nombre) like v_patron);
  end if;
  if p_antes_en is null or p_antes_abierta then
    if p_antes_en is null then  -- (a) oportunidades_lead_abiertas_idx
      select array_agg(x.o order by (x.o).ultima_actividad_en desc, (x.o).id desc) into v_filas from (
        select o from public.oportunidades o
         where o.lead_id = p_lead and o.usuario_id = v_yo and o.eliminado_en is null and o.estado = 'abierta'
           and (v_patron is null or public._sin_tildes(o.titulo) like v_patron
                or o.embudo_id = any(v_embudos) or o.etapa_id = any(v_etapas))
         order by o.ultima_actividad_en desc, o.id desc limit v_n + 1) x;
    else  -- (b) oportunidades_lead_abiertas_idx
      select array_agg(x.o order by (x.o).ultima_actividad_en desc, (x.o).id desc) into v_filas from (
        select o from public.oportunidades o
         where o.lead_id = p_lead and o.usuario_id = v_yo and o.eliminado_en is null and o.estado = 'abierta'
           and (o.ultima_actividad_en, o.id) < (p_antes_en, p_antes_id)
           and (v_patron is null or public._sin_tildes(o.titulo) like v_patron
                or o.embudo_id = any(v_embudos) or o.etapa_id = any(v_etapas))
         order by o.ultima_actividad_en desc, o.id desc limit v_n + 1) x;
    end if;
    v_filas := coalesce(v_filas, '{}');
    if cardinality(v_filas) <= v_n then  -- se completa con las cerradas desde la primera: oportunidades_lead_cerradas_idx
      v_filas := v_filas || coalesce((
        select array_agg(x.o order by (x.o).ultima_actividad_en desc, (x.o).id desc) from (
          select o from public.oportunidades o
           where o.lead_id = p_lead and o.usuario_id = v_yo and o.eliminado_en is null and o.estado <> 'abierta'
             and (v_patron is null or public._sin_tildes(o.titulo) like v_patron
                  or o.embudo_id = any(v_embudos) or o.etapa_id = any(v_etapas))
           order by o.ultima_actividad_en desc, o.id desc limit v_n + 1 - cardinality(v_filas)) x), '{}');
    end if;
  else  -- (c) oportunidades_lead_cerradas_idx
    select array_agg(x.o order by (x.o).ultima_actividad_en desc, (x.o).id desc) into v_filas from (
      select o from public.oportunidades o
       where o.lead_id = p_lead and o.usuario_id = v_yo and o.eliminado_en is null and o.estado <> 'abierta'
         and (o.ultima_actividad_en, o.id) < (p_antes_en, p_antes_id)
         and (v_patron is null or public._sin_tildes(o.titulo) like v_patron
              or o.embudo_id = any(v_embudos) or o.etapa_id = any(v_etapas))
       order by o.ultima_actividad_en desc, o.id desc limit v_n + 1) x;
  end if;
  if p_antes_en is null then
    -- (d) Una sonda por embudo de quien mira (10 como mucho), cada una por oportunidades_lead_abiertas_idx con limit 1: la abierta más reciente
    -- del lead en ese embudo (con `p_texto`, la que coincide). Sólo en la primera página.
    select coalesce(jsonb_agg(jsonb_build_object('embudo_id', e.id, 'embudo_nombre', e.nombre, 'es_default', e.es_default,
                                                 'oportunidad_id', a.id) order by e.es_default desc, e.creado_en, e.id), '[]'::jsonb)
      into v_abiertas
      from public.embudos e
      cross join lateral (
        select o.id from public.oportunidades o
         where o.lead_id = p_lead and o.usuario_id = v_yo and o.eliminado_en is null and o.estado = 'abierta' and o.embudo_id = e.id
           and (v_patron is null or public._sin_tildes(o.titulo) like v_patron
                or o.embudo_id = any(v_embudos) or o.etapa_id = any(v_etapas))
         order by o.ultima_actividad_en desc, o.id desc limit 1) a
     where e.usuario_id = v_yo;
  end if;
  return jsonb_build_object(
    'puedo_crear', public.puede_actuar_lead(p_lead, 'leads.editar'),
    'hay_mas', coalesce(cardinality(v_filas), 0) > v_n,
    'oportunidades', coalesce((
      select jsonb_agg(public._oportunidad_json(v_filas[k]) || jsonb_build_object(
               'etapa', jsonb_build_object('id', s.id, 'nombre', s.nombre, 'color', s.color, 'es_ganada', s.es_ganada, 'es_perdida', s.es_perdida),
               'embudo', jsonb_build_object('id', e.id, 'nombre', e.nombre)) order by k)
        from generate_series(1, least(v_n, coalesce(cardinality(v_filas), 0))) k
        join public.embudos e on e.id = (v_filas[k]).embudo_id
        join public.embudos_etapas s on s.id = (v_filas[k]).etapa_id), '[]'::jsonb))
    || case when p_antes_en is null then jsonb_build_object('abiertas_por_embudo', v_abiertas) else '{}'::jsonb end;
end $$;

comment on function public.lead_oportunidades(uuid, boolean, timestamptz, uuid, integer, text) is 'Una página de las oportunidades de quien mira sobre un lead: las abiertas primero y, en cada grupo, por ultima_actividad_en desc, id desc, de a p_tamano (por defecto 20, máximo 100). El cursor es la última fila de la página anterior (p_antes_abierta, p_antes_en, p_antes_id; incompleto da 22023 con hint cursor). Con p_texto (2 caracteres o más: _patron_de_la_ficha), sólo las que coinciden por título, nombre del embudo o nombre de la etapa. Corre como quien la llama: la RLS de «oportunidades: leer» decide qué se ve. Cada ruta va por su índice parcial (oportunidades_lead_abiertas_idx, oportunidades_lead_cerradas_idx). Devuelve {puedo_crear, hay_mas, oportunidades} y, sólo en la primera página, abiertas_por_embudo: [{embudo_id, embudo_nombre, es_default, oportunidad_id}], una por embudo de quien mira donde el lead tiene una abierta (con p_texto, una que coincide; una sonda con limit 1 por embudo, por oportunidades_lead_abiertas_idx). Lo mide supabase/tests/medir-lead-oportunidades.sql.';

revoke all on function public.lead_oportunidades(uuid, boolean, timestamptz, uuid, integer, text) from public, anon;
grant execute on function public.lead_oportunidades(uuid, boolean, timestamptz, uuid, integer, text) to authenticated, service_role;
