-- El campo que abre activo en «Nuevo lead» (docs/GLOSARIO.md › «Campo que abre activo»): el control del formulario que recibe el foco al
-- abrir el alta. Lo elige la empresa en Configuración › Leads (`leads.configurar`), con su propia versión en `ajustes_leads`, y cada persona
-- lo cambia para sí con la preferencia `leads.alta.campo_activo`. Se resuelve en el navegador: lo de la persona → lo de la empresa →
-- el teléfono principal, saltando lo que ya no está en el alta. El alta los recibe en `lead_alta_contexto()`, en el mismo viaje, junto con
-- el icono de cada origen (los chips) y lo que puede de los teléfonos extra (el tope y el permiso).

-- 1) Las columnas: la clave, su versión y quién la cambió por última vez (para decirlo en el PT409; sin FK: si la persona ya no está, «Otra
--    persona»). La fila única ya existe: toma el de fábrica (el teléfono) al agregar la columna.
alter table public.ajustes_leads
  add column alta_campo_activo text not null default 'telefono_principal',
  add column alta_actualizado_en timestamptz not null default now(),
  add column alta_actualizado_por uuid,
  add constraint ajustes_leads_alta_campo_activo_forma check (alta_campo_activo ~ '^[a-z][a-z0-9_]{1,40}$');

comment on column public.ajustes_leads.alta_campo_activo is
  'Campo que abre activo en «Nuevo lead» para toda la empresa: telefono_principal, nombre o la clave de un leads_campos. Uno que ya no está en el alta (borrado o apagado) se salta al abrir: abre en el teléfono. Sólo por alta_de_lead_guardar().';
comment on column public.ajustes_leads.alta_actualizado_en is
  'Versión del alta de lead (PT409 en `alta_de_lead_guardar()`), independiente de las del embudo, el portal, los teléfonos y los datos principales.';
comment on column public.ajustes_leads.alta_actualizado_por is
  'Quién cambió por última vez el campo que abre activo: lo nombra el PT409. Sin FK: si ya no está, «Otra persona».';

-- 2) Guardar el campo que abre activo: `leads.configurar`, el teléfono principal, el nombre o un campo activo; la versión con quién y cuándo.
create or replace function public.alta_de_lead_guardar(p_campo text, p_actualizado_en_esperado timestamptz)
returns timestamptz
language plpgsql security definer
set search_path = ''
as $$
declare
  -- Espejo de CAMPOS_FIJOS_DEL_ALTA (src/modules/leads/entities/campo-activo-del-alta.ts).
  v_fijos constant text[] := array['telefono_principal', 'nombre'];
  a public.ajustes_leads;
  v_existe boolean;
  v_nombre text;
  v_mensaje text;
begin
  perform public.assert_permiso('leads.configurar');
  -- `leads_campos_clave_key`: una fila por clave.
  v_existe := p_campo is not null
    and (p_campo = any (v_fijos) or exists (select 1 from public.leads_campos c where c.clave = p_campo and c.activo));
  if not coalesce(v_existe, false) then
    raise exception 'Ese campo ya no está en el alta: recarga para ver los de ahora.' using errcode = '22023', hint = 'campo';
  end if;
  select * into a from public.ajustes_leads where id = 1 for update;
  if p_actualizado_en_esperado is not null and a.alta_actualizado_en is distinct from p_actualizado_en_esperado then
    if a.alta_actualizado_por is not null and a.alta_actualizado_por = (select auth.uid()) then
      v_mensaje := format('Cambiaste el campo que abre activo en «Nuevo lead» %s desde otra ventana. Recarga para seguir desde ahí.',
        public._hace(a.alta_actualizado_en));
    else
      if a.alta_actualizado_por is not null then
        select nullif(btrim(p.nombre), '') into v_nombre from public.perfiles p where p.id = a.alta_actualizado_por;
      end if;
      v_mensaje := format('%s cambió el campo que abre activo en «Nuevo lead» %s.', coalesce(v_nombre, 'Otra persona'),
        public._hace(a.alta_actualizado_en));
    end if;
  end if;
  perform public._exigir_version(a.alta_actualizado_en, p_actualizado_en_esperado, v_mensaje);
  if p_campo = a.alta_campo_activo then
    return a.alta_actualizado_en;
  end if;
  update public.ajustes_leads
     set alta_campo_activo = p_campo,
         alta_actualizado_en = greatest(clock_timestamp(), a.alta_actualizado_en + interval '1 microsecond'),
         alta_actualizado_por = (select auth.uid())
   where id = 1
  returning alta_actualizado_en into a.alta_actualizado_en;
  return a.alta_actualizado_en;
end;
$$;

revoke all on function public.alta_de_lead_guardar(text, timestamptz) from public, anon;
grant execute on function public.alta_de_lead_guardar(text, timestamptz) to authenticated, service_role;

comment on function public.alta_de_lead_guardar(text, timestamptz) is
  'Guarda el campo que abre activo en «Nuevo lead» para toda la empresa (telefono_principal, nombre o un campo activo). leads.configurar; 22023 con hint campo (nulo, desconocido o apagado); PT409 con quién y cuándo. Devuelve la versión.';

-- 3) La lectura de los ajustes suma el alta con su versión.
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
      'actualizado_en', a.alta_actualizado_en));
end;
$$;

revoke all on function public.ajustes_leads_leer() from public, anon;
grant execute on function public.ajustes_leads_leer() to authenticated, service_role;

comment on function public.ajustes_leads_leer() is
  'Los ajustes de leads: {embudo: {etapas, de_fabrica, actualizado_en}, portal: {mensaje, actualizado_en}, telefonos: {maximo, como_principal, actualizado_en}, datos_principales: {claves, actualizado_en}, alta: {campo_activo, actualizado_en}}. Cuenta activa, sin permiso.';

-- 4) El contexto del alta suma el campo que abre activo (el de la empresa y el propio), el icono de cada origen y lo que puede de los
--    teléfonos extra: todo en el mismo viaje.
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
      'puede', (select public.tiene_permiso('leads.telefonos_extra.editar'))));
end;
$$;

revoke all on function public.lead_alta_contexto() from public, anon;
grant execute on function public.lead_alta_contexto() to authenticated, service_role;

-- 5) La preferencia de cada persona: la clave de un control (la misma forma que la columna de la empresa). Que siga en el alta lo decide
--    el navegador al abrir (una vieja no se borra: se salta). Sin fila = lo de la empresa.
alter table public.preferencias_usuario
  add constraint preferencias_alta_campo_activo_valida
  check (clave <> 'leads.alta.campo_activo'
         or (jsonb_typeof(valor) = 'string' and valor #>> '{}' ~ '^[a-z][a-z0-9_]{1,40}$'));

-- 6) El permiso que gobierna la RPC nueva lo dice (la nube no vuelve a correr el seed; localmente lo pone `seed.sql`).
update public.permisos
   set aplicado_en = aplicado_en || ', alta_de_lead_guardar'
 where clave = 'leads.configurar' and aplicado_en not like '%alta_de_lead_guardar%';
