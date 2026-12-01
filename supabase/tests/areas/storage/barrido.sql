-- El barrido de huérfanos de storage-gc en los diez buckets (`storage_gc_encolar_huerfanos`, `_storage_gc_barrer`, `storage_gc_reclamar`): por cada
-- bucket lo viejo sin fila se encola y lo recién subido no; lo que una fila usa no se encola (también las imágenes del cuerpo de una guía, el
-- documento eliminado y el comprobante eliminado); una miniatura sin foto se encola; el CSV de una importación cuenta hasta que vence su detalle; un
-- bucket sin rama no se barre; reclamar barre los diez en una llamada; y el rescate cubre las tablas que ahora se barren. `storage_refcount` dice lo
-- mismo que la rama. Corre en PGlite (`pnpm db:probar`, después de la lista fija); cada bloque arma su terreno y revierte. Las rutas de este archivo
-- empiezan con `sto/` (los logos, `logos/` y su hash: lo exige la tabla).

-- Un objeto del bucket, subido hace `p_edad`.
create or replace function pg_temp.sto_objeto(p_bucket text, p_nombre text, p_edad interval) returns void language sql as $$
  insert into storage.objects (bucket_id, name, created_at) values (p_bucket, p_nombre, now() - p_edad)
$$;

-- Lo encolado de un bucket, ordenado.
create or replace function pg_temp.sto_cola(p_bucket text) returns text[] language sql stable as $$
  select coalesce(array_agg(c.ruta order by c.ruta collate "C"), '{}') from public.cola_gc_storage c where c.bucket = p_bucket
$$;

-- La cola vacía y cada cursor al principio del bucket.
create or replace function pg_temp.sto_de_cero() returns void language sql as $$
  delete from public.cola_gc_storage;
  update public.cola_gc_barrido set ultimo_nombre = '';
$$;

-- Dos personas de este archivo (su perfil nace con ellas).
create or replace function pg_temp.sto_u(n integer) returns uuid language sql immutable as $$
  select ('00000000-0000-4000-8000-0000000057' || lpad(n::text, 2, '0'))::uuid
$$;

create or replace function pg_temp.sto_personas() returns void language sql as $$
  insert into auth.users (id, email, raw_app_meta_data)
  select pg_temp.sto_u(n), 'sto' || n || '@ejemplo.com', '{"invitado": true}' from generate_series(1, 2) n
  on conflict (id) do nothing;
$$;

-- Una ruta de artes por hash (lo exige la tabla): `imagenes/` o `miniaturas/`.
create or replace function pg_temp.sto_arte(p_carpeta text, p_letra text, p_ext text) returns text language sql immutable as $$
  select p_carpeta || '/' || repeat(p_letra, 64) || '.' || p_ext
$$;

create or replace function pg_temp.sto_falla(p_sql text) returns text language plpgsql as $$
begin
  execute p_sql;
  return 'no cayó';
exception when others then
  return sqlerrm;
end;
$$;

-- @test storage: en cada bucket el barrido encola el huérfano viejo y no el recién subido
begin;
do $$
declare b text; k integer; v_buckets integer := 0;
begin
  perform pg_temp.sto_de_cero();
  for b in select x.id from storage.buckets x order by x.id collate "C" loop
    v_buckets := v_buckets + 1;
    perform pg_temp.sto_objeto(b, 'sto/viejo.bin', interval '48 hours');
    perform pg_temp.sto_objeto(b, 'sto/nuevo.bin', interval '1 hour');
    k := public.storage_gc_encolar_huerfanos(b, interval '24 hours');
    if k <> 1 or pg_temp.sto_cola(b) is distinct from array['sto/viejo.bin'] then
      raise exception 'el bucket % encoló % (devolvió %), esperaba sólo el huérfano viejo', b, pg_temp.sto_cola(b), k;
    end if;
  end loop;
  if v_buckets <> 10 then raise exception 'esperaba los diez buckets y hay %', v_buckets; end if;
end $$;
rollback;

-- @test storage: lo que una fila usa no se encola en ninguna tabla de ruta (con las imágenes del cuerpo de una guía, el documento y el comprobante eliminados), y el refcount lo cuenta
begin;
do $$
declare
  yo uuid := pg_temp.sto_u(1);
  logo text := 'logos/' || repeat('5', 64) || '.png';
  r record;
