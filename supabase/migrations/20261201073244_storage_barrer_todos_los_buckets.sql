-- El barrido de huérfanos de storage-gc recorre los diez buckets (docs/RENDIMIENTO.md › «Storage»): cada bucket tiene su rama `not exists` por índice
-- en `storage_gc_encolar_huerfanos()`, y uno sin rama no se barre (avisa y devuelve 0). Una miniatura cuenta sólo si su foto existe (docs/GLOSARIO.md ›
-- «Miniatura sin foto»), el CSV de una importación cuenta hasta que vence su detalle, y toda columna con una ruta que ahora puede borrarse por la cola
-- tiene rescate. `storage_gc_reclamar()` barre con un presupuesto de 2 s por llamada, empezando por el bucket más atrasado.
-- La barandilla: supabase/tests/areas/storage/barandilla.sql (rama, refcount, índice y rescate de cada columna de ruta).

-- 1. Los 30 días del detalle de una importación, en un solo lugar: los usa la purga del informe por fila y el barrido del CSV.
create or replace function public._vida_del_detalle_de_importacion()
returns interval
language sql
immutable
set search_path = ''
as $$ select interval '30 days' $$;

revoke all on function public._vida_del_detalle_de_importacion() from public, anon, authenticated;
grant execute on function public._vida_del_detalle_de_importacion() to service_role;
comment on function public._vida_del_detalle_de_importacion() is 'Cuánto vive el detalle de una importación terminada o fallida (30 días, docs/UX.md › «Datos» › «Importar»): después se purga su informe por fila (importaciones_filas_purgar) y su CSV deja de contar (storage_refcount, el barrido).';

create or replace function public.importaciones_filas_purgar()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare v_n integer; v_total integer := 0; i integer;
begin
  -- Las filas de una total terminada o fallida hace más de 30 días, por su clave primaria (importacion_id, fila).
  for i in 1..10 loop
    delete from public.importaciones_filas f
     where (f.importacion_id, f.fila) in (
       select y.importacion_id, y.fila from public.importaciones_filas y
        where y.importacion_id in (
          select im.id from public.importaciones im
           where im.archivo_ruta is not null and im.estado in ('terminada', 'fallida')
             and im.terminada_en < now() - public._vida_del_detalle_de_importacion())
        limit 10000);
    get diagnostics v_n = row_count;
    v_total := v_total + v_n;
    exit when v_n < 10000;
  end loop;

  -- Los pases de más de 7 días (pocos por importación: emitir reusa el vivo y el job manda uno cada 5 minutos a lo sumo).
  for i in 1..10 loop
    delete from public.importaciones_pases p
     where p.pase in (select q.pase from public.importaciones_pases q where q.creado_en < now() - interval '7 days' limit 10000);
    get diagnostics v_n = row_count;
    exit when v_n < 10000;
  end loop;
  return v_total;
end;
$$;

-- 2. Índices: toda columna de ruta que cuenta `storage_refcount()` y mira el barrido.
create index if not exists perfiles_avatar_ruta_idx on public.perfiles (avatar_ruta) where avatar_ruta is not null;
create index if not exists perfiles_avatar_miniatura_ruta_idx on public.perfiles (avatar_miniatura_ruta) where avatar_miniatura_ruta is not null;
create index if not exists repuestos_items_imagenes_ruta_idx on public.repuestos_items_imagenes (ruta);
create index if not exists web_guias_portada_ruta_idx on public.web_guias (portada_ruta) where portada_ruta is not null;
create index if not exists web_testimonios_foto_ruta_idx on public.web_testimonios (foto_ruta) where foto_ruta is not null;
create index if not exists importaciones_archivo_ruta_idx on public.importaciones (archivo_ruta) where archivo_ruta is not null;

