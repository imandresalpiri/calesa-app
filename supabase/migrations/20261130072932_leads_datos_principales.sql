-- Los datos principales de la ficha del lead: hasta cuatro datos, en orden, que el bloque «Datos» muestra debajo de las notas. Los elige la
-- empresa en Configuración › Leads (`leads.configurar`) y se guardan en `ajustes_leads`, con su propia versión. De fábrica, los cuatro que la
-- ficha mostraba siempre (tipo, origen, país y teléfono principal). La ficha los recibe en `lead_ficha()`, junto con quién creó el lead.

-- 1) Las columnas: la lista, su versión y quién la cambió por última vez (para decirlo en el PT409; sin FK: si la persona ya no está, «Otra
--    persona»). La fila única ya existe: toma los de fábrica al agregar la columna.
alter table public.ajustes_leads
  add column datos_principales text[] not null default array['tipo', 'origen', 'pais', 'telefono']::text[],
  add column datos_principales_actualizado_en timestamptz not null default now(),
  add column datos_principales_actualizado_por uuid,
  add constraint ajustes_leads_datos_principales_forma check (
    cardinality(datos_principales) <= 4
    and coalesce(array_ndims(datos_principales), 1) = 1
    and array_position(datos_principales, null) is null);

comment on column public.ajustes_leads.datos_principales is
  'Datos principales de la ficha: hasta 4 claves en orden (tipo, origen, pais, telefono o la clave de un leads_campos). Una clave de un campo borrado o apagado no se dibuja y no se rellena con otra. Vacía: la ficha muestra sólo las notas y «Ver más». Sólo por datos_principales_guardar().';
comment on column public.ajustes_leads.datos_principales_actualizado_en is
  'Versión de los datos principales de la ficha (PT409 en `datos_principales_guardar()`), independiente de las del embudo, el portal y los teléfonos.';
comment on column public.ajustes_leads.datos_principales_actualizado_por is
  'Quién cambió por última vez los datos principales: lo nombra el PT409. Sin FK: si ya no está, «Otra persona».';

-- 2) Guardar los datos principales: `leads.configurar`, hasta 4, sin repetir, cada uno fijo o un campo activo; la versión con quién y cuándo.
create or replace function public.datos_principales_guardar(p_claves text[], p_actualizado_en_esperado timestamptz)
returns timestamptz
language plpgsql security definer
set search_path = ''
as $$
declare
  -- Espejo de DATOS_FIJOS (src/modules/leads/entities/datos-principales.ts).
  v_fijas constant text[] := array['tipo', 'origen', 'pais', 'telefono'];
  a public.ajustes_leads;
  v_k text;
  v_mal_formada boolean;
  v_repetidas boolean;
  v_existe boolean;
  v_nombre text;
  v_mensaje text;
begin
  perform public.assert_permiso('leads.configurar');
  v_mal_formada := p_claves is null or coalesce(array_ndims(p_claves), 1) <> 1;
  if v_mal_formada then
    raise exception 'Elige los datos principales.' using errcode = '22023', hint = 'claves';
  end if;
  if cardinality(p_claves) > 4 then
    raise exception 'Hasta 4 datos principales.' using errcode = '22023', hint = 'claves';
  end if;
  v_repetidas := array_position(p_claves, null) is not null
    or cardinality(array(select distinct x from unnest(p_claves) x)) <> cardinality(p_claves);
  if v_repetidas then
    raise exception 'Cada dato va una sola vez.' using errcode = '22023', hint = 'claves';
  end if;
  foreach v_k in array p_claves loop
    -- `leads_campos_clave_key`: una fila por clave.
    v_existe := v_k = any (v_fijas) or exists (select 1 from public.leads_campos c where c.clave = v_k and c.activo);
    if not v_existe then
      raise exception 'Ese dato ya no está: recarga para ver los de ahora.' using errcode = '22023', hint = 'claves';
    end if;
  end loop;
  select * into a from public.ajustes_leads where id = 1 for update;
  if p_actualizado_en_esperado is not null and a.datos_principales_actualizado_en is distinct from p_actualizado_en_esperado then
    if a.datos_principales_actualizado_por is not null and a.datos_principales_actualizado_por = (select auth.uid()) then
      v_mensaje := format('Cambiaste los datos principales de la ficha %s desde otra ventana. Recarga para seguir desde ahí.',
        public._hace(a.datos_principales_actualizado_en));
    else
      if a.datos_principales_actualizado_por is not null then
        select nullif(btrim(p.nombre), '') into v_nombre from public.perfiles p where p.id = a.datos_principales_actualizado_por;
      end if;
      v_mensaje := format('%s cambió los datos principales de la ficha %s.', coalesce(v_nombre, 'Otra persona'),
        public._hace(a.datos_principales_actualizado_en));
    end if;
  end if;
  perform public._exigir_version(a.datos_principales_actualizado_en, p_actualizado_en_esperado, v_mensaje);
  if p_claves = a.datos_principales then
    return a.datos_principales_actualizado_en;
  end if;
  update public.ajustes_leads
     set datos_principales = p_claves,
         datos_principales_actualizado_en = greatest(clock_timestamp(), a.datos_principales_actualizado_en + interval '1 microsecond'),
         datos_principales_actualizado_por = (select auth.uid())
   where id = 1
  returning datos_principales_actualizado_en into a.datos_principales_actualizado_en;
  return a.datos_principales_actualizado_en;