begin
  perform pg_temp.sto_de_cero();
  perform pg_temp.sto_personas();
  -- Sin triggers: las filas no necesitan a sus padres.
  set local session_replication_role = replica;
  update public.perfiles set avatar_ruta = 'sto/avatar.webp' where id = yo;
  insert into public.logos_empresa (id, nombre, ruta, tipo, ancho, alto, orden) values (gen_random_uuid(), 'Sto', logo, 'png', 10, 10, 99);
  update public.ajustes_empresa
     set logo_ruta = 'sto/logo.png', logo_oscuro_ruta = 'sto/logo-oscuro.png', iconos = '{"192": "sto/icono-192.png"}'
   where id = 1;
  insert into public.web_guias (slug, titulo, portada_ruta, cuerpo_doc) values ('sto-guia', 'Sto', 'sto/portada.webp',
    '{"type": "doc", "content": [{"type": "paragraph"}, {"type": "image", "attrs": {"ruta": "sto/cuerpo.webp"}},
      {"type": "gallery", "attrs": {"imagenes": [{"ruta": "sto/galeria-1.webp"}, {"ruta": "sto/galeria-2.webp"}]}}]}');
  insert into public.web_testimonios (cliente, texto, foto_ruta) values ('Sto', 'Sto', 'sto/testimonio.webp');
  insert into public.repuestos_items_imagenes (item_id, ruta) values (gen_random_uuid(), 'sto/repuesto.webp');
  insert into public.importaciones (usuario_id, entidad, archivo_ruta, estado) values (yo, 'vehiculos', 'sto/viva.csv', 'procesando');
  insert into public.documentos (tipo_documento_id, vehiculo_id, ruta, eliminado_en)
    values (gen_random_uuid(), gen_random_uuid(), 'sto/eliminado.pdf', now() - interval '3 days');
  insert into public.gastos (categoria_id, vehiculo_id, moneda, monto, monto_base, comprobante_ruta, eliminado_en)
    values (gen_random_uuid(), gen_random_uuid(), 'USD', 1, 1, 'sto/gasto.pdf', now());
  insert into public.pagos (concepto, vehiculo_id, moneda, monto, monto_base, comprobante_ruta) values ('Sto', gen_random_uuid(), 'USD', 1, 1, 'sto/pago.pdf');
  insert into public.repuestos_compras (proyecto_id, moneda, monto, comprobante_ruta) values (gen_random_uuid(), 'USD', 1, 'sto/compra.pdf');
  reset session_replication_role;

  create temp table sto_en_uso (bucket text, ruta text, cuenta boolean) on commit drop;
  insert into sto_en_uso values
    ('avatares', 'sto/avatar.webp', true),
    ('marca', logo, true), ('marca', 'sto/logo.png', true), ('marca', 'sto/logo-oscuro.png', true), ('marca', 'sto/icono-192.png', true),
    ('web', 'sto/portada.webp', true), ('web', 'sto/cuerpo.webp', true), ('web', 'sto/galeria-1.webp', true), ('web', 'sto/galeria-2.webp', true),
    ('web', 'sto/testimonio.webp', true),
    ('repuestos', 'sto/repuesto.webp', true),
    ('importaciones', 'sto/viva.csv', true),
    -- El documento eliminado no cuenta para el refcount (lo encola quien lo elimina), pero el barrido no lo toca.
    ('documentos', 'sto/eliminado.pdf', false),
    ('comprobantes', 'sto/gasto.pdf', true), ('comprobantes', 'sto/pago.pdf', true), ('comprobantes', 'sto/compra.pdf', true);
  insert into storage.objects (bucket_id, name, created_at) select u.bucket, u.ruta, now() - interval '48 hours' from sto_en_uso u;
  insert into storage.objects (bucket_id, name, created_at)
  select distinct u.bucket, 'sto/huerfano.bin', now() - interval '48 hours' from sto_en_uso u;

  for r in select distinct u.bucket from sto_en_uso u loop
    perform public.storage_gc_encolar_huerfanos(r.bucket, interval '24 hours');
    if pg_temp.sto_cola(r.bucket) is distinct from array['sto/huerfano.bin'] then
      raise exception 'el bucket % encoló %, esperaba sólo el huérfano', r.bucket, pg_temp.sto_cola(r.bucket);
    end if;
  end loop;
  for r in select u.bucket, u.ruta, u.cuenta from sto_en_uso u loop
    if (public.storage_refcount(r.bucket, r.ruta) > 0) is distinct from r.cuenta then
      raise exception 'storage_refcount(%, %) dio %, y el barrido no lo encoló', r.bucket, r.ruta, public.storage_refcount(r.bucket, r.ruta);
    end if;
  end loop;
