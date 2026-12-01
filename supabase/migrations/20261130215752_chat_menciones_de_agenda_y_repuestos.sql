-- Menciones del chat de la agenda y de repuestos (docs/GLOSARIO.md › «Mención»): «#» también nombra un recordatorio propio, un evento, una tarea o un
-- proyecto de repuestos. Mencionar no da acceso: quien lee el mensaje ve lo mencionado bajo su propia RLS. Mencionar exige verlo vivo
-- (`_chat_mencion_visible`); el selector busca con la sesión de quien escribe (`chat_menciones_buscar`, invocadora) y «ya no existe» se dice sólo a quien
-- lo vería vivo (`chat_menciones_eliminadas`), así no filtra existencia.

-- 1. Los cuatro tipos nuevos. Nace `not valid` y se valida aparte (la nube puede tener otros valores).
alter table public.mensajes_menciones drop constraint mensajes_menciones_tipo_check;
alter table public.mensajes_menciones
  add constraint mensajes_menciones_tipo_check
  check (tipo in ('usuario', 'vehiculo', 'lead', 'cotizacion', 'recordatorio', 'evento', 'tarea', 'proyecto_repuestos')) not valid;
alter table public.mensajes_menciones validate constraint mensajes_menciones_tipo_check;

comment on table public.mensajes_menciones is 'Menciones por # dentro del texto: persona, vehículo, lead, cotización, recordatorio, evento, tarea o proyecto de repuestos. Sin FK: la mención sobrevive al borrado y se pinta como «eliminado» (o «ya no existe») sólo para quien lo vería.';

-- 2. La regla de visibilidad del chat para las clases nuevas: una copia de las policies de leer. Con `p_aun_eliminada`, la misma regla sin mirar
-- `eliminado_en` («¿lo vería si estuviera vivo?»). Sólo la llaman funciones definer (corre como dueña, sin RLS).
create or replace function public._chat_mencion_visible(p_tipo text, p_id uuid, p_aun_eliminada boolean)
returns boolean
language sql
stable
set search_path = ''
as $$
  select case p_tipo
    when 'recordatorio' then exists (
      select 1 from public.recordatorios r
       where r.id = p_id
         and (p_aun_eliminada or r.eliminado_en is null)
         and r.usuario_id = (select auth.uid()))
    when 'evento' then exists (
      select 1 from public.eventos e
       where e.id = p_id
         and (p_aun_eliminada or e.eliminado_en is null)
         and (e.creado_por = (select auth.uid())
              or e.visibilidad = 'publico'
              or (select public.tiene_permiso('agenda.ver_todo'))
              or public._agenda_soy_destinatario(e.id)))
    when 'tarea' then exists (
      select 1 from public.tareas t
       where t.id = p_id
         and (p_aun_eliminada or t.eliminado_en is null)
         and (t.responsable_id = (select auth.uid())
              or t.creado_por = (select auth.uid())
              or (select public.tiene_permiso('agenda.ver_todo'))
              or (t.conversacion_id is not null and public.es_miembro(t.conversacion_id))))
    when 'proyecto_repuestos' then (select public.tiene_permiso('repuestos.ver')) and exists (
      select 1 from public.repuestos_proyectos p
       where p.id = p_id
         and (p_aun_eliminada or p.eliminado_en is null))
    else false
  end;
$$;

comment on function public._chat_mencion_visible(text, uuid, boolean) is 'Si quien llama ve un recordatorio, evento, tarea o proyecto de repuestos (con p_aun_eliminada: si lo vería vivo). Copia de las policies de leer de recordatorios, eventos, tareas y repuestos_proyectos; la prueba M6 de supabase/tests/areas/chat/menciones-de-agenda.sql las compara: si una policy cambia, cambia aquí.';

revoke all on function public._chat_mencion_visible(text, uuid, boolean) from public, anon, authenticated;
grant execute on function public._chat_mencion_visible(text, uuid, boolean) to service_role;

-- 3. Guardar las menciones de un mensaje: suma los cuatro tipos a la lista válida y al patrón; mencionarlos exige verlos vivos.
create or replace function public._chat_menciones_guardar(p_mensaje uuid, p_conversacion uuid, p_cuerpo text, p_menciones jsonb)
returns void
language plpgsql
set search_path = ''
as $$
declare
  yo uuid := (select auth.uid());
  v jsonb := case when p_menciones is null or p_menciones = 'null'::jsonb then '[]'::jsonb else p_menciones end;
  e jsonb; v_tipo text; v_id uuid; v_ok boolean;
  v_pedidas text[] := '{}'; v_tokens text[];
