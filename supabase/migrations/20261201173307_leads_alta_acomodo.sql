-- El acomodo del formulario «Nuevo lead» (docs/GLOSARIO.md › «Acomodo del alta»): dónde va cada tarjeta en una rejilla de 12 columnas y qué
-- controles lleva, en qué orden y a qué ancho. Lo arma en Configuración › Leads › Formulario de alta quien tiene `leads.configurar`, con su
-- propia versión en `ajustes_leads`, y lo ven todos al abrir el alta. Nulo es el de fábrica, que se calcula en el navegador con los campos de
-- hoy (un grupo nuevo aparece solo). La base valida la forma (`_alta_acomodo_motivo()`, en la RPC y en un `check`) pero no que cada clave
-- exista: un campo borrado o apagado se salta al dibujar, y uno nuevo cae en la última tarjeta de su grupo. El alta lo recibe en
-- `lead_alta_contexto()`, en el mismo viaje.

-- 1) Las columnas: el acomodo, su versión y quién lo cambió por última vez (para decirlo en el PT409; sin FK: si la persona ya no está, «Otra
--    persona»). La fila única ya existe: queda en el de fábrica (nulo).
alter table public.ajustes_leads
  add column alta_acomodo jsonb,
  add column alta_acomodo_actualizado_en timestamptz not null default now(),
  add column alta_acomodo_actualizado_por uuid;

comment on column public.ajustes_leads.alta_acomodo is
  'Acomodo de «Nuevo lead»: {version: 1, tarjetas: [{id, titulo, nota, columna, fila, ancho, alto, campos: [{clave, ancho: tercio|mitad|entera}]}]}. Nulo: el de fábrica. Sólo por alta_acomodo_guardar(); la forma la valida _alta_acomodo_motivo().';
comment on column public.ajustes_leads.alta_acomodo_actualizado_en is
  'Versión del acomodo del alta (PT409 en `alta_acomodo_guardar()`), independiente de la del campo que abre activo y de las demás.';
comment on column public.ajustes_leads.alta_acomodo_actualizado_por is
  'Quién cambió por última vez el acomodo del alta: lo nombra el PT409. Sin FK: si ya no está, «Otra persona».';

-- 2) Por qué un acomodo no sirve (nulo: sirve). Espejo de `validarElAcomodo()` (src/modules/leads/entities/validar-el-acomodo.ts): los mismos
--    motivos, en el mismo orden. Inmutable, sin `format()` (es estable): la usa un `check`.
create or replace function public._alta_acomodo_motivo(p jsonb)
returns text
language plpgsql immutable
set search_path = ''
as $$
declare
  -- Espejo de OBLIGATORIOS_DEL_ACOMODO y de los topes de src/modules/leads/entities/acomodo-del-alta.ts.
  v_obligatorios constant text[] := array['telefono_principal', 'nombre'];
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
  if not (v_obligatorios <@ v_claves) then
    return 'Nombre y teléfono tienen que estar en el formulario.';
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

revoke all on function public._alta_acomodo_motivo(jsonb) from public, anon;
grant execute on function public._alta_acomodo_motivo(jsonb) to authenticated, service_role;

comment on function public._alta_acomodo_motivo(jsonb) is
  'Por qué un acomodo de «Nuevo lead» no sirve (nulo: sirve; nulo también el de fábrica). Forma v1, topes (20 tarjetas, 200 campos, 32 KB), lugares en la rejilla de 12 columnas sin pisarse, claves sin repetir, nombre y teléfono presentes. Espejo de validarElAcomodo(). No mira si las claves existen.';

-- 3) La tabla no acepta un acomodo que no sirve, venga de donde venga.
alter table public.ajustes_leads
  add constraint ajustes_leads_alta_acomodo_valido
  check (alta_acomodo is null or public._alta_acomodo_motivo(alta_acomodo) is null);

-- 4) Guardar el acomodo (nulo: el de fábrica): `leads.configurar`, la forma y la versión con quién y cuándo.
create or replace function public.alta_acomodo_guardar(p_acomodo jsonb, p_actualizado_en_esperado timestamptz)
returns timestamptz
language plpgsql security definer
set search_path = ''
as $$
declare
  a public.ajustes_leads;
  v_acomodo jsonb := case when jsonb_typeof(p_acomodo) = 'null' then null else p_acomodo end;
  v_motivo text;
  v_nombre text;
  v_mensaje text;