end $$;
rollback;

-- @test storage: una miniatura sin foto se encola (vehículos, artes y avatares), con foto o siendo la foto misma no, y el refcount dice lo mismo
begin;
do $$
declare
  yo uuid := pg_temp.sto_u(1);
  otro uuid := pg_temp.sto_u(2);
  a text := pg_temp.sto_arte('imagenes', 'a', 'png'); am text := pg_temp.sto_arte('miniaturas', 'a', 'webp');
  b text := pg_temp.sto_arte('imagenes', 'b', 'png'); bm text := pg_temp.sto_arte('miniaturas', 'b', 'webp');
  svg text := pg_temp.sto_arte('imagenes', 'c', 'svg');
begin
  perform pg_temp.sto_de_cero();
  perform pg_temp.sto_personas();
  set local session_replication_role = replica;
  insert into public.vehiculos_imagenes (vehiculo_id, hash, ruta, ruta_miniatura, ancho, alto, bytes) values
    (gen_random_uuid(), repeat('a', 64), 'sto/a.webp', 'sto/a-m.webp', 10, 10, 10),
    (gen_random_uuid(), repeat('b', 64), 'sto/b.webp', 'sto/b-m.webp', 10, 10, 10),
    (gen_random_uuid(), repeat('c', 64), 'sto/c.webp', 'sto/c.webp', 10, 10, 10);
  insert into public.artes_imagenes (id, nombre, ruta, miniatura_ruta, tipo, ancho, alto, ambito) values
    (gen_random_uuid(), 'A', a, am, 'png', 10, 10, 'empresa'),
    (gen_random_uuid(), 'B', b, bm, 'png', 10, 10, 'empresa'),
    (gen_random_uuid(), 'SVG', svg, svg, 'svg', 10, 10, 'empresa');
  update public.perfiles set avatar_ruta = 'sto/av.webp', avatar_miniatura_ruta = 'sto/av-m.webp' where id = yo;
  update public.perfiles set avatar_ruta = 'sto/sin.webp', avatar_miniatura_ruta = 'sto/sin-m.webp' where id = otro;
  reset session_replication_role;
  -- La foto `b` (y el avatar `sin`) ya no está en Storage; su miniatura, sí.
  insert into storage.objects (bucket_id, name, created_at)
  select v.bucket, v.nombre, now() - interval '48 hours' from (values
    ('vehiculos', 'sto/a.webp'), ('vehiculos', 'sto/a-m.webp'), ('vehiculos', 'sto/b-m.webp'), ('vehiculos', 'sto/c.webp'),
    ('artes', a), ('artes', am), ('artes', bm), ('artes', svg),
    ('avatares', 'sto/av.webp'), ('avatares', 'sto/av-m.webp'), ('avatares', 'sto/sin-m.webp')) v(bucket, nombre);

  perform public.storage_gc_encolar_huerfanos(x.bucket, interval '24 hours') from unnest(array['vehiculos', 'artes', 'avatares']) x(bucket);
  if pg_temp.sto_cola('vehiculos') is distinct from array['sto/b-m.webp'] then raise exception 'vehiculos encoló %, esperaba la miniatura sin foto', pg_temp.sto_cola('vehiculos'); end if;
  if pg_temp.sto_cola('artes') is distinct from array[bm] then raise exception 'artes encoló %, esperaba la miniatura sin foto', pg_temp.sto_cola('artes'); end if;
  if pg_temp.sto_cola('avatares') is distinct from array['sto/sin-m.webp'] then raise exception 'avatares encoló %, esperaba la miniatura sin avatar', pg_temp.sto_cola('avatares'); end if;

  if public.storage_refcount('vehiculos', 'sto/b-m.webp') <> 0 or public.storage_refcount('vehiculos', 'sto/a-m.webp') <> 1 then
    raise exception 'la miniatura de vehiculos contó % sin foto y % con foto', public.storage_refcount('vehiculos', 'sto/b-m.webp'), public.storage_refcount('vehiculos', 'sto/a-m.webp');
  end if;
  if public.storage_refcount('vehiculos', 'sto/c.webp') <> 2 then raise exception 'la foto chica debía contar por sus dos columnas: %', public.storage_refcount('vehiculos', 'sto/c.webp'); end if;
  if public.storage_refcount('artes', bm) <> 0 or public.storage_refcount('artes', am) <> 1 or public.storage_refcount('artes', svg) <> 1 then
    raise exception 'artes contó % sin foto, % con foto y % el SVG', public.storage_refcount('artes', bm), public.storage_refcount('artes', am), public.storage_refcount('artes', svg);
  end if;
  if public.storage_refcount('avatares', 'sto/sin-m.webp') <> 0 or public.storage_refcount('avatares', 'sto/av-m.webp') <> 1 then
    raise exception 'la miniatura del avatar contó % sin avatar y % con avatar', public.storage_refcount('avatares', 'sto/sin-m.webp'), public.storage_refcount('avatares', 'sto/av-m.webp');
  end if;
