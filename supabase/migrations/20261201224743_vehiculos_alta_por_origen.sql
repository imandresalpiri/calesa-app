-- El alta de vehículo de cada origen (docs/GLOSARIO.md › «Acomodo del alta», «Campo que abre activo»): qué tarjetas lleva el formulario de
-- «Nuevo vehículo» y dónde va cada control (el mismo acomodo que «Nuevo lead»), y en qué control abre el foco. Los elige quien gestiona el
-- origen en su pestaña «Alta» (`origenes.gestionar` en ese origen), cada uno con su versión; cada persona cambia el campo que abre activo para
-- sí con la preferencia `vehiculos.alta.campo_activo.<origen>`. Se resuelve en el navegador: lo de la persona → lo del origen → el de fábrica,
-- saltando lo que ya no está en el alta.

-- 1) Un validador de la forma para todo acomodo: el de leads con sus obligatorios y su motivo por parámetro. Inmutable (lo usan dos `check`).
create or replace function public._acomodo_del_alta_motivo(p jsonb, p_obligatorios text[], p_falta text)
returns text
language plpgsql immutable
set search_path = ''
as $$
declare
  -- Espejo de los topes de src/shared/lib/acomodo/forma.ts; los obligatorios y su motivo, del alta que valida (`ObligatoriosDelAcomodo`).
  v_tope_de_tarjetas constant int := 20;
  v_tope_de_campos constant int := 200;
  v_tope_de_bytes constant int := 32768;
  v_tarjetas jsonb;
  v_t jsonb;
  v_c jsonb;
  v_k text;
  v_texto text;
  v_nombre text;
  v_ids text[] := '{}'::text[];
  v_claves text[] := '{}'::text[];
  v_nombres text[] := '{}'::text[];
  v_col int[] := '{}'::int[];
  v_fil int[] := '{}'::int[];
  v_anc int[] := '{}'::int[];
  v_alt int[] := '{}'::int[];