comment on index public.perfiles_avatar_ruta_idx is 'El avatar por su ruta: storage_refcount(''avatares'', …) y la rama avatares del barrido (storage_gc_encolar_huerfanos).';
comment on index public.perfiles_avatar_miniatura_ruta_idx is 'La miniatura del avatar por su ruta: storage_refcount(''avatares'', …) y la rama avatares del barrido (storage_gc_encolar_huerfanos).';
comment on index public.repuestos_items_imagenes_ruta_idx is 'La foto de un repuesto por su ruta (el único (item_id, ruta) no sirve): storage_refcount(''repuestos'', …) y la rama repuestos del barrido.';
comment on index public.web_guias_portada_ruta_idx is 'La portada de una guía por su ruta: storage_refcount(''web'', …) y la rama web del barrido (storage_gc_encolar_huerfanos).';
comment on index public.web_testimonios_foto_ruta_idx is 'La foto de un testimonio por su ruta: storage_refcount(''web'', …) y la rama web del barrido (storage_gc_encolar_huerfanos).';
comment on index public.importaciones_archivo_ruta_idx is 'El CSV de una importación por su ruta: storage_refcount(''importaciones'', …) y la rama importaciones del barrido.';

-- 3. Catálogo: el cursor de cada bucket nace aquí, así la rotación siempre tiene una fila que tomar con `skip locked`.
insert into public.cola_gc_barrido (bucket)
select b.id from storage.buckets b
on conflict (bucket) do nothing;

comment on table public.cola_gc_barrido is 'El cursor del barrido de huérfanos de storage-gc por bucket: el último nombre examinado, desde cuándo corre la vuelta y cuándo pasó el barrido por última vez (la rotación empieza por el más atrasado). La siembra la migración; la toma _storage_gc_barrer con skip locked y la escribe storage_gc_encolar_huerfanos (service_role).';