end $$;
rollback;

-- @test storage: el CSV de una importación terminada o fallida hace más de 30 días se encola; el de una más nueva o en curso, no
begin;
do $$
declare yo uuid := pg_temp.sto_u(1); r record;
begin
  perform pg_temp.sto_de_cero();
  perform pg_temp.sto_personas();
  set local session_replication_role = replica;
  insert into public.importaciones (usuario_id, entidad, archivo_ruta, estado, terminada_en) values
    (yo, 'vehiculos', 'sto/terminada-31.csv', 'terminada', now() - interval '31 days'),
    (yo, 'vehiculos', 'sto/fallida-31.csv', 'fallida', now() - interval '31 days'),
    (yo, 'vehiculos', 'sto/terminada-29.csv', 'terminada', now() - interval '29 days'),
    (yo, 'vehiculos', 'sto/pendiente.csv', 'pendiente', null);
  reset session_replication_role;
  insert into storage.objects (bucket_id, name, created_at)
  select 'importaciones', i.archivo_ruta, now() - interval '40 days' from public.importaciones i where i.archivo_ruta like 'sto/%';

  perform public.storage_gc_encolar_huerfanos('importaciones', interval '24 hours');
  if pg_temp.sto_cola('importaciones') is distinct from array['sto/fallida-31.csv', 'sto/terminada-31.csv'] then
    raise exception 'importaciones encoló %, esperaba los dos CSV vencidos', pg_temp.sto_cola('importaciones');
  end if;
  for r in select x.ruta, x.cuenta from (values ('sto/terminada-31.csv', 0), ('sto/fallida-31.csv', 0), ('sto/terminada-29.csv', 1), ('sto/pendiente.csv', 1)) x(ruta, cuenta) loop
    if public.storage_refcount('importaciones', r.ruta) <> r.cuenta then
      raise exception 'storage_refcount de % dio %, esperaba %', r.ruta, public.storage_refcount('importaciones', r.ruta), r.cuenta;
    end if;
  end loop;
end $$;
rollback;

-- @test storage: un bucket sin rama no se barre: devuelve 0, no encola nada y no deja cursor
begin;
do $$
declare k integer;
begin
  perform pg_temp.sto_de_cero();
  perform pg_temp.sto_objeto('sto-sin-rama', 'sto/viejo.bin', interval '48 hours');
  k := public.storage_gc_encolar_huerfanos('sto-sin-rama', interval '24 hours');
  if k <> 0 or exists (select 1 from public.cola_gc_storage c where c.bucket = 'sto-sin-rama') then raise exception 'un bucket sin rama encoló (%)', k; end if;
  if exists (select 1 from public.cola_gc_barrido g where g.bucket = 'sto-sin-rama') then raise exception 'un bucket sin rama dejó cursor'; end if;