begin
  if p is null then
    return null;
  end if;
  if jsonb_typeof(p) <> 'object' or p -> 'version' is distinct from '1'::jsonb then
    return 'Este acomodo no tiene una forma que se conozca: recarga la página.';
  end if;
  if octet_length(p::text) > v_tope_de_bytes then
    return 'El acomodo pasa de 32 KB: quita tarjetas o acorta sus textos.';
  end if;
  v_tarjetas := p -> 'tarjetas';
  if jsonb_typeof(v_tarjetas) is distinct from 'array' or jsonb_array_length(v_tarjetas) = 0 then
    return 'El formulario necesita al menos una tarjeta.';
  end if;
  if jsonb_array_length(v_tarjetas) > v_tope_de_tarjetas then
    return 'Hasta 20 tarjetas.';
  end if;
  for v_t in select x.value from jsonb_array_elements(v_tarjetas) x loop
    if jsonb_typeof(v_t) <> 'object' or jsonb_typeof(v_t -> 'id') is distinct from 'string'
       or (v_t ->> 'id') !~ '^[a-z0-9-]{1,48}$' then
      return 'Una tarjeta no tiene un id válido.';
    end if;
    if (v_t ->> 'id') = any (v_ids) then
      return 'Dos tarjetas tienen el mismo id: «' || (v_t ->> 'id') || '».';
    end if;
    v_ids := v_ids || (v_t ->> 'id');
    -- Cómo se nombra en un motivo: su título o, si es el automático, su id.
    v_nombre := coalesce(case when jsonb_typeof(v_t -> 'titulo') = 'string' then v_t ->> 'titulo' end, v_t ->> 'id');
    if coalesce(jsonb_typeof(v_t -> 'titulo'), 'null') <> 'null' then
      v_texto := v_t ->> 'titulo';
      if jsonb_typeof(v_t -> 'titulo') <> 'string' or char_length(v_texto) not between 1 and 60
         or v_texto ~ '^[[:space:]]|[[:space:]]$' then
        return 'El título de «' || (v_t ->> 'id') || '» tiene de 1 a 60 letras, sin espacios en los bordes.';
      end if;
    end if;
    if coalesce(jsonb_typeof(v_t -> 'nota'), 'null') <> 'null'
       and (jsonb_typeof(v_t -> 'nota') <> 'string' or char_length(v_t ->> 'nota') > 120) then
      return 'La descripción de «' || v_nombre || '» tiene hasta 120 letras.';
    end if;
    foreach v_k in array array['columna', 'fila', 'ancho', 'alto'] loop
      if jsonb_typeof(v_t -> v_k) is distinct from 'number' or (v_t ->> v_k) !~ '^[0-9]{1,3}$' then
        return 'El lugar de «' || v_nombre || '» no se puede leer.';
      end if;
    end loop;
    if (v_t ->> 'columna')::int not between 1 and 12 or (v_t ->> 'fila')::int not between 1 and 200
       or (v_t ->> 'ancho')::int not between 1 and 12 or (v_t ->> 'alto')::int not between 1 and 6 then
      return 'El lugar de «' || v_nombre || '» va de la columna 1 a la 12, de la fila 1 a la 200, con hasta 6 filas de alto.';
    end if;
    if (v_t ->> 'columna')::int + (v_t ->> 'ancho')::int - 1 > 12 then
      return '«' || v_nombre || '» se sale de las 12 columnas.';
    end if;
    v_nombres := v_nombres || v_nombre;
    v_col := v_col || (v_t ->> 'columna')::int;
    v_fil := v_fil || (v_t ->> 'fila')::int;
    v_anc := v_anc || (v_t ->> 'ancho')::int;
    v_alt := v_alt || (v_t ->> 'alto')::int;
    if jsonb_typeof(v_t -> 'campos') is distinct from 'array' then
      return 'Los campos de «' || v_nombre || '» no se pueden leer.';
    end if;
    for v_c in select x.value from jsonb_array_elements(v_t -> 'campos') x loop
      if jsonb_typeof(v_c) <> 'object' or jsonb_typeof(v_c -> 'clave') is distinct from 'string'
         or (v_c ->> 'clave') !~ '^[a-z][a-z0-9_]{1,40}$'
         or jsonb_typeof(v_c -> 'ancho') is distinct from 'string'
         or (v_c ->> 'ancho') not in ('tercio', 'mitad', 'entera') then
        return 'Un campo de «' || v_nombre || '» no tiene una clave o un ancho válidos.';
      end if;
      if (v_c ->> 'clave') = any (v_claves) then
        return 'El campo «' || (v_c ->> 'clave') || '» está dos veces en el formulario.';
      end if;
      v_claves := v_claves || (v_c ->> 'clave');
      if cardinality(v_claves) > v_tope_de_campos then
        return 'Hasta 200 campos en el formulario.';
      end if;
    end loop;
  end loop;
  if not (coalesce(p_obligatorios, '{}'::text[]) <@ v_claves) then
    return p_falta;
  end if;
  for i in 1 .. cardinality(v_col) loop
    for j in i + 1 .. cardinality(v_col) loop
      if v_col[i] <= v_col[j] + v_anc[j] - 1 and v_col[j] <= v_col[i] + v_anc[i] - 1
         and v_fil[i] <= v_fil[j] + v_alt[j] - 1 and v_fil[j] <= v_fil[i] + v_alt[i] - 1 then
        return 'Dos tarjetas se pisan: «' || v_nombres[i] || '» y «' || v_nombres[j] || '».';
      end if;
    end loop;
  end loop;
  return null;
end;
$$;

revoke all on function public._acomodo_del_alta_motivo(jsonb, text[], text) from public, anon;
grant execute on function public._acomodo_del_alta_motivo(jsonb, text[], text) to authenticated, service_role;

comment on function public._acomodo_del_alta_motivo(jsonb, text[], text) is
  'Por qué un acomodo del alta no se puede guardar (nulo: sirve): forma, topes, lugares sin pisarse y los obligatorios (p_obligatorios; si falta alguno, p_falta). Espejo de validarElAcomodo() (src/shared/lib/acomodo/validar.ts).';

-- «Nuevo lead»: el mismo de siempre (misma firma, mismos motivos), sobre el genérico. El `check` de `ajustes_leads` no cambia.
create or replace function public._alta_acomodo_motivo(p jsonb)
returns text
language sql immutable
set search_path = ''
as $$
  select public._acomodo_del_alta_motivo(p, array['telefono_principal', 'nombre'],
    'Nombre y teléfono tienen que estar en el formulario.');
$$;