begin
  if jsonb_typeof(v) <> 'array' or jsonb_array_length(v) > 20 then
    raise exception 'Puedes mencionar hasta 20 veces en un mensaje.' using errcode = '22023', hint = 'menciones';
  end if;
  for e in select x from jsonb_array_elements(v) x loop
    v_tipo := case when jsonb_typeof(e) = 'object' then e ->> 'tipo' end;
    if v_tipo is null or v_tipo not in ('usuario', 'vehiculo', 'lead', 'cotizacion', 'recordatorio', 'evento', 'tarea', 'proyecto_repuestos') then
      raise exception 'Esa mención no es válida.' using errcode = '22023', hint = 'menciones';
    end if;
    v_id := public._uuid_de(e -> 'id', 'menciones');
    if v_id is null then
      raise exception 'Esa mención no es válida.' using errcode = '22023', hint = 'menciones';
    end if;
    v_pedidas := v_pedidas || (v_tipo || ':' || v_id::text);
  end loop;
  v_pedidas := array(select distinct x from unnest(v_pedidas) x order by 1);
  v_tokens := array(
    select distinct m[1] || ':' || lower(m[2])
      from regexp_matches(coalesce(p_cuerpo, ''),
                          '#\[(usuario|vehiculo|lead|cotizacion|recordatorio|evento|tarea|proyecto_repuestos):([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})\]', 'g') m
     order by 1);
  if v_tokens is distinct from v_pedidas then
    raise exception 'Cada mención va en el texto.' using errcode = '22023', hint = 'menciones';
  end if;
  for v_tipo, v_id in select split_part(x, ':', 1), split_part(x, ':', 2)::uuid from unnest(v_pedidas) x loop
    v_ok := case v_tipo
              when 'vehiculo' then public.puede_vehiculo(v_id, 'vehiculos.ver')
              when 'lead' then public.puede_lead(v_id, 'leads.ver')
              when 'cotizacion' then public.puede_cotizacion(v_id, 'cotizaciones.ver')
              when 'usuario' then true
              else public._chat_mencion_visible(v_tipo, v_id, false)
            end;
    if not v_ok then
      raise exception 'No encontramos lo que mencionaste o no tienes acceso.' using errcode = '42501', hint = 'menciones';
    end if;
  end loop;
  delete from public.mensajes_menciones mm where mm.mensaje_id = p_mensaje;
  insert into public.mensajes_menciones (mensaje_id, tipo, referencia_id)
  select p_mensaje, split_part(x, ':', 1), split_part(x, ':', 2)::uuid from unnest(v_pedidas) x;
  for v_id in
    select split_part(x, ':', 2)::uuid from unnest(v_pedidas) x where split_part(x, ':', 1) = 'usuario'
  loop
    if v_id is distinct from yo and public._chat_miembro_vigente(p_conversacion, v_id) then
      perform public.notificar(v_id, 'mencion', 'Te mencionaron en el chat', null, 'mensaje', p_mensaje, '/chat?c=' || p_conversacion, false);
    end if;
  end loop;
end;
$$;