end;
$$;

revoke all on function public.datos_principales_guardar(text[], timestamptz) from public, anon;
grant execute on function public.datos_principales_guardar(text[], timestamptz) to authenticated, service_role;

comment on function public.datos_principales_guardar(text[], timestamptz) is
  'Guarda los datos principales de la ficha del lead (hasta 4 claves en orden; vacía = sólo las notas). leads.configurar; 22023 con hint claves (tope 4, repetidas, desconocidas o apagadas); PT409 con quién y cuándo. Devuelve la versión.';

-- 3) La lectura de los ajustes suma los datos principales con su versión.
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
      'actualizado_en', a.datos_principales_actualizado_en));
end;
$$;

revoke all on function public.ajustes_leads_leer() from public, anon;
grant execute on function public.ajustes_leads_leer() to authenticated, service_role;

comment on function public.ajustes_leads_leer() is
  'Los ajustes de leads: {embudo: {etapas, de_fabrica, actualizado_en}, portal: {mensaje, actualizado_en}, telefonos: {maximo, como_principal, actualizado_en}, datos_principales: {claves, actualizado_en}}. Cuenta activa, sin permiso.';

-- 4) La ficha suma los datos principales de la empresa y quién creó el lead (nombre y si es quien mira: la fila «Creado por» de
--    «Información del lead»). Un nombre de colega, sin datos de contacto: lo ve quien ve el lead, como al dueño.
create or replace function public.lead_ficha(p_lead uuid)
returns jsonb
language plpgsql stable
set search_path = ''
as $$
declare v record; t record;
begin
  select * into v from public.leads_vista lv where lv.id = p_lead;
  if not found then
    return null;
  end if;
  select la.usuario_id as id, nullif(btrim(p.nombre), '') as nombre into t
    from public.leads_asesores la join public.perfiles p on p.id = la.usuario_id
   where la.lead_id = p_lead and la.revocado_en is null
     and la.usuario_id <> all ((select public._bajas_en_curso())::uuid[])
   order by (la.tipo_acceso = 'dueno') desc, la.desde
   limit 1;
  return jsonb_build_object(
    'id', v.id, 'numero', v.numero, 'numero_propio', v.numero_propio, 'numero_propio_de', v.numero_propio_de,
    'numero_propio_creador', v.numero_propio_creador,
    'nombre', v.nombre,
    'telefono_cc', v.telefono_cc, 'telefono', v.telefono_principal, 'en_cartera', v.en_cartera,
    'tipo_lead_id', v.tipo_lead_id, 'origen_lead_id', v.origen_lead_id,
    'atributos', coalesce(v.atributos, '{}'::jsonb),
    'creado_en', v.creado_en, 'actualizado_en', v.actualizado_en,
    'creado_por_nombre', case when v.creado_por is null then null
      else coalesce((select nullif(btrim(p.nombre), '') from public.perfiles p where p.id = v.creado_por), 'Otra persona') end,
    'creado_por_es_yo', coalesce(v.creado_por = (select auth.uid()), false),
    'tiene_id', t.id, 'tiene_nombre', t.nombre,
    'telefonos', coalesce((
      select jsonb_agg(jsonb_build_object('id', x.id, 'telefono', x.telefono, 'etiqueta', x.etiqueta)
                       order by x.creado_en, x.id)
        from public.lead_telefonos(p_lead) x), '[]'::jsonb),
    'telefonos_maximo', coalesce((select aj.telefonos_extra_maximo from public.ajustes_leads aj where aj.id = 1), 6),
    'datos_principales', coalesce((select to_jsonb(aj.datos_principales) from public.ajustes_leads aj where aj.id = 1), '[]'::jsonb),
    'recordatorios_vencidos', (
      select count(*) from (
        select 1 from public.recordatorios r
         where r.usuario_id = (select auth.uid()) and r.lead_id = p_lead
           and r.completado_en is null and r.eliminado_en is null and r.recordar_en <= now()
         order by r.recordar_en limit 21) x),
    -- Hasta 101 (el aviso dice «más de 100»); índice `vehiculos_lead_idx`.
    'vehiculos_vinculados', (select count(*) from (select 1 from public.vehiculos x where x.lead_id = p_lead limit 101) q),
    'es_favorito', v.es_favorito, 'esta_tachado', v.esta_tachado,
    'etiquetas', to_jsonb(v.etiquetas));
end;
$$;

revoke all on function public.lead_ficha(uuid) from public, anon;
grant execute on function public.lead_ficha(uuid) to authenticated, service_role;

-- 5) El permiso que gobierna la RPC nueva lo dice (la nube no vuelve a correr el seed; localmente lo pone `seed.sql`).
update public.permisos
   set aplicado_en = aplicado_en || ', datos_principales_guardar'
 where clave = 'leads.configurar' and aplicado_en not like '%datos_principales_guardar%';