-- El alta de vehículo: el título es el único obligatorio (espejo de OBLIGATORIOS_DEL_ALTA_DE_VEHICULO en
-- src/modules/vehiculos/entities/modelo-del-alta.ts).
create or replace function public._vehiculo_alta_acomodo_motivo(p jsonb)
returns text
language sql immutable
set search_path = ''
as $$
  select public._acomodo_del_alta_motivo(p, array['titulo'], 'El título tiene que estar en el formulario.');
$$;

revoke all on function public._vehiculo_alta_acomodo_motivo(jsonb) from public, anon;
grant execute on function public._vehiculo_alta_acomodo_motivo(jsonb) to authenticated, service_role;

comment on function public._vehiculo_alta_acomodo_motivo(jsonb) is
  'Por qué un acomodo del alta de vehículo no se puede guardar: _acomodo_del_alta_motivo() con el título como obligatorio.';

-- 2) `traer_de_la_subasta` (el bloque que pega enlaces de apibara) es un control del alta: ningún campo del layout puede tomar ese nombre.
create or replace function public._origen_clave_reservada(p_clave text)
returns boolean
language sql immutable
set search_path = ''
as $$
  select p_clave = any (array['marca', 'modelo', 'anio', 'vin', 'lote', 'precio', 'precio_negociable', 'acepta_permuta',
    'placado', 'kilometraje', 'titulo', 'plataforma', 'url_origen', 'categoria_id', 'atributos', 'traer_de_la_subasta']);
$$;

-- 3) Una fila por origen, aparte de `origenes`: guardarla no mueve la versión de «Datos» ni dispara la auditoría ni la web del origen. Dos
--    versiones (el acomodo y el campo activo), cada una con quién la cambió (lo nombra el PT409; sin FK: si ya no está, «Otra persona»).
create table public.vehiculos_alta_por_origen (
  origen_id uuid primary key references public.origenes (id) on delete cascade,
  acomodo jsonb,
  acomodo_actualizado_en timestamptz not null default now(),
  acomodo_actualizado_por uuid,
  campo_activo text,
  campo_activo_actualizado_en timestamptz not null default now(),
  campo_activo_actualizado_por uuid,
  constraint vehiculos_alta_acomodo_valido check (acomodo is null or public._vehiculo_alta_acomodo_motivo(acomodo) is null),
  constraint vehiculos_alta_campo_activo_forma check (campo_activo is null or campo_activo ~ '^[a-z][a-z0-9_]{1,40}$')
);

comment on table public.vehiculos_alta_por_origen is
  'El alta de vehículo de cada origen: su acomodo (nulo: el de fábrica) y su campo que abre activo (nulo: el de fábrica), cada uno con su versión. Una fila por origen (la pone trg_origen_crear_alta). Se lee por la PK; sólo se escribe por vehiculo_alta_acomodo_guardar() y vehiculo_alta_campo_activo_guardar().';
comment on column public.vehiculos_alta_por_origen.acomodo is
  'Las tarjetas del formulario y sus controles (la forma de _acomodo_del_alta_motivo()). Las claves son las de la base: los comunes (titulo, url_origen…), las de origenes_campos y traer_de_la_subasta. Una que ya no está se salta al leer.';
comment on column public.vehiculos_alta_por_origen.campo_activo is
  'El control que recibe el foco al abrir el alta. Uno que ya no está en el alta se salta al abrir (abre en el de fábrica).';

alter table public.vehiculos_alta_por_origen enable row level security;
revoke all on table public.vehiculos_alta_por_origen from anon, authenticated;
grant select on table public.vehiculos_alta_por_origen to authenticated;
grant all on table public.vehiculos_alta_por_origen to service_role;

-- Configuración, como `origenes`: la lee toda cuenta que entra (el alta de quien crea, la pestaña de quien gestiona).
create policy "vehiculos_alta_por_origen: leer" on public.vehiculos_alta_por_origen
  for select to authenticated using (true);

