-- La pista de etapas de la tarjeta de /leads: `leads_de_la_pagina()` suma la oportunidad que va en la pista (la abierta del embudo por defecto de
-- quien mira o, si no tiene, la abierta más reciente) y cuántos embudos tienen una abierta, sobre las mismas ≤ 10 abiertas por lead que ya leía
-- por `oportunidades_lead_abiertas_idx`. Cambiar las columnas de un `returns table` pide `drop` y `create`: se repiten el revoke, el grant y el
-- comentario. La firma de entrada `(uuid[])` no cambia.

drop function public.leads_de_la_pagina(uuid[]);

create function public.leads_de_la_pagina(p_leads uuid[])
returns table (
  lead_id uuid,
  oportunidades_abiertas integer,
  dueno_nombre text,
  embudos_con_abierta integer,
  pista jsonb
)
language sql
stable
security definer
set search_path = ''
as $$
  select l.id,
         a.abiertas,
         (select coalesce(nullif(btrim(p.nombre), ''), 'Sin nombre')
            from public.leads_asesores la
            join public.perfiles p on p.id = la.usuario_id
           where la.lead_id = l.id and la.tipo_acceso = 'dueno' and la.revocado_en is null
             and la.usuario_id <> all ((select public._bajas_en_curso())::uuid[])
           limit 1),
         a.embudos,
         -- Los nombres, sólo de la elegida: por las claves primarias de oportunidades, embudos y embudos_etapas.
         (select jsonb_build_object('id', o.id, 'titulo', o.titulo, 'embudo_id', o.embudo_id, 'embudo_nombre', e.nombre,
                                    'etapa_id', o.etapa_id, 'etapa_nombre', s.nombre)
            from public.oportunidades o
            join public.embudos e on e.id = o.embudo_id
            join public.embudos_etapas s on s.id = o.etapa_id
           where o.id = a.pista_id)
    from unnest(p_leads[1:100]) as ids (id)
    join public.leads l on l.id = ids.id
    cross join lateral (
      -- Las ≤ 10 abiertas y vivas de quien mira, por oportunidades_lead_abiertas_idx: cuántas, en cuántos embudos y cuál va en la pista
      -- (la del embudo por defecto; si no hay, la más reciente).
      select count(*)::integer as abiertas,
             count(distinct x.embudo_id)::integer as embudos,
             (array_agg(x.id order by x.es_default desc, x.ultima_actividad_en desc, x.id desc))[1] as pista_id
        from (select o.id, o.embudo_id, o.ultima_actividad_en, e.es_default
                from public.oportunidades o
                join public.embudos e on e.id = o.embudo_id
               where o.lead_id = l.id and o.usuario_id = (select auth.uid())
                 and o.estado = 'abierta' and o.eliminado_en is null
               order by o.ultima_actividad_en desc, o.id desc
               limit 10) x
    ) a
   where (select auth.uid()) is not null
     and public.puede_lead(l.id, 'leads.ver')
$$;

revoke all on function public.leads_de_la_pagina(uuid[]) from public, anon;
grant execute on function public.leads_de_la_pagina(uuid[]) to authenticated, service_role;

comment on function public.leads_de_la_pagina(uuid[]) is 'Lo que la tarjeta de /leads muestra y leads_vista no trae: las oportunidades abiertas de quien mira (hasta 10, por oportunidades_lead_abiertas_idx), el nombre del dueño y, sobre esas mismas ≤ 10, cuántos embudos tienen una abierta (embudos_con_abierta) y la pista: la abierta del embudo por defecto o, si no hay, la más reciente ({id, titulo, embudo_id, embudo_nombre, etapa_id, etapa_nombre}; nula sin abiertas). Una llamada con los ids de la página (hasta 100); sólo lo que quien mira ve (puede_lead). Lo mide supabase/tests/medir-leads-de-la-pagina.sql.';
