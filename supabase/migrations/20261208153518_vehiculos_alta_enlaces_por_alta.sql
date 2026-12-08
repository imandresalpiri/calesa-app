-- Cuántos enlaces (o VIN o lotes) se traen de una vez en el alta de vehículo de un origen (docs/GLOSARIO.md › «Enlaces por alta»): 1 (de
-- fábrica, también para los que ya existen) a 20. Con versión propia: no choca con el acomodo ni con el campo activo.
alter table public.vehiculos_alta_por_origen
  add column enlaces_por_alta smallint not null default 1
    constraint vehiculos_alta_enlaces_por_alta_rango check (enlaces_por_alta between 1 and 20),
  add column enlaces_por_alta_actualizado_en timestamptz not null default now(),
  add column enlaces_por_alta_actualizado_por uuid;

comment on column public.vehiculos_alta_por_origen.enlaces_por_alta is
  'Cuántos enlaces, VIN o lotes trae de una vez el alta de vehículo del origen (1 a 20). Con 1 el campo es de una línea y lo traído llena el formulario; con más, se pegan uno por línea y se revisa cada uno. Es de interfaz: la consulta a la subasta no lo exige.';

comment on table public.vehiculos_alta_por_origen is
  'El alta de vehículo de cada origen: su acomodo (nulo: el de fábrica), su campo que abre activo (nulo: el de fábrica) y sus enlaces por alta (1: el de fábrica), cada uno con su versión. Una fila por origen (la pone trg_origen_crear_alta). Se lee por la PK; sólo se escribe por vehiculo_alta_acomodo_guardar(), vehiculo_alta_campo_activo_guardar() y vehiculo_alta_enlaces_guardar().';

create function public.vehiculo_alta_enlaces_guardar(p_origen uuid, p_enlaces integer, p_actualizado_en_esperado timestamptz)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  a public.vehiculos_alta_por_origen;
  v_nombre text;
  v_mensaje text;
begin
  perform public.assert_permiso('origenes.gestionar', p_origen);
  if p_enlaces is null or p_enlaces < 1 or p_enlaces > 20 then
    raise exception 'Los enlaces por alta van de 1 a 20.' using errcode = '22023', hint = 'enlaces';
  end if;
  select * into a from public.vehiculos_alta_por_origen x where x.origen_id = p_origen for update;
  if not found then
    raise exception 'Ese origen ya no existe.' using errcode = 'PT409';
  end if;
  if p_actualizado_en_esperado is not null and a.enlaces_por_alta_actualizado_en is distinct from p_actualizado_en_esperado then
    if a.enlaces_por_alta_actualizado_por is not null and a.enlaces_por_alta_actualizado_por = (select auth.uid()) then
      v_mensaje := format('Cambiaste los enlaces por alta %s desde otra ventana. Recarga para seguir desde ahí.',
        public._hace(a.enlaces_por_alta_actualizado_en));
    else
      if a.enlaces_por_alta_actualizado_por is not null then
        select nullif(btrim(p.nombre), '') into v_nombre from public.perfiles p where p.id = a.enlaces_por_alta_actualizado_por;
      end if;
      v_mensaje := format('%s cambió los enlaces por alta %s.', coalesce(v_nombre, 'Otra persona'),
        public._hace(a.enlaces_por_alta_actualizado_en));
    end if;
  end if;
  perform public._exigir_version(a.enlaces_por_alta_actualizado_en, p_actualizado_en_esperado, v_mensaje);
  if p_enlaces = a.enlaces_por_alta then
    return a.enlaces_por_alta_actualizado_en;
  end if;
  update public.vehiculos_alta_por_origen
     set enlaces_por_alta = p_enlaces,
         enlaces_por_alta_actualizado_en = greatest(clock_timestamp(), a.enlaces_por_alta_actualizado_en + interval '1 microsecond'),
         enlaces_por_alta_actualizado_por = (select auth.uid())
   where origen_id = p_origen
  returning enlaces_por_alta_actualizado_en into a.enlaces_por_alta_actualizado_en;
  return a.enlaces_por_alta_actualizado_en;
end;
$$;

revoke all on function public.vehiculo_alta_enlaces_guardar(uuid, integer, timestamptz) from public, anon;
grant execute on function public.vehiculo_alta_enlaces_guardar(uuid, integer, timestamptz) to authenticated, service_role;

comment on function public.vehiculo_alta_enlaces_guardar(uuid, integer, timestamptz) is
  'Guarda los enlaces por alta del alta de vehículo de un origen (1 a 20). origenes.gestionar en ese origen; 22023 con hint enlaces; PT409 con quién y cuándo. Devuelve la versión.';
