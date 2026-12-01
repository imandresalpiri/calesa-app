-- La vista en tarjetas de /leads (docs/UX.md › «Leads: listado»): la preferencia `leads.vista` (tabla o tarjetas) y lo que la tarjeta muestra y
-- la fila de `leads_vista` no trae: las oportunidades abiertas de quien mira y el nombre de quien tiene el lead.

alter table public.preferencias_usuario
  add constraint preferencias_vista_de_leads_valida
  check (clave <> 'leads.vista' or valor = any (array['"tabla"'::jsonb, '"tarjetas"'::jsonb]));

-- Lo de la página, en una sola llamada con los ids que la página ya leyó (hasta 100, el máximo de `MAXIMO_DE_PAGINA_DE_LEADS`): nunca una por
-- tarjeta. Por cada lead que quien mira ve:
--   · `oportunidades_abiertas`: las abiertas y vivas de quien mira (las oportunidades son de su dueña), hasta 10 —el tope «9+» lo dice la app—,
--     por `oportunidades_lead_abiertas_idx (lead_id, usuario_id, …)`, `limit 10` por lead.
--   · `dueno_nombre`: quien tiene el lead como dueño hoy (la cartera vigente, sin quien está en baja: la misma regla de `leads_vista.dueno_id`),
--     el mismo nombre que ya dice «Quién lo tiene» en la ficha (`lead_cartera()`); nunca correo ni teléfono.
-- Definer porque `perfiles` y `leads_asesores` no se leen de a uno por RLS; mira `puede_lead(id, 'leads.ver')` antes de decir nada de un id.
create or replace function public.leads_de_la_pagina(p_leads uuid[])
returns table (lead_id uuid, oportunidades_abiertas integer, dueno_nombre text)
language sql
stable
security definer
set search_path = ''
as $$
  select l.id,
         (select count(*)::integer
            from (select 1 from public.oportunidades o
                   where o.lead_id = l.id and o.usuario_id = (select auth.uid())
                     and o.estado = 'abierta' and o.eliminado_en is null
                   limit 10) x),
         (select coalesce(nullif(btrim(p.nombre), ''), 'Sin nombre')
            from public.leads_asesores a
            join public.perfiles p on p.id = a.usuario_id
           where a.lead_id = l.id and a.tipo_acceso = 'dueno' and a.revocado_en is null
             and a.usuario_id <> all ((select public._bajas_en_curso())::uuid[])
           limit 1)
    from unnest(p_leads[1:100]) as ids (id)
    join public.leads l on l.id = ids.id
   where (select auth.uid()) is not null
     and public.puede_lead(l.id, 'leads.ver')
$$;

revoke all on function public.leads_de_la_pagina(uuid[]) from public, anon;
grant execute on function public.leads_de_la_pagina(uuid[]) to authenticated;

comment on function public.leads_de_la_pagina(uuid[]) is 'Lo que la tarjeta de /leads muestra y leads_vista no trae: las oportunidades abiertas de quien mira (hasta 10, por oportunidades_lead_abiertas_idx) y el nombre del dueño. Una llamada con los ids de la página (hasta 100); sólo lo que quien mira ve (puede_lead).';