-- 4. Quién usa una ruta. Una línea por (tabla, columna), con la forma `from public.<tabla> x where p_bucket = '<bucket>' and x.<col> = p_ruta` (la
-- reconoce la barandilla). La foto de una miniatura se busca con `collate "C"`: es el índice (bucket_id, name) de storage.objects.
create or replace function public.storage_refcount(p_bucket text, p_ruta text)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select (
    (select count(*) from public.vehiculos_imagenes x where p_bucket = 'vehiculos' and x.ruta = p_ruta) +
    -- La miniatura cuenta si su foto existe, o si es la foto misma (una foto de menos de 480 px: cuenta por las dos columnas).
    (select count(*) from public.vehiculos_imagenes x where p_bucket = 'vehiculos' and x.ruta_miniatura = p_ruta
       and (x.ruta = x.ruta_miniatura or exists (select 1 from storage.objects f where f.bucket_id = 'vehiculos' and f.name collate "C" = x.ruta))) +
    (select count(*) from public.repuestos_items_imagenes x where p_bucket = 'repuestos' and x.ruta = p_ruta) +
    (select count(*) from public.documentos x where p_bucket = 'documentos' and x.ruta = p_ruta and x.eliminado_en is null) +
    (select count(*) from public.cotizaciones_adjuntos x where p_bucket = 'cotizaciones' and x.ruta = p_ruta) +
    (select count(*) from public.gastos x where p_bucket = 'comprobantes' and x.comprobante_ruta = p_ruta) +
    (select count(*) from public.pagos x where p_bucket = 'comprobantes' and x.comprobante_ruta = p_ruta) +
    (select count(*) from public.repuestos_compras x where p_bucket = 'comprobantes' and x.comprobante_ruta = p_ruta) +
    (select count(*) from public.perfiles x where p_bucket = 'avatares' and x.avatar_ruta = p_ruta) +
    (select count(*) from public.perfiles x where p_bucket = 'avatares' and x.avatar_miniatura_ruta = p_ruta
       and (x.avatar_ruta = x.avatar_miniatura_ruta or exists (select 1 from storage.objects f where f.bucket_id = 'avatares' and f.name collate "C" = x.avatar_ruta))) +
    (select count(*) from public.web_guias x where p_bucket = 'web' and x.portada_ruta = p_ruta) +
    -- Las imágenes del cuerpo de una guía: los mismos jsonpath que la rama web del barrido y que el rescate de la guía.
    (select count(*) from public.web_guias x where p_bucket = 'web' and x.cuerpo_doc is not null
       and exists (select 1 from jsonb_path_query(x.cuerpo_doc, 'lax $.content[*] ? (@.type == "image").attrs.ruta') r where r #>> '{}' = p_ruta)) +
    (select count(*) from public.web_guias x where p_bucket = 'web' and x.cuerpo_doc is not null
       and exists (select 1 from jsonb_path_query(x.cuerpo_doc, 'lax $.content[*] ? (@.type == "gallery").attrs.imagenes[*].ruta') r where r #>> '{}' = p_ruta)) +
    (select count(*) from public.web_testimonios x where p_bucket = 'web' and x.foto_ruta = p_ruta) +
    (select count(*) from public.ajustes_empresa x where p_bucket = 'marca' and x.logo_ruta = p_ruta) +
    (select count(*) from public.ajustes_empresa x where p_bucket = 'marca' and x.logo_oscuro_ruta = p_ruta) +
    (select count(*) from public.logos_empresa x where p_bucket = 'marca' and x.ruta = p_ruta) +
    (select count(*) from public.ajustes_empresa x, jsonb_each_text(coalesce(x.iconos, '{}'::jsonb)) i where p_bucket = 'marca' and i.value = p_ruta) +
    (select count(*) from public.artes_imagenes x where p_bucket = 'artes' and x.ruta = p_ruta) +
    -- La miniatura de un SVG es su ruta: cuenta una vez. La de una foto, sólo si la foto existe.
    (select count(*) from public.artes_imagenes x where p_bucket = 'artes' and x.miniatura_ruta = p_ruta and x.miniatura_ruta <> x.ruta
       and exists (select 1 from storage.objects f where f.bucket_id = 'artes' and f.name collate "C" = x.ruta)) +
    (select count(*) from public.artes_plantillas x where p_bucket = 'artes' and x.miniatura_ruta = p_ruta) +
    -- El CSV de una importación cuenta hasta que vence su detalle (terminada o fallida hace más de 30 días).
    (select count(*) from public.importaciones x where p_bucket = 'importaciones' and x.archivo_ruta = p_ruta
       and (x.estado not in ('terminada', 'fallida') or x.terminada_en is null or x.terminada_en >= now() - public._vida_del_detalle_de_importacion()))
  )::int;
$$;

comment on function public.storage_refcount(text, text) is 'Cuántas filas usan una ruta de un bucket: la recuenta storage_gc_reclamar con el candado del objeto, la mira _encolar_para_limpiar al borrar una fila y el navegador antes de quitar lo que subió. Una miniatura cuenta sólo con su foto; el CSV de una importación, hasta que vence su detalle. Lo mismo que mira la rama de su bucket en storage_gc_encolar_huerfanos.';

-- 5. El barrido de un bucket: una ventana de 10.000 nombres tras su cursor, y en ella lo viejo que ninguna fila usa. Una rama por bucket, cada
-- condición con la forma `not exists (select 1 from public.<tabla> x where x.<col> = o.name …)` (la reconoce la barandilla), sostenida por su índice.
create or replace function public.storage_gc_encolar_huerfanos(p_bucket text, p_gracia interval)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ventana constant int := 10000;
  v_conocido boolean;
  v_desde text;
  v_ultimo text;
  v_vistos int;
  n int;
begin
  -- Un bucket sin rama no se barre: con el refcount por objeto lo encolaría todo.
  v_conocido := p_bucket = any (array['artes', 'avatares', 'comprobantes', 'cotizaciones', 'documentos', 'importaciones', 'marca', 'repuestos',
                                      'vehiculos', 'web']);
  if v_conocido is not true then
    raise warning 'storage-gc: el bucket % no tiene rama en el barrido; no se barre.', p_bucket;
    return 0;
  end if;
  insert into public.cola_gc_barrido (bucket) values (p_bucket) on conflict (bucket) do nothing;
  -- Una pasada a la vez por bucket: dos corridas que se cruzan no examinan la misma ventana.
  select b.ultimo_nombre into v_desde from public.cola_gc_barrido b where b.bucket = p_bucket for update;
  select count(*), max(o.name) into v_vistos, v_ultimo
    from (select o.name from storage.objects o
           where o.bucket_id = p_bucket and o.name > v_desde
           order by o.name limit v_ventana) o;
  if p_bucket = 'vehiculos' then
    -- vehiculos_imagenes_ruta_idx y vehiculos_imagenes_miniatura_idx. La foto de una miniatura, por el índice (bucket_id, name) de storage.objects.
    insert into public.cola_gc_storage (bucket, ruta, encolado_en)
    select o.bucket_id, o.name, o.created_at
    from storage.objects o
    where o.bucket_id = 'vehiculos' and o.name > v_desde and o.name <= v_ultimo
      and o.created_at < now() - p_gracia
      and not exists (select 1 from public.vehiculos_imagenes x where x.ruta = o.name)
      and not exists (select 1 from public.vehiculos_imagenes x where x.ruta_miniatura = o.name
                        and (x.ruta = x.ruta_miniatura or exists (select 1 from storage.objects f where f.bucket_id = 'vehiculos' and f.name collate "C" = x.ruta)))
      and not exists (select 1 from public.cola_gc_storage c where c.bucket = 'vehiculos' and c.ruta = o.name)
    on conflict do nothing;
  elsif p_bucket = 'cotizaciones' then
    -- cotizaciones_adjuntos_ruta_idx.
    insert into public.cola_gc_storage (bucket, ruta, encolado_en)
    select o.bucket_id, o.name, o.created_at
    from storage.objects o
    where o.bucket_id = 'cotizaciones' and o.name > v_desde and o.name <= v_ultimo
      and o.created_at < now() - p_gracia
      and not exists (select 1 from public.cotizaciones_adjuntos x where x.ruta = o.name)
      and not exists (select 1 from public.cola_gc_storage c where c.bucket = 'cotizaciones' and c.ruta = o.name)
    on conflict do nothing;
  elsif p_bucket = 'artes' then
    -- artes_imagenes_ruta_idx, artes_imagenes_miniatura_idx y artes_plantillas_miniatura_idx. La miniatura de un SVG es su ruta.
    insert into public.cola_gc_storage (bucket, ruta, encolado_en)
    select o.bucket_id, o.name, o.created_at
    from storage.objects o
    where o.bucket_id = 'artes' and o.name > v_desde and o.name <= v_ultimo
      and o.created_at < now() - p_gracia
      and not exists (select 1 from public.artes_imagenes x where x.ruta = o.name)
      and not exists (select 1 from public.artes_imagenes x where x.miniatura_ruta = o.name
                        and (x.ruta = x.miniatura_ruta or exists (select 1 from storage.objects f where f.bucket_id = 'artes' and f.name collate "C" = x.ruta)))
      and not exists (select 1 from public.artes_plantillas x where x.miniatura_ruta = o.name)
      and not exists (select 1 from public.cola_gc_storage c where c.bucket = 'artes' and c.ruta = o.name)
    on conflict do nothing;
  elsif p_bucket = 'repuestos' then
    -- repuestos_items_imagenes_ruta_idx.
    insert into public.cola_gc_storage (bucket, ruta, encolado_en)
    select o.bucket_id, o.name, o.created_at
    from storage.objects o
    where o.bucket_id = 'repuestos' and o.name > v_desde and o.name <= v_ultimo
      and o.created_at < now() - p_gracia
      and not exists (select 1 from public.repuestos_items_imagenes x where x.ruta = o.name)
      and not exists (select 1 from public.cola_gc_storage c where c.bucket = 'repuestos' and c.ruta = o.name)
    on conflict do nothing;
  elsif p_bucket = 'documentos' then
    -- documentos_ruta_idx. Cuenta toda fila, también la eliminada: el archivo de un documento eliminado lo encola quien lo elimina, nunca el barrido.
    insert into public.cola_gc_storage (bucket, ruta, encolado_en)
    select o.bucket_id, o.name, o.created_at
    from storage.objects o
    where o.bucket_id = 'documentos' and o.name > v_desde and o.name <= v_ultimo
      and o.created_at < now() - p_gracia
      and not exists (select 1 from public.documentos x where x.ruta = o.name)
      and not exists (select 1 from public.cola_gc_storage c where c.bucket = 'documentos' and c.ruta = o.name)
    on conflict do nothing;
  elsif p_bucket = 'comprobantes' then
    -- gastos_comprobante_ruta_idx, pagos_comprobante_ruta_idx y repuestos_compras_comprobante_ruta_idx. Cuenta toda fila, también la eliminada.
    insert into public.cola_gc_storage (bucket, ruta, encolado_en)
    select o.bucket_id, o.name, o.created_at
    from storage.objects o
    where o.bucket_id = 'comprobantes' and o.name > v_desde and o.name <= v_ultimo
      and o.created_at < now() - p_gracia
      and not exists (select 1 from public.gastos x where x.comprobante_ruta = o.name)
      and not exists (select 1 from public.pagos x where x.comprobante_ruta = o.name)
      and not exists (select 1 from public.repuestos_compras x where x.comprobante_ruta = o.name)
      and not exists (select 1 from public.cola_gc_storage c where c.bucket = 'comprobantes' and c.ruta = o.name)
    on conflict do nothing;
  elsif p_bucket = 'avatares' then
    -- perfiles_avatar_ruta_idx y perfiles_avatar_miniatura_ruta_idx. La foto de una miniatura, por el índice (bucket_id, name) de storage.objects.
    insert into public.cola_gc_storage (bucket, ruta, encolado_en)
    select o.bucket_id, o.name, o.created_at
    from storage.objects o
    where o.bucket_id = 'avatares' and o.name > v_desde and o.name <= v_ultimo
      and o.created_at < now() - p_gracia
      and not exists (select 1 from public.perfiles x where x.avatar_ruta = o.name)
      and not exists (select 1 from public.perfiles x where x.avatar_miniatura_ruta = o.name
                        and (x.avatar_ruta = x.avatar_miniatura_ruta or exists (select 1 from storage.objects f where f.bucket_id = 'avatares' and f.name collate "C" = x.avatar_ruta)))
      and not exists (select 1 from public.cola_gc_storage c where c.bucket = 'avatares' and c.ruta = o.name)
    on conflict do nothing;
  elsif p_bucket = 'marca' then
    -- logos_empresa_ruta_idx. ajustes_empresa es una sola fila (id = 1): sus logos y sus íconos sin índice.
    insert into public.cola_gc_storage (bucket, ruta, encolado_en)
    select o.bucket_id, o.name, o.created_at
    from storage.objects o
    where o.bucket_id = 'marca' and o.name > v_desde and o.name <= v_ultimo
      and o.created_at < now() - p_gracia
      and not exists (select 1 from public.logos_empresa x where x.ruta = o.name)
      and not exists (select 1 from public.ajustes_empresa x where x.logo_ruta = o.name)
      and not exists (select 1 from public.ajustes_empresa x where x.logo_oscuro_ruta = o.name)
      and not exists (select 1 from public.ajustes_empresa x, jsonb_each_text(coalesce(x.iconos, '{}'::jsonb)) i where i.value = o.name)
      and not exists (select 1 from public.cola_gc_storage c where c.bucket = 'marca' and c.ruta = o.name)
    on conflict do nothing;
  elsif p_bucket = 'web' then
    -- web_guias_portada_ruta_idx y web_testimonios_foto_ruta_idx. Las imágenes del cuerpo de las guías (decenas o cientos) se juntan una vez, con
    -- los mismos jsonpath que storage_refcount, y se cruzan con la ventana.
    with en_guias as materialized (
      select r #>> '{}' as ruta from public.web_guias x, jsonb_path_query(x.cuerpo_doc, 'lax $.content[*] ? (@.type == "image").attrs.ruta') r
       where x.cuerpo_doc is not null
      union
      select r #>> '{}' from public.web_guias x, jsonb_path_query(x.cuerpo_doc, 'lax $.content[*] ? (@.type == "gallery").attrs.imagenes[*].ruta') r
       where x.cuerpo_doc is not null
    )
    insert into public.cola_gc_storage (bucket, ruta, encolado_en)
    select o.bucket_id, o.name, o.created_at
    from storage.objects o
    where o.bucket_id = 'web' and o.name > v_desde and o.name <= v_ultimo
      and o.created_at < now() - p_gracia
      and not exists (select 1 from public.web_guias x where x.portada_ruta = o.name)
      and not exists (select 1 from public.web_testimonios x where x.foto_ruta = o.name)
      and not exists (select 1 from en_guias g where g.ruta = o.name)
      and not exists (select 1 from public.cola_gc_storage c where c.bucket = 'web' and c.ruta = o.name)
    on conflict do nothing;
  elsif p_bucket = 'importaciones' then
    -- importaciones_archivo_ruta_idx. El CSV cuenta hasta que vence su detalle.
    insert into public.cola_gc_storage (bucket, ruta, encolado_en)
    select o.bucket_id, o.name, o.created_at
    from storage.objects o
    where o.bucket_id = 'importaciones' and o.name > v_desde and o.name <= v_ultimo
      and o.created_at < now() - p_gracia
      and not exists (select 1 from public.importaciones x where x.archivo_ruta = o.name
                        and (x.estado not in ('terminada', 'fallida') or x.terminada_en is null
                             or x.terminada_en >= now() - public._vida_del_detalle_de_importacion()))
      and not exists (select 1 from public.cola_gc_storage c where c.bucket = 'importaciones' and c.ruta = o.name)
    on conflict do nothing;
  end if;
  get diagnostics n = row_count;
  -- La ventana no se llenó: se llegó al final del bucket y la próxima pasada empieza otra vuelta.
  update public.cola_gc_barrido
     set ultimo_nombre = case when v_vistos < v_ventana then '' else v_ultimo end,
         vuelta_desde = case when v_vistos < v_ventana then now() else vuelta_desde end,
         actualizado_en = now()
   where bucket = p_bucket;
  return n;
end;
$$;

comment on function public.storage_gc_encolar_huerfanos(text, interval) is 'Barre una ventana de 10.000 nombres de un bucket tras su cursor (cola_gc_barrido, for update) y encola lo subido hace más que la gracia que ninguna fila usa: una rama not exists por bucket, por índice, con lo mismo que cuenta storage_refcount. Un bucket sin rama no se barre: avisa y devuelve 0. Devuelve cuántos encoló.';

-- 6. Los diez buckets en cada llamada a reclamar, con presupuesto: lo que no entra va primero en la próxima.
create or replace function public._storage_gc_barrer(p_gracia interval)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_presupuesto constant interval := interval '2 seconds';
  v_inicio constant timestamptz := clock_timestamp();
  v_primero boolean := true;
  v_pasado boolean;
  v_total integer := 0;
  v_bucket text;
  v_con_cursor boolean;
begin
  -- Primero el bucket más atrasado: sin cursor, o el que el barrido visitó hace más tiempo.
  for v_bucket, v_con_cursor in
    select b.id, g.bucket is not null
    from storage.buckets b
    left join public.cola_gc_barrido g on g.bucket = b.id
    order by g.actualizado_en nulls first, b.id collate "C"
  loop
    -- El presupuesto se mira antes de empezar otro bucket: el primero corre siempre.
    v_pasado := clock_timestamp() - v_inicio > v_presupuesto;
    if not v_primero and v_pasado then
      exit;
    end if;
    v_primero := false;
    if v_con_cursor then
      -- Otra pasada tiene este bucket: se sigue con otro sin esperarla.
      perform 1 from public.cola_gc_barrido g where g.bucket = v_bucket for update skip locked;
      if not found then
        continue;
      end if;
    end if;
    v_total := v_total + public.storage_gc_encolar_huerfanos(v_bucket, p_gracia);
  end loop;
  return v_total;
end;
$$;

revoke all on function public._storage_gc_barrer(interval) from public, anon, authenticated;
grant execute on function public._storage_gc_barrer(interval) to service_role;
comment on function public._storage_gc_barrer(interval) is 'El barrido de storage-gc en cada llamada a storage_gc_reclamar: recorre los buckets de storage.buckets empezando por el más atrasado (cola_gc_barrido.actualizado_en), salta el que otra pasada tiene tomado (skip locked) y no empieza otro pasados 2 s (el primero corre siempre). Devuelve cuántos encoló.';

-- 7. Reclamar: igual que antes, pero el barrido pasa por los diez buckets.
create or replace function public.storage_gc_reclamar(p_max integer default 100)
returns table(bucket text, ruta text)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  r record;
  v_vencido constant interval := interval '1 hour';
begin
  perform public._storage_gc_barrer(public._gracia_de_storage());
  for r in
    select c.bucket as su_bucket, c.ruta as su_ruta
    from public.cola_gc_storage c
    where c.encolado_en < now() - public._gracia_de_storage()
      and (c.reclamado_en is null or c.reclamado_en < now() - v_vencido)
    order by c.encolado_en
    limit greatest(coalesce(p_max, 0), 0)
  loop
    -- Alguien lo está referenciando ahora mismo: se deja para la próxima pasada.
    if not pg_try_advisory_xact_lock(public._candado_de_objeto(r.su_bucket, r.su_ruta)) then
      continue;
    end if;
    -- Con el candado tomado, toda referencia confirmada ya se ve, y ninguna puede nacer.
    if public.storage_refcount(r.su_bucket, r.su_ruta) > 0 then
      delete from public.cola_gc_storage c where c.bucket = r.su_bucket and c.ruta = r.su_ruta;
    else
      update public.cola_gc_storage c set reclamado_en = now()
      where c.bucket = r.su_bucket and c.ruta = r.su_ruta;
      if found then
        bucket := r.su_bucket;
        ruta := r.su_ruta;
        return next;
      end if;
    end if;
  end loop;
end;
$$;

comment on function public.storage_gc_reclamar(integer) is 'Una ronda de storage-gc (la edge function hace hasta 5): barre los buckets (_storage_gc_barrer) y marca como reclamados hasta p_max objetos encolados hace más que la gracia que, con el candado del objeto, nadie usa. Lo que volvió a usarse sale de la cola.';

-- 8. Rescate: toda columna con una ruta que el barrido puede encolar. Sin él, una fila que nace entre reclamar y confirmar nombraría un archivo
-- que se está borrando. El genérico recibe el bucket y la columna (tg_argv) y rescata la ruta nueva.
create or replace function public._storage_rescatar_columna()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ruta text;
  v_antes text;
begin
  v_ruta := to_jsonb(new) ->> tg_argv[1];
  if tg_op = 'UPDATE' then
    v_antes := to_jsonb(old) ->> tg_argv[1];
  end if;
  if v_ruta is not null and v_ruta is distinct from v_antes then
    perform public.storage_gc_rescatar(tg_argv[0], v_ruta);
  end if;
  return new;
end;
$$;

revoke all on function public._storage_rescatar_columna() from public, anon, authenticated;
grant execute on function public._storage_rescatar_columna() to service_role;
comment on function public._storage_rescatar_columna() is 'Trigger before insert or update of <columna>: saca de la cola de storage-gc la ruta nueva de la columna tg_argv[1] en el bucket tg_argv[0] (o avisa si ya se está limpiando).';

create or replace function public.ajustes_empresa_rescatar()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare v_ruta text;
begin
  -- Las rutas nuevas (logos e íconos), en orden: dos rescates nunca toman los candados al revés.
  for v_ruta in
    select n.ruta
    from (select new.logo_ruta as ruta
          union select new.logo_oscuro_ruta
          union select i.value from jsonb_each_text(coalesce(new.iconos, '{}'::jsonb)) i) n
    where n.ruta is not null
      and not exists (
        select 1
        from (select old.logo_ruta as ruta
              union select old.logo_oscuro_ruta
              union select i.value from jsonb_each_text(coalesce(old.iconos, '{}'::jsonb)) i) a
        where a.ruta = n.ruta)
    order by n.ruta collate "C"
  loop
    perform public.storage_gc_rescatar('marca', v_ruta);
  end loop;
  return new;
end;
$$;

revoke all on function public.ajustes_empresa_rescatar() from public, anon, authenticated;
grant execute on function public.ajustes_empresa_rescatar() to service_role;
comment on function public.ajustes_empresa_rescatar() is 'Trigger before update de los logos y los íconos de ajustes_empresa: saca de la cola de storage-gc las rutas nuevas del bucket marca (o avisa si alguna ya se está limpiando).';

create or replace function public.web_guia_rescatar()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ruta text;
  v_antes jsonb;
begin
  if tg_op = 'UPDATE' then
    v_antes := to_jsonb(old);
  end if;
  -- La portada y las imágenes del cuerpo (los mismos jsonpath que storage_refcount) que la guía no tenía, en orden.
  for v_ruta in
    select n.ruta
    from (select new.portada_ruta as ruta
          union select r #>> '{}' from jsonb_path_query(new.cuerpo_doc, 'lax $.content[*] ? (@.type == "image").attrs.ruta') r
          union select r #>> '{}' from jsonb_path_query(new.cuerpo_doc, 'lax $.content[*] ? (@.type == "gallery").attrs.imagenes[*].ruta') r) n
    where n.ruta is not null
      and not exists (
        select 1
        from (select v_antes ->> 'portada_ruta' as ruta
              union select r #>> '{}' from jsonb_path_query(v_antes -> 'cuerpo_doc', 'lax $.content[*] ? (@.type == "image").attrs.ruta') r
              union select r #>> '{}' from jsonb_path_query(v_antes -> 'cuerpo_doc', 'lax $.content[*] ? (@.type == "gallery").attrs.imagenes[*].ruta') r) a
        where a.ruta = n.ruta)
    order by n.ruta collate "C"
  loop
    perform public.storage_gc_rescatar('web', v_ruta);
  end loop;
  return new;
end;
$$;

revoke all on function public.web_guia_rescatar() from public, anon, authenticated;
grant execute on function public.web_guia_rescatar() to service_role;
comment on function public.web_guia_rescatar() is 'Trigger before insert or update de la portada y el cuerpo de web_guias: saca de la cola de storage-gc las rutas nuevas del bucket web (o avisa si alguna ya se está limpiando).';

create trigger trg_gasto_rescatar before insert or update of comprobante_ruta on public.gastos
  for each row execute function public._storage_rescatar_columna('comprobantes', 'comprobante_ruta');
create trigger trg_pago_rescatar before insert or update of comprobante_ruta on public.pagos
  for each row execute function public._storage_rescatar_columna('comprobantes', 'comprobante_ruta');
create trigger trg_compra_rescatar before insert or update of comprobante_ruta on public.repuestos_compras
  for each row execute function public._storage_rescatar_columna('comprobantes', 'comprobante_ruta');
create trigger trg_perfil_avatar_rescatar before insert or update of avatar_ruta on public.perfiles
  for each row execute function public._storage_rescatar_columna('avatares', 'avatar_ruta');
create trigger trg_logo_rescatar before insert or update of ruta on public.logos_empresa
  for each row execute function public._storage_rescatar_columna('marca', 'ruta');
create trigger trg_testimonio_rescatar before insert or update of foto_ruta on public.web_testimonios
  for each row execute function public._storage_rescatar_columna('web', 'foto_ruta');
create trigger trg_importacion_rescatar before insert or update of archivo_ruta on public.importaciones
  for each row execute function public._storage_rescatar_columna('importaciones', 'archivo_ruta');
create trigger trg_ajustes_empresa_rescatar before update of logo_ruta, logo_oscuro_ruta, iconos on public.ajustes_empresa
  for each row execute function public.ajustes_empresa_rescatar();
create trigger trg_web_guia_rescatar before insert or update of portada_ruta, cuerpo_doc on public.web_guias
  for each row execute function public.web_guia_rescatar();