begin
  perform public.assert_permiso('leads.configurar');
  v_motivo := public._alta_acomodo_motivo(v_acomodo);
  if v_motivo is not null then
    raise exception '%', v_motivo using errcode = '22023', hint = 'acomodo';
  end if;
  select * into a from public.ajustes_leads where id = 1 for update;
  if p_actualizado_en_esperado is not null and a.alta_acomodo_actualizado_en is distinct from p_actualizado_en_esperado then
    if a.alta_acomodo_actualizado_por is not null and a.alta_acomodo_actualizado_por = (select auth.uid()) then
      v_mensaje := format('Cambiaste el acomodo del formulario de alta %s desde otra ventana. Recarga para seguir desde ahí.',
        public._hace(a.alta_acomodo_actualizado_en));
    else
      if a.alta_acomodo_actualizado_por is not null then
        select nullif(btrim(p.nombre), '') into v_nombre from public.perfiles p where p.id = a.alta_acomodo_actualizado_por;
      end if;
      v_mensaje := format('%s cambió el acomodo del formulario de alta %s.', coalesce(v_nombre, 'Otra persona'),
        public._hace(a.alta_acomodo_actualizado_en));
    end if;
  end if;
  perform public._exigir_version(a.alta_acomodo_actualizado_en, p_actualizado_en_esperado, v_mensaje);
  if v_acomodo is not distinct from a.alta_acomodo then
    return a.alta_acomodo_actualizado_en;
  end if;
  update public.ajustes_leads
     set alta_acomodo = v_acomodo,
         alta_acomodo_actualizado_en = greatest(clock_timestamp(), a.alta_acomodo_actualizado_en + interval '1 microsecond'),
         alta_acomodo_actualizado_por = (select auth.uid())
   where id = 1
  returning alta_acomodo_actualizado_en into a.alta_acomodo_actualizado_en;
  return a.alta_acomodo_actualizado_en;
end;
$$;

revoke all on function public.alta_acomodo_guardar(jsonb, timestamptz) from public, anon;
grant execute on function public.alta_acomodo_guardar(jsonb, timestamptz) to authenticated, service_role;

comment on function public.alta_acomodo_guardar(jsonb, timestamptz) is
  'Guarda el acomodo de «Nuevo lead» para toda la empresa (nulo: el de fábrica). leads.configurar; 22023 con hint acomodo (el motivo de _alta_acomodo_motivo()); PT409 con quién y cuándo; el mismo valor no mueve la versión. Devuelve la versión.';

-- 5) La lectura de los ajustes suma el acomodo con su versión.
create or replace function public.ajustes_leads_leer()
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare a public.ajustes_leads;
begin
  perform public.assert_activo();
  select * into a from public.ajustes_leads where id = 1;
  return jsonb_build_object(
    'embudo', jsonb_build_object(
      'etapas', coalesce(a.embudo_etapas, public._embudo_etapas_de_fabrica()),
      'de_fabrica', a.embudo_etapas is null,
      'actualizado_en', a.embudo_actualizado_en),
    'portal', jsonb_build_object(
      'mensaje', a.portal_mensaje,
      'actualizado_en', a.portal_actualizado_en),
    'telefonos', jsonb_build_object(
      'maximo', a.telefonos_extra_maximo,
      'como_principal', a.telefonos_extra_como_principal,
      'actualizado_en', a.telefonos_actualizado_en),
    'datos_principales', jsonb_build_object(
      'claves', to_jsonb(a.datos_principales),
      'actualizado_en', a.datos_principales_actualizado_en),
    'alta', jsonb_build_object(
      'campo_activo', a.alta_campo_activo,
      'actualizado_en', a.alta_actualizado_en),
    'acomodo', jsonb_build_object(
      'valor', a.alta_acomodo,
      'actualizado_en', a.alta_acomodo_actualizado_en));
end;
$$;

revoke all on function public.ajustes_leads_leer() from public, anon;
grant execute on function public.ajustes_leads_leer() to authenticated, service_role;

comment on function public.ajustes_leads_leer() is
  'Los ajustes de leads: {embudo: {etapas, de_fabrica, actualizado_en}, portal: {mensaje, actualizado_en}, telefonos: {maximo, como_principal, actualizado_en}, datos_principales: {claves, actualizado_en}, alta: {campo_activo, actualizado_en}, acomodo: {valor, actualizado_en}}. Cuenta activa, sin permiso.';

