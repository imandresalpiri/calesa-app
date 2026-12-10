-- Las destacadas de la fila de tarjetas de la ficha del lead (glosario: «Cotización destacada»): sus finales y las que son la aprobada de su vehículo, que se
-- leen siempre aunque sean anteriores a las 10 más recientes. La ficha del vehículo no la necesita: `cotizaciones_de_este_vehiculo()` ya trae su aprobada, que
-- es la final cuando la hay. docs/UX.md › «Cotizaciones del lead y del vehículo».

-- Las finales de un lead, de la más nueva a la más vieja. La clase nunca es columna de un índice (`enum_eq` no es leakproof): parcial, con `'final'` literal.
create index cotizaciones_lead_finales_idx on public.cotizaciones (lead_id, creado_en desc, id desc)
  where eliminado_en is null and clase = 'final';

create function public.cotizaciones_destacadas_del_lead(p_lead uuid, p_tamano integer)
returns table (
  id uuid,
  numero bigint,
  origen_id uuid,
  lead_id uuid,
  vehiculo_id uuid,
  creado_por uuid,
  clase public.clase_cotizacion,
  estado public.estado_cotizacion,
  titulo text,
  total_base numeric,
  moneda_mostrar character,
  creado_en timestamptz,
  vence_el date,
  vencida boolean,
  privada boolean,
  aprobada boolean
)
  language plpgsql stable
  set search_path = ''
as $$
#variable_conflict use_column
declare
  -- TARJETAS_EN_LA_FICHA (src/shared/lib/paginacion.ts): las que dibuja la fila. De las finales, una más: la de la ranura más las que cuenta «+N finales».
  v_n integer := public._acotar_pagina(p_tamano, 10, 10);
  v_zona text;
  v_dias integer;
  v_hoy date;
begin
  if p_lead is null then
    return;
  end if;
  -- La vigencia (`vence_el` y `vencida`), espejo de `cotizaciones_listado()`: si una cambia, cambia la otra.
  select e.zona_horaria, e.vigencia_dias into v_zona, v_dias from public.ajustes_empresa e where e.id = 1;
  v_hoy := (now() at time zone v_zona)::date;

  return query
  with finales as materialized (
    select c.id, c.numero, c.origen_id, c.lead_id, c.vehiculo_id, c.creado_por, c.clase, c.estado, c.titulo, c.total_base, c.moneda_mostrar, c.creado_en,
           c.privada
      from public.cotizaciones c
     where c.lead_id = p_lead and c.eliminado_en is null and c.clase = 'final' and c.estado <> 'invalida'
     order by c.creado_en desc, c.id desc limit v_n + 1  -- cotizaciones_lead_finales_idx
  ),
  filas as (
    select f.* from finales f
    union all
    (select c.id, c.numero, c.origen_id, c.lead_id, c.vehiculo_id, c.creado_por, c.clase, c.estado, c.titulo, c.total_base, c.moneda_mostrar, c.creado_en,
            c.privada
       from public.cotizaciones_aprobadas a
       join public.cotizaciones c on c.id = a.cotizacion_id and c.lead_id = p_lead and c.eliminado_en is null  -- cotizaciones_pkey
      where a.lead_id = p_lead  -- cotizaciones_aprobadas_lead_idx
        and a.cotizacion_id not in (select f.id from finales f)
      order by c.creado_en desc, c.id desc limit v_n)
  )
  select f.id, f.numero, f.origen_id, f.lead_id, f.vehiculo_id, f.creado_por, f.clase, f.estado, f.titulo, f.total_base, f.moneda_mostrar, f.creado_en,
         (f.creado_en at time zone v_zona)::date + v_dias,
         (f.creado_en at time zone v_zona)::date + v_dias < v_hoy,
         f.privada,
         exists (select 1 from public.cotizaciones_aprobadas x where x.cotizacion_id = f.id)  -- cotizaciones_aprobadas_cotizacion_id_key
    from filas f
   order by (f.clase = 'final') desc, f.creado_en desc, f.id desc;
end $$;

comment on function public.cotizaciones_destacadas_del_lead(uuid, integer) is 'Las destacadas de la fila de tarjetas de la ficha del lead: primero sus finales (no inválidas), de la más nueva a la más vieja y hasta p_tamano + 1 (cotizaciones_lead_finales_idx), y después las demás suyas que son la aprobada de su vehículo, hasta p_tamano (cotizaciones_aprobadas_lead_idx y cotizaciones_pkey). Con las columnas de cotizaciones_listado() y la marca aprobada. Corre como quien la llama: la RLS decide (lo que no se ve no llega). Lo prueban supabase/tests/areas/cotizaciones/destacadas-del-lead.sql y lo mide supabase/tests/medir-cotizaciones-destacadas-del-lead.sql.';

revoke all on function public.cotizaciones_destacadas_del_lead(uuid, integer) from public, anon;
grant execute on function public.cotizaciones_destacadas_del_lead(uuid, integer) to authenticated, service_role;