end $$;
rollback;

-- @test storage: reclamar barre los diez buckets en una llamada (saltando uno sin rama) y devuelve sólo lo que cumplió la gracia
begin;
do $$
declare b text; v_esperado jsonb; v_devuelto jsonb;
begin
  perform pg_temp.sto_de_cero();
  -- Los cursores como los deja la migración: uno por bucket. Y un bucket creado a mano, sin rama.
  delete from public.cola_gc_barrido;
  insert into storage.buckets (id, name) values ('sto-sin-rama', 'sto-sin-rama');
  insert into public.cola_gc_barrido (bucket) select x.id from storage.buckets x;
  for b in select x.id from storage.buckets x loop
    perform pg_temp.sto_objeto(b, 'sto/viejo.bin', interval '48 hours');
    perform pg_temp.sto_objeto(b, 'sto/nuevo.bin', interval '1 hour');
  end loop;

  select jsonb_agg(jsonb_build_array(x.id, 'sto/viejo.bin') order by x.id collate "C") into v_esperado
    from storage.buckets x where x.id <> 'sto-sin-rama';
  select jsonb_agg(jsonb_build_array(c.bucket, c.ruta) order by c.bucket collate "C", c.ruta collate "C") into v_devuelto
    from public.storage_gc_reclamar(100) c;
  if v_devuelto is distinct from v_esperado then raise exception 'reclamar devolvió %, esperaba %', v_devuelto, v_esperado; end if;
  if exists (select 1 from public.cola_gc_storage c where c.bucket = 'sto-sin-rama' or c.ruta = 'sto/nuevo.bin') then
    raise exception 'reclamar encoló lo recién subido o un bucket sin rama';
  end if;
  if exists (select 1 from public.cola_gc_barrido g where g.bucket <> 'sto-sin-rama' and g.actualizado_en <> now()) then
    raise exception 'el barrido no pasó por todos los buckets en una llamada';
  end if;
end $$;
rollback;

-- @test storage: el rescate cubre las tablas que ahora se barren: lo reclamado no vuelve a usarse y lo encolado sale de la cola
begin;
do $$
declare yo uuid := pg_temp.sto_u(1); v text;
begin
  perform pg_temp.sto_de_cero();
  perform pg_temp.sto_personas();
  insert into public.cola_gc_storage (bucket, ruta, reclamado_en) values
    ('avatares', yo || '/' || repeat('9', 64) || '.webp', now()), ('marca', 'sto/icono-reclamado.png', now());
  insert into public.cola_gc_storage (bucket, ruta) values ('web', 'sto/testimonio.webp'), ('web', 'sto/cuerpo.webp'), ('web', 'sto/galeria.webp');

  v := pg_temp.sto_falla(format('update public.perfiles set avatar_ruta = %L where id = %L', yo || '/' || repeat('9', 64) || '.webp', yo));
  if v not like 'Ese archivo se está limpiando%' then raise exception 'el avatar sobre un objeto reclamado esperaba el aviso del rescate, dio %', v; end if;
  v := pg_temp.sto_falla($q$update public.ajustes_empresa set iconos = '{"512": "sto/icono-reclamado.png"}' where id = 1$q$);
  if v not like 'Ese archivo se está limpiando%' then raise exception 'un ícono sobre un objeto reclamado esperaba el aviso del rescate, dio %', v; end if;

  insert into public.web_testimonios (cliente, texto, foto_ruta) values ('Sto', 'Sto', 'sto/testimonio.webp');
  insert into public.web_guias (slug, titulo, cuerpo_doc) values ('sto-rescate', 'Sto',
    '{"type": "doc", "content": [{"type": "image", "attrs": {"ruta": "sto/cuerpo.webp"}}, {"type": "gallery", "attrs": {"imagenes": [{"ruta": "sto/galeria.webp"}]}}]}');
  if pg_temp.sto_cola('web') <> '{}' then raise exception 'el testimonio o la guía no sacaron sus rutas de la cola: %', pg_temp.sto_cola('web'); end if;
end $$;
rollback;