-- 6) El contexto del alta suma el acomodo (nulo: el de fábrica), en el mismo viaje.
create or replace function public.lead_alta_contexto()
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare v_ultimo text; v_campo text; aj public.ajustes_leads;
begin
  perform public.assert_permiso('leads.crear');
  select pu.valor #>> '{}' into v_ultimo
    from public.preferencias_usuario pu
   where pu.usuario_id = (select auth.uid()) and pu.clave = 'leads.ultimo_origen_lead';
  select pu.valor #>> '{}' into v_campo
    from public.preferencias_usuario pu
   where pu.usuario_id = (select auth.uid()) and pu.clave = 'leads.alta.campo_activo';
  select * into aj from public.ajustes_leads x where x.id = 1;
  return jsonb_build_object(
    'telefono_cc', (select e.telefono_cc from public.ajustes_empresa e where e.id = 1),
    -- La ciudad y el país de la empresa: de ahí salen los valores por defecto «la de la empresa».
    'empresa', (select jsonb_build_object('ciudad', e.ciudad, 'pais', e.pais) from public.ajustes_empresa e where e.id = 1),
    'topes', jsonb_build_object('origenes', public._origenes_lead_tope(), 'tipos', public._tipos_lead_tope(),
                                'tipos_seguimiento', public._tipos_seguimiento_tope()),
    'origenes', coalesce((
      select jsonb_agg(jsonb_build_object('id', q.id, 'nombre', q.nombre, 'icono', q.icono) order by q.orden, q.nombre)
        from (select o.id, o.nombre, o.icono, o.orden from public.origenes_lead o where o.activo
               order by o.orden, o.nombre limit public._origenes_lead_tope()) q), '[]'::jsonb),
    'tipos_seguimiento', coalesce((
      select jsonb_agg(jsonb_build_object('id', q.id, 'nombre', q.nombre) order by q.orden, q.nombre)
        from (select t.id, t.nombre, t.orden from public.tipos_seguimiento t where t.activo
               order by t.orden, t.nombre limit public._tipos_seguimiento_tope()) q), '[]'::jsonb),
    'tipos', coalesce((
      select jsonb_agg(jsonb_build_object('id', q.id, 'nombre', q.nombre, 'clase', q.clase) order by q.orden, q.nombre)
        from (select x.id, x.nombre, x.clase, x.orden from public.tipos_lead x where x.activo
               order by x.orden, x.nombre limit public._tipos_lead_tope()) q), '[]'::jsonb),
    'tipo_por_defecto_id', public._tipo_lead_por_defecto(),
    'origen_por_defecto_id', (select o.id from public.origenes_lead o where o.por_defecto and o.activo),
    'ultimo_origen_id', (select o.id from public.origenes_lead o where o.id::text = v_ultimo and o.activo),
    'campo_activo', jsonb_build_object('empresa', coalesce(aj.alta_campo_activo, 'telefono_principal'), 'propio', v_campo),
    'telefonos_extra', jsonb_build_object(
      'maximo', coalesce(aj.telefonos_extra_maximo, 6),
      'puede', (select public.tiene_permiso('leads.telefonos_extra.editar'))),
    'acomodo', aj.alta_acomodo);
end;
$$;

revoke all on function public.lead_alta_contexto() from public, anon;
grant execute on function public.lead_alta_contexto() to authenticated, service_role;

-- 7) `telefonos_extra` es un control fijo del alta (y una clave de `p_lead`): ningún campo configurable puede llamarse así. Espejo de
--    CLAVES_RESERVADAS_DE_LEAD (src/modules/leads/entities/campo.ts).
create or replace function public._lead_clave_reservada(p_clave text)
returns boolean
language sql immutable
set search_path = ''
as $$
  select p_clave = any (array['id', 'numero', 'nombre', 'telefono', 'telefonos', 'telefono_cc', 'telefono_principal',
    'telefonos_extra', 'tipo', 'origen', 'origen_lead_id', 'atributos', 'cartera', 'dueno', 'creado_por', 'creado_en',
    'actualizado_en', 'eliminado_en', 'eliminado_por', 'ultimo_seguimiento_en', 'lote_papelera_id']);
$$;

-- 8) El permiso que gobierna la RPC nueva lo dice (la nube no vuelve a correr el seed; localmente lo pone `seed.sql`).
update public.permisos
   set aplicado_en = aplicado_en || ', alta_acomodo_guardar'
 where clave = 'leads.configurar' and aplicado_en not like '%alta_acomodo_guardar%';
