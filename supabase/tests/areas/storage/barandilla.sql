-- La barandilla del barrido de storage-gc: toda columna con una ruta de Storage está en el registro de abajo, y cada entrada del registro tiene su
-- condición en la rama de su bucket (`storage_gc_encolar_huerfanos`), su línea en `storage_refcount`, su índice y su rescate (un trigger before
-- insert o update que llama `storage_gc_rescatar`). Una ruta dentro de un jsonb no se detecta por el nombre: va al registro a mano. Corre en PGlite
-- (`pnpm db:probar`, después de la lista fija) y sólo lee el catálogo.

-- El registro: (bucket, tabla, columna, forma, rescate). `forma` es `columna` (una columna de texto) o `jsonb` (rutas dentro de un documento, con sus
-- textos propios en `sto_jsonb()`); `rescate`, el trigger que la rescata.
create or replace function pg_temp.sto_registro()
returns table (bucket text, tabla text, columna text, forma text, rescate text) language sql immutable as $$
  values
    ('vehiculos', 'vehiculos_imagenes', 'ruta', 'columna', 'trg_vehiculo_imagen_integridad'),
    ('vehiculos', 'vehiculos_imagenes', 'ruta_miniatura', 'columna', 'trg_vehiculo_imagen_integridad'),
    ('cotizaciones', 'cotizaciones_adjuntos', 'ruta', 'columna', 'trg_comentarios_adjunto_rescatar'),
    ('artes', 'artes_imagenes', 'ruta', 'columna', 'artes_imagenes_rescatar'),
    ('artes', 'artes_imagenes', 'miniatura_ruta', 'columna', 'artes_imagenes_rescatar'),
    ('artes', 'artes_plantillas', 'miniatura_ruta', 'columna', 'artes_plantillas_rescatar'),
    ('repuestos', 'repuestos_items_imagenes', 'ruta', 'columna', 'repuestos_imagen_integridad'),
    ('documentos', 'documentos', 'ruta', 'columna', 'trg_documento_rescatar'),
    ('comprobantes', 'gastos', 'comprobante_ruta', 'columna', 'trg_gasto_rescatar'),
    ('comprobantes', 'pagos', 'comprobante_ruta', 'columna', 'trg_pago_rescatar'),
    ('comprobantes', 'repuestos_compras', 'comprobante_ruta', 'columna', 'trg_compra_rescatar'),
    ('avatares', 'perfiles', 'avatar_ruta', 'columna', 'trg_perfil_avatar_rescatar'),
    ('avatares', 'perfiles', 'avatar_miniatura_ruta', 'columna', 'trg_perfil_avatar_coherente'),
    ('marca', 'logos_empresa', 'ruta', 'columna', 'trg_logo_rescatar'),
    ('marca', 'ajustes_empresa', 'logo_ruta', 'columna', 'trg_ajustes_empresa_rescatar'),
    ('marca', 'ajustes_empresa', 'logo_oscuro_ruta', 'columna', 'trg_ajustes_empresa_rescatar'),
    ('marca', 'ajustes_empresa', 'iconos', 'jsonb', 'trg_ajustes_empresa_rescatar'),
    ('web', 'web_guias', 'portada_ruta', 'columna', 'trg_web_guia_rescatar'),
    ('web', 'web_guias', 'cuerpo_doc', 'jsonb', 'trg_web_guia_rescatar'),
    ('web', 'web_testimonios', 'foto_ruta', 'columna', 'trg_testimonio_rescatar'),
    ('importaciones', 'importaciones', 'archivo_ruta', 'columna', 'trg_importacion_rescatar')
$$;

-- Las columnas con nombre de ruta que no son de Storage, con su motivo.
create or replace function pg_temp.sto_excepciones() returns table (tabla text, columna text, motivo text) language sql immutable as $$
  values
    ('notificaciones', 'ruta', 'una ruta de la app (a dónde lleva la notificación)'),
    ('eventos_web', 'ruta', 'una ruta de la web pública (la página visitada)'),
    ('solicitudes_contacto_web', 'ruta', 'una ruta de la web pública (desde dónde escribió)'),
    ('cola_gc_storage', 'ruta', 'la cola de limpieza misma')
$$;