revoke all on function public._chat_menciones_guardar(uuid, uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public._chat_menciones_guardar(uuid, uuid, text, jsonb) to service_role;

-- 4. Los índices que sostienen el tope de recorrido del selector (eventos ya tiene `eventos_inicio_idx` y proyectos `repuestos_proyectos_numero_key`).
create index recordatorios_usuario_vivos_idx on public.recordatorios (usuario_id, recordar_en desc, id desc) where eliminado_en is null;
create index tareas_creado_idx on public.tareas (creado_en desc, id desc) where eliminado_en is null;

-- 5. El selector «#» de las clases nuevas, con la sesión de quien escribe: la visibilidad es la RLS de siempre. Bajo RLS `ilike` no usa un índice de
-- n-gramas: cada ruta recorre a lo sumo 2.000 filas visibles por un btree de su orden y filtra lo que queda; lo de más atrás se busca en su pantalla.
create or replace function public.chat_menciones_buscar(p_texto text, p_tamano integer)
returns table(clase text, id uuid, titulo text, fecha timestamptz, estado text, numero bigint, detalle text)
language plpgsql
stable
set search_path = ''
as $$
declare
  yo constant uuid := (select auth.uid());
  v_n constant integer := public._acotar_pagina(p_tamano, 5, 20);
  v_numero bigint;
  v_texto text;
  v_patron text;
  v_exacto integer := 0;
begin
  perform public.assert_activo();
  select b.numero, b.texto into v_numero, v_texto from public._buscador_interpretar(p_texto) b;
  if v_numero is null and v_texto is null then
    return;
  end if;
  if v_texto is not null then
    v_patron := '%' || replace(replace(replace(v_texto, '\', '\\'), '%', '\%'), '_', '\_') || '%';

    -- Recordatorios propios, por título o nombre del lead (si quien mira lo ve). recordatorios_usuario_vivos_idx: (usuario_id, recordar_en desc, id desc).
    return query
      select 'recordatorio'::text, c.id, c.titulo, c.recordar_en,
             case when c.completado_en is null then 'pendiente' else 'completado' end,
             null::bigint,
             (select l.nombre from public.leads l where l.id = c.lead_id)
        from (
          select r.id, r.titulo, r.recordar_en, r.completado_en, r.lead_id
            from (
              select r0.id, r0.titulo, r0.recordar_en, r0.completado_en, r0.lead_id
                from public.recordatorios r0
               where r0.usuario_id = yo and r0.eliminado_en is null
               order by r0.recordar_en desc, r0.id desc
               limit 2000
            ) r
           where r.titulo ilike v_patron
              or (r.lead_id is not null and exists (select 1 from public.leads l1 where l1.id = r.lead_id and l1.nombre ilike v_patron))
           order by r.recordar_en desc, r.id desc
           limit v_n
        ) c
       order by c.recordar_en desc, c.id desc;

    -- Eventos que quien escribe ve en la agenda, por título. eventos_inicio_idx: (inicia_en) where eliminado_en is null.
    return query
      select 'evento'::text, e.id, e.titulo, e.inicia_en, e.estado::text, null::bigint, null::text
        from (
          select e0.id, e0.titulo, e0.inicia_en, e0.estado
            from public.eventos e0
           where e0.eliminado_en is null
           order by e0.inicia_en desc, e0.id desc
           limit 2000
        ) e
       where e.titulo ilike v_patron
       order by e.inicia_en desc, e.id desc
       limit v_n;

    -- Tareas que quien escribe ve en la agenda, por título. tareas_creado_idx: (creado_en desc, id desc) where eliminado_en is null.
    return query
      select 'tarea'::text, t.id, t.titulo, t.vence_en, t.estado::text, null::bigint, null::text
        from (
          select t0.id, t0.titulo, t0.vence_en, t0.estado, t0.creado_en
            from public.tareas t0
           where t0.eliminado_en is null
           order by t0.creado_en desc, t0.id desc
           limit 2000
        ) t
       where t.titulo ilike v_patron
       order by t.creado_en desc, t.id desc
       limit v_n;
  end if;

  -- Proyectos de repuestos, sólo con `repuestos.ver`. Dos rutas: el número exacto primero y, con texto, el resto.
  if (select public.tiene_permiso('repuestos.ver')) then
    if v_numero is not null then
      -- repuestos_proyectos_numero_key: (numero).
      return query
        select 'proyecto_repuestos'::text, p.id,
               coalesce((select v.titulo from public.vehiculos v where v.id = p.vehiculo_id), p.vehiculo_etiqueta),
               null::timestamptz, case when p.cerrado_en is null then 'abierto' else 'cerrado' end, p.numero, p.cliente_nombre
          from public.repuestos_proyectos p
         where p.numero = v_numero and p.eliminado_en is null
         limit 1;
      get diagnostics v_exacto = row_count;
    end if;
    if v_patron is not null and v_n > v_exacto then
      -- repuestos_proyectos_numero_key recorrido hacia atrás: de los 2.000 más nuevos, los de vehículo, VIN, cliente o el título del vehículo
      -- vinculado si quien busca lo ve.
      return query
        select 'proyecto_repuestos'::text, q.id,
               coalesce((select v.titulo from public.vehiculos v where v.id = q.vehiculo_id), q.vehiculo_etiqueta),
               null::timestamptz, case when q.cerrado_en is null then 'abierto' else 'cerrado' end, q.numero, q.cliente_nombre
          from (
            select p0.id, p0.numero, p0.vehiculo_id, p0.vehiculo_etiqueta, p0.vin, p0.cliente_nombre, p0.cerrado_en
              from public.repuestos_proyectos p0
             where p0.eliminado_en is null
             order by p0.numero desc
             limit 2000
          ) q
         where q.numero is distinct from v_numero
           and (q.vehiculo_etiqueta ilike v_patron
                or q.vin ilike v_patron
                or q.cliente_nombre ilike v_patron
                or (q.vehiculo_id is not null
                    and exists (select 1 from public.vehiculos v1 where v1.id = q.vehiculo_id and v1.titulo ilike v_patron)))
         order by q.numero desc
         limit v_n - v_exacto;
    end if;
  end if;
end;
$$;

comment on function public.chat_menciones_buscar(text, integer) is 'El selector «#» del chat para recordatorios propios, eventos, tareas y proyectos de repuestos (con repuestos.ver), con la sesión de quien escribe (invocadora: la RLS de siempre). Hasta p_tamano por clase (5 por defecto, 20 como máximo); cada ruta recorre a lo sumo 2.000 filas visibles por su btree. Sin teléfono ni notas.';

revoke all on function public.chat_menciones_buscar(text, integer) from public, anon;
grant execute on function public.chat_menciones_buscar(text, integer) to authenticated;

-- 6. «Ya no existe» sin filtrar existencia: de las referencias de las clases nuevas que no llegaron, las que existen eliminadas y que quien
-- pregunta vería si estuvieran vivas. Lo que nunca existió o no vería, no sale (se lee «que no puedes ver»).
create or replace function public.chat_menciones_eliminadas(p_referencias jsonb)
returns table(tipo text, referencia_id uuid)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v jsonb := coalesce(p_referencias, '[]'::jsonb);
  e jsonb;
  v_tipo text;
  v_id uuid;
  v_pedidas text[] := array[]::text[];
begin
  perform public.assert_activo();
  if jsonb_typeof(v) <> 'array' or jsonb_array_length(v) > 100 then
    raise exception 'Se piden hasta 100 menciones a la vez.' using errcode = '22023', hint = 'referencias';
  end if;
  for e in select x from jsonb_array_elements(v) x loop
    v_tipo := case when jsonb_typeof(e) = 'object' then e ->> 'tipo' end;
    if v_tipo is null or v_tipo not in ('recordatorio', 'evento', 'tarea', 'proyecto_repuestos') then
      raise exception 'Esa mención no es válida.' using errcode = '22023', hint = 'referencias';
    end if;
    v_id := public._uuid_de(e -> 'id', 'referencias');
    if v_id is null then
      raise exception 'Esa mención no es válida.' using errcode = '22023', hint = 'referencias';
    end if;
    v_pedidas := v_pedidas || (v_tipo || ':' || v_id::text);
  end loop;
  for v_tipo, v_id in
    select distinct split_part(x, ':', 1), split_part(x, ':', 2)::uuid from unnest(v_pedidas) x
  loop
    if (case v_tipo
          when 'recordatorio' then exists (select 1 from public.recordatorios r where r.id = v_id and r.eliminado_en is not null)
          when 'evento' then exists (select 1 from public.eventos ev where ev.id = v_id and ev.eliminado_en is not null)
          when 'tarea' then exists (select 1 from public.tareas t where t.id = v_id and t.eliminado_en is not null)
          else exists (select 1 from public.repuestos_proyectos p where p.id = v_id and p.eliminado_en is not null)
        end)
       and public._chat_mencion_visible(v_tipo, v_id, true) then
      tipo := v_tipo;
      referencia_id := v_id;
      return next;
    end if;
  end loop;
end;
$$;

comment on function public.chat_menciones_eliminadas(jsonb) is 'De hasta 100 referencias {tipo, id} de recordatorio, evento, tarea o proyecto_repuestos: las que existen eliminadas y que quien pregunta vería si estuvieran vivas (_chat_mencion_visible). El chip las dice «que ya no existe»; lo demás que no llega, «que no puedes ver».';

revoke all on function public.chat_menciones_eliminadas(jsonb) from public, anon;
grant execute on function public.chat_menciones_eliminadas(jsonb) to authenticated;