-- 4) La fila nace con el origen (como su flujo): las dos RPC son siempre de edición.
create or replace function public.origen_crear_alta()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  insert into public.vehiculos_alta_por_origen (origen_id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

revoke all on function public.origen_crear_alta() from public, anon, authenticated;

create trigger trg_origen_crear_alta
  after insert on public.origenes
  for each row execute function public.origen_crear_alta();

insert into public.vehiculos_alta_por_origen (origen_id)
select o.id from public.origenes o
on conflict do nothing;

-- 5) Guardar el acomodo del alta de un origen (nulo: vuelve el de fábrica): `origenes.gestionar` en ese origen, la forma válida, la versión con
--    quién y cuándo. El mismo valor no mueve la versión.
create or replace function public.vehiculo_alta_acomodo_guardar(p_origen uuid, p_acomodo jsonb, p_actualizado_en_esperado timestamptz)
returns timestamptz
language plpgsql security definer
set search_path = ''
as $$
declare
  a public.vehiculos_alta_por_origen;
  v_acomodo jsonb := case when jsonb_typeof(p_acomodo) = 'null' then null else p_acomodo end;
  v_motivo text;
  v_origen text;
  v_nombre text;
  v_mensaje text;
begin
  perform public.assert_permiso('origenes.gestionar', p_origen);
  v_motivo := public._vehiculo_alta_acomodo_motivo(v_acomodo);
  if v_motivo is not null then
    raise exception '%', v_motivo using errcode = '22023', hint = 'acomodo';
  end if;
  select * into a from public.vehiculos_alta_por_origen x where x.origen_id = p_origen for update;
  if not found then
    raise exception 'Ese origen ya no existe.' using errcode = 'PT409';
  end if;
  if p_actualizado_en_esperado is not null and a.acomodo_actualizado_en is distinct from p_actualizado_en_esperado then
    select o.nombre into v_origen from public.origenes o where o.id = p_origen;
    if a.acomodo_actualizado_por is not null and a.acomodo_actualizado_por = (select auth.uid()) then
      v_mensaje := format('Cambiaste el acomodo del alta de %s %s desde otra ventana. Recarga para seguir desde ahí.',
        v_origen, public._hace(a.acomodo_actualizado_en));
    else
      if a.acomodo_actualizado_por is not null then
        select nullif(btrim(p.nombre), '') into v_nombre from public.perfiles p where p.id = a.acomodo_actualizado_por;
      end if;
      v_mensaje := format('%s cambió el acomodo del alta de %s %s.', coalesce(v_nombre, 'Otra persona'), v_origen,
        public._hace(a.acomodo_actualizado_en));
    end if;
  end if;
  perform public._exigir_version(a.acomodo_actualizado_en, p_actualizado_en_esperado, v_mensaje);
  if v_acomodo is not distinct from a.acomodo then
    return a.acomodo_actualizado_en;
  end if;
  update public.vehiculos_alta_por_origen
     set acomodo = v_acomodo,
         acomodo_actualizado_en = greatest(clock_timestamp(), a.acomodo_actualizado_en + interval '1 microsecond'),
         acomodo_actualizado_por = (select auth.uid())
   where origen_id = p_origen
  returning acomodo_actualizado_en into a.acomodo_actualizado_en;
  return a.acomodo_actualizado_en;
end;
$$;

revoke all on function public.vehiculo_alta_acomodo_guardar(uuid, jsonb, timestamptz) from public, anon;
grant execute on function public.vehiculo_alta_acomodo_guardar(uuid, jsonb, timestamptz) to authenticated, service_role;

comment on function public.vehiculo_alta_acomodo_guardar(uuid, jsonb, timestamptz) is
  'Guarda el acomodo del alta de vehículo de un origen (nulo: el de fábrica). origenes.gestionar en ese origen; 22023 con hint acomodo (la forma); PT409 con quién y cuándo. Devuelve la versión.';

-- 6) Guardar el campo que abre activo de un origen (nulo: el de fábrica): un común de su tipo, el bloque de la subasta en un origen de subasta
--    o un campo activo del origen.
create or replace function public.vehiculo_alta_campo_activo_guardar(p_origen uuid, p_campo text, p_actualizado_en_esperado timestamptz)
returns timestamptz
language plpgsql security definer
set search_path = ''
as $$
declare
  -- Espejo de los controles del alta (src/modules/vehiculos/entities/modelo-del-alta.ts).
  v_comunes constant text[] := array['titulo', 'marca', 'modelo', 'anio', 'vin', 'categoria_id', 'kilometraje', 'placado', 'precio',
    'precio_negociable', 'acepta_permuta'];
  v_de_subasta constant text[] := array['lote', 'plataforma', 'url_origen', 'traer_de_la_subasta'];
  -- En blanco es nulo (el de fábrica): el tipo generado del cliente no admite `null`.
  v_campo text := nullif(p_campo, '');
  a public.vehiculos_alta_por_origen;
  v_tipo public.tipo_origen;
  v_origen text;
  v_existe boolean;
  v_nombre text;
  v_mensaje text;