-- Los textos que una entrada `jsonb` tiene que tener, en la rama de su bucket (`barrido`) y en storage_refcount (`refcount`).
create or replace function pg_temp.sto_jsonb() returns table (tabla text, columna text, donde text, texto text) language sql immutable as $$
  values
    ('ajustes_empresa', 'iconos', 'barrido', $t$public.ajustes_empresa x, jsonb_each_text(coalesce(x.iconos, '{}'::jsonb)) i where i.value = o.name$t$),
    ('ajustes_empresa', 'iconos', 'refcount', $t$public.ajustes_empresa x, jsonb_each_text(coalesce(x.iconos, '{}'::jsonb)) i where p_bucket = 'marca' and i.value = p_ruta$t$),
    ('web_guias', 'cuerpo_doc', 'barrido', $t$public.web_guias x, jsonb_path_query(x.cuerpo_doc, 'lax $.content[*] ? (@.type == "image").attrs.ruta') r$t$),
    ('web_guias', 'cuerpo_doc', 'barrido', $t$public.web_guias x, jsonb_path_query(x.cuerpo_doc, 'lax $.content[*] ? (@.type == "gallery").attrs.imagenes[*].ruta') r$t$),
    ('web_guias', 'cuerpo_doc', 'barrido', $t$not exists (select 1 from en_guias g where g.ruta = o.name)$t$),
    ('web_guias', 'cuerpo_doc', 'refcount', $t$jsonb_path_query(x.cuerpo_doc, 'lax $.content[*] ? (@.type == "image").attrs.ruta') r where r #>> '{}' = p_ruta$t$),
    ('web_guias', 'cuerpo_doc', 'refcount', $t$jsonb_path_query(x.cuerpo_doc, 'lax $.content[*] ? (@.type == "gallery").attrs.imagenes[*].ruta') r where r #>> '{}' = p_ruta$t$)
$$;

-- Las columnas de texto de una tabla de `public` con nombre de ruta que no están en el registro ni en las excepciones.
create or replace function pg_temp.sto_columnas_sin_registro() returns text[] language sql stable as $$
  select coalesce(array_agg(c.relname || '.' || a.attname order by c.relname collate "C", a.attname collate "C"), '{}')
  from pg_attribute a
  join pg_class c on c.oid = a.attrelid
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r', 'p') and a.attnum > 0 and not a.attisdropped
    and a.attname ~ '^(ruta|ruta_.+|.+_ruta)$' and a.atttypid in ('text'::regtype, 'varchar'::regtype)
    and not exists (select 1 from pg_temp.sto_registro() r where r.tabla = c.relname and r.columna = a.attname)
    and not exists (select 1 from pg_temp.sto_excepciones() e where e.tabla = c.relname and e.columna = a.attname)
$$;

-- La sentencia de la rama de un bucket en storage_gc_encolar_huerfanos: la que encola con `o.bucket_id = '<bucket>'`.
create or replace function pg_temp.sto_rama(p_bucket text) returns text language sql stable as $$
  select string_agg(s, ' ')
  from regexp_split_to_table(pg_get_functiondef('public.storage_gc_encolar_huerfanos(text, interval)'::regprocedure), ';') s
  where s like '%insert into public.cola_gc_storage%' and s like '%o.bucket_id = ''' || p_bucket || '''%'
$$;

-- @test storage: toda columna con nombre de ruta de una tabla de public está en el registro de la barandilla (o es una excepción con motivo)
begin;
do $$
declare v_faltan text[] := pg_temp.sto_columnas_sin_registro(); v_viejas text;
begin
  if v_faltan <> '{}' then
    raise exception 'columnas de ruta fuera del barrido: %. Súmala a la rama de su bucket en storage_gc_encolar_huerfanos, a storage_refcount, con índice y rescate (y al registro de areas/storage/barandilla.sql)', v_faltan;
  end if;
  select string_agg(r.tabla || '.' || r.columna, ', ') into v_viejas from pg_temp.sto_registro() r
   where not exists (select 1 from pg_attribute a where a.attrelid = to_regclass('public.' || r.tabla) and a.attname = r.columna and not a.attisdropped);
  if v_viejas is not null then raise exception 'el registro nombra columnas que ya no existen: %', v_viejas; end if;
end $$;
rollback;

-- @test storage: una columna de ruta nueva fuera del registro hace caer la barandilla
begin;
do $$
begin
  alter table public.web_testimonios add column sto_ruta text;
  if not ('web_testimonios.sto_ruta' = any (pg_temp.sto_columnas_sin_registro())) then
    raise exception 'la barandilla no vio una columna de ruta nueva: %', pg_temp.sto_columnas_sin_registro();
  end if;
end $$;
rollback;

-- @test storage: cada columna del registro tiene su condición en la rama de su bucket, y ninguna rama cuenta por refcount
begin;
do $$
declare r record; v_rama text; v_falta text[] := '{}';
begin
  if pg_get_functiondef('public.storage_gc_encolar_huerfanos(text, interval)'::regprocedure) like '%storage_refcount(%' then
    raise exception 'storage_gc_encolar_huerfanos cuenta por storage_refcount: con un bucket que no conoce lo encolaría todo';
  end if;
  for r in select * from pg_temp.sto_registro() loop
    v_rama := pg_temp.sto_rama(r.bucket);
    if v_rama is null then
      v_falta := v_falta || (r.bucket || ' (sin rama)');
    elsif r.forma = 'columna' then
      if v_rama !~ ('not exists \(select 1 from public\.' || r.tabla || ' (\w+) where \1\.' || r.columna || ' = o\.name') then
        v_falta := v_falta || (r.tabla || '.' || r.columna);
      end if;
    elsif exists (select 1 from pg_temp.sto_jsonb() j
                   where j.tabla = r.tabla and j.columna = r.columna and j.donde = 'barrido' and strpos(v_rama, j.texto) = 0) then
      v_falta := v_falta || (r.tabla || '.' || r.columna);
    end if;
  end loop;
  if v_falta <> '{}' then raise exception 'faltan en la rama de su bucket de storage_gc_encolar_huerfanos: %', v_falta; end if;
end $$;
rollback;

-- @test storage: cada columna del registro tiene su línea en storage_refcount
begin;
do $$
declare r record; v_def text := pg_get_functiondef('public.storage_refcount(text, text)'::regprocedure); v_falta text[] := '{}';
begin
  for r in select * from pg_temp.sto_registro() loop
    if r.forma = 'columna' then
      if v_def !~ ('public\.' || r.tabla || '( (\w+))? where p_bucket = ''' || r.bucket || ''' and (\w+\.)?' || r.columna || ' = p_ruta') then
        v_falta := v_falta || (r.tabla || '.' || r.columna);
      end if;
    elsif exists (select 1 from pg_temp.sto_jsonb() j
                   where j.tabla = r.tabla and j.columna = r.columna and j.donde = 'refcount' and strpos(v_def, j.texto) = 0) then
      v_falta := v_falta || (r.tabla || '.' || r.columna);
    end if;
  end loop;
  if v_falta <> '{}' then raise exception 'faltan en storage_refcount: %', v_falta; end if;
end $$;
rollback;

-- @test storage: cada columna de ruta tiene un índice btree que empieza por ella (salvo ajustes_empresa, una sola fila)
begin;
do $$
declare v_falta text;
begin
  select string_agg(r.tabla || '.' || r.columna, ', ') into v_falta
  from pg_temp.sto_registro() r
  where r.forma = 'columna' and r.tabla <> 'ajustes_empresa'
    and not exists (
      select 1
      from pg_index i
      join pg_class ix on ix.oid = i.indexrelid
      join pg_am am on am.oid = ix.relam
      join pg_attribute a on a.attrelid = i.indrelid and a.attnum = i.indkey[0]
      where i.indrelid = to_regclass('public.' || r.tabla) and am.amname = 'btree' and a.attname = r.columna);
  if v_falta is not null then raise exception 'columnas de ruta sin índice propio: %', v_falta; end if;
end $$;
rollback;

-- @test storage: cada columna de ruta tiene su rescate: un trigger before de fila, de insert o de update de esa columna, que llama storage_gc_rescatar
begin;
do $$
declare v_falta text;
begin
  select string_agg(r.tabla || '.' || r.columna || ' (' || r.rescate || ')', ', ') into v_falta
  from pg_temp.sto_registro() r
  where not exists (
    select 1
    from pg_trigger t
    join pg_attribute a on a.attrelid = t.tgrelid and a.attname = r.columna
    where t.tgrelid = to_regclass('public.' || r.tabla) and t.tgname = r.rescate and not t.tgisinternal
      -- De fila (1) y before (2); de insert (4), o de update (16) de todas las columnas o de ésta.
      and t.tgtype & 3 = 3
      and (t.tgtype & 4 <> 0 or (t.tgtype & 16 <> 0 and (cardinality(t.tgattr::int2[]) = 0 or a.attnum = any (t.tgattr::int2[]))))
      and pg_get_functiondef(t.tgfoid) like '%storage_gc_rescatar(%'
      -- El genérico recibe bucket y columna; uno propio nombra la columna.
      and (pg_get_triggerdef(t.oid) like '%(''' || r.bucket || ''', ''' || r.columna || ''')%'
           or pg_get_functiondef(t.tgfoid) ~ ('new\.' || r.columna || '\M')));
  if v_falta is not null then raise exception 'columnas de ruta sin rescate: %', v_falta; end if;
end $$;
rollback;

-- @test storage: todo bucket de storage.buckets está en el registro de la barandilla (y por eso tiene su rama)
begin;
do $$
declare v_falta text;
begin
  select string_agg(b.id, ', ') into v_falta from storage.buckets b
   where not exists (select 1 from pg_temp.sto_registro() r where r.bucket = b.id);
  if v_falta is not null then raise exception 'buckets sin registro ni rama en el barrido: %', v_falta; end if;
end $$;
rollback;