begin
  perform public.assert_permiso('origenes.gestionar', p_origen);
  select o.tipo, o.nombre into v_tipo, v_origen from public.origenes o where o.id = p_origen;
  -- Por la única de (origen_id, clave) de `origenes_campos`.
  v_existe := v_campo is null
    or v_campo = any (v_comunes)
    or (v_tipo = 'subasta' and v_campo = any (v_de_subasta))
    or exists (select 1 from public.origenes_campos c where c.origen_id = p_origen and c.clave = v_campo and c.activo);
  if not v_existe then
    raise exception 'Ese campo ya no está en el alta de este origen.' using errcode = '22023', hint = 'campo';
  end if;
  select * into a from public.vehiculos_alta_por_origen x where x.origen_id = p_origen for update;
  if not found then
    raise exception 'Ese origen ya no existe.' using errcode = 'PT409';
  end if;
  if p_actualizado_en_esperado is not null and a.campo_activo_actualizado_en is distinct from p_actualizado_en_esperado then
    if a.campo_activo_actualizado_por is not null and a.campo_activo_actualizado_por = (select auth.uid()) then
      v_mensaje := format('Cambiaste el campo que abre activo en el alta de %s %s desde otra ventana. Recarga para seguir desde ahí.',
        v_origen, public._hace(a.campo_activo_actualizado_en));
    else
      if a.campo_activo_actualizado_por is not null then
        select nullif(btrim(p.nombre), '') into v_nombre from public.perfiles p where p.id = a.campo_activo_actualizado_por;
      end if;
      v_mensaje := format('%s cambió el campo que abre activo en el alta de %s %s.', coalesce(v_nombre, 'Otra persona'), v_origen,
        public._hace(a.campo_activo_actualizado_en));
    end if;
  end if;
  perform public._exigir_version(a.campo_activo_actualizado_en, p_actualizado_en_esperado, v_mensaje);
  if v_campo is not distinct from a.campo_activo then
    return a.campo_activo_actualizado_en;
  end if;
  update public.vehiculos_alta_por_origen
     set campo_activo = v_campo,
         campo_activo_actualizado_en = greatest(clock_timestamp(), a.campo_activo_actualizado_en + interval '1 microsecond'),
         campo_activo_actualizado_por = (select auth.uid())
   where origen_id = p_origen
  returning campo_activo_actualizado_en into a.campo_activo_actualizado_en;
  return a.campo_activo_actualizado_en;
end;
$$;

revoke all on function public.vehiculo_alta_campo_activo_guardar(uuid, text, timestamptz) from public, anon;
grant execute on function public.vehiculo_alta_campo_activo_guardar(uuid, text, timestamptz) to authenticated, service_role;

comment on function public.vehiculo_alta_campo_activo_guardar(uuid, text, timestamptz) is
  'Guarda el campo que abre activo en el alta de vehículo de un origen (nulo o en blanco: el de fábrica): un común de su tipo, traer_de_la_subasta en uno de subasta o un campo activo del origen. origenes.gestionar en ese origen; 22023 con hint campo; PT409 con quién y cuándo. Devuelve la versión.';

-- 7) La preferencia de cada persona, una por origen: la clave de un control. Que siga en el alta lo decide el navegador al abrir (una vieja,
--    o la de un origen borrado, no se borra: se salta). Sin fila = lo del origen.
alter table public.preferencias_usuario
  add constraint preferencias_campo_activo_de_vehiculos_valida
  check (clave not like 'vehiculos.alta.campo_activo.%'
         or (clave ~ '^vehiculos\.alta\.campo_activo\.[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
             and jsonb_typeof(valor) = 'string' and valor #>> '{}' ~ '^[a-z][a-z0-9_]{1,40}$'));

-- 8) El permiso que gobierna las RPC nuevas lo dice (la nube no vuelve a correr el seed; localmente lo pone `seed.sql`).
update public.permisos
   set aplicado_en = aplicado_en || ', vehiculo_alta_acomodo_guardar, vehiculo_alta_campo_activo_guardar'
 where clave = 'origenes.gestionar' and aplicado_en not like '%vehiculo_alta_acomodo_guardar%';
