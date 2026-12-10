-- El logo del menú lateral (docs/GLOSARIO.md › «Logo del menú lateral»): qué variante del logo va arriba del menú lateral y qué se ve ahí, para todo el
-- equipo. Dos columnas de la fila única de la empresa, escritas sólo por `empresa_guardar_menu_lateral()` con la misma versión de la fila que el resto de
-- Configuración › Empresa. El shell las lee por `web.ajustes_acceso()`, ya resueltas a una ruta (ninguna lectura más por página). Quitar la variante
-- elegida la vuelve nula (el menú pasa al Principal) y `logo_variante_usos()` lo dice antes.

alter table public.ajustes_empresa
  add column menu_logo text,
  add column menu_mostrar text not null default 'logo_y_nombre',
  add constraint ajustes_empresa_menu_logo_valido check (
    menu_logo is null or menu_logo = 'oscuro'
    or menu_logo ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'),
  add constraint ajustes_empresa_menu_mostrar_valido check (menu_mostrar in ('logo_y_nombre', 'solo_logo', 'solo_nombre'));

comment on column public.ajustes_empresa.menu_logo is
  'La variante del logo del menú lateral (docs/GLOSARIO.md › «Logo del menú lateral»): nula = Principal (con «Para fondo oscuro» en el tema oscuro), '
  '''oscuro'' o el id de una fila de logos_empresa. Sólo la escribe empresa_guardar_menu_lateral(); logo_variante_quitar() la vuelve nula.';
comment on column public.ajustes_empresa.menu_mostrar is
  'Qué se ve arriba del menú lateral: logo_y_nombre, solo_logo o solo_nombre. Sólo la escribe empresa_guardar_menu_lateral().';

-- Guarda el logo y lo que muestra el menú lateral. El candado de `logos_empresa` (share) va antes de comprobar que la variante existe: choca con el de
-- `logo_variante_*` (share row exclusive), así quitar espera o este ve la variante ya borrada, y nunca queda un `menu_logo` que nombre una fila borrada.
create function public.empresa_guardar_menu_lateral(p_logo text, p_mostrar text, p_actualizado_en_esperado timestamptz)
returns timestamptz
language plpgsql security definer
set search_path = ''
as $$
declare
  v public.ajustes_empresa;
  v_logo text := lower(nullif(btrim(p_logo), ''));
  -- El id de una variante propia; nulo con el Principal o «Para fondo oscuro». Se convierte aparte: un `and` no asegura el orden de evaluación.
  v_id uuid;
  v_nombre text;
  v_nueva timestamptz;
begin
  perform public.assert_permiso('empresa.ajustes.gestionar');
  if p_mostrar is null or p_mostrar not in ('logo_y_nombre', 'solo_logo', 'solo_nombre') then
    raise exception 'Elige qué se ve en el menú lateral.' using errcode = '22023', hint = 'mostrar';
  end if;
  if v_logo is not null and v_logo <> 'oscuro' then
    if v_logo !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'Ese logo no es válido.' using errcode = '22023', hint = 'logo';
    end if;
    v_id := v_logo::uuid;
  end if;

  lock table public.logos_empresa in share mode;
  if v_id is not null and not exists (select 1 from public.logos_empresa l where l.id = v_id) then
    raise exception 'Ese logo ya no existe.' using errcode = '22023', hint = 'logo';
  end if;
  if p_actualizado_en_esperado is null then
    raise exception 'Falta la versión que tenías en pantalla. Recarga e intenta de nuevo.';
  end if;

  select * into v from public.ajustes_empresa e where e.id = 1 for update;
  -- La versión es la de toda la fila (la comparten Datos, íconos, vigencia, leyenda, compartir y esta): el PT409 dice quién y cuándo, con
  -- actualizado_por (ajustes_empresa tiene id = 1, no un uuid: _conflicto_de_edicion() no la encuentra en actividad).
  if v.actualizado_en is distinct from p_actualizado_en_esperado then
    if v.actualizado_por is not null and v.actualizado_por = (select auth.uid()) then
      raise exception 'Cambiaste los ajustes de la empresa % desde otra ventana. Recarga para seguir desde ahí.', public._hace(v.actualizado_en)
        using errcode = 'PT409';
    end if;
    select nullif(btrim(p.nombre), '') into v_nombre from public.perfiles p where p.id = v.actualizado_por;
    raise exception '% cambió los ajustes de la empresa %.', coalesce(v_nombre, 'Otra persona'), public._hace(v.actualizado_en)
      using errcode = 'PT409';
  end if;
  -- «Para fondo oscuro» sólo con su archivo (se sube en Identidad); con la fila tomada, nadie lo vacía en el medio.
  if v_logo = 'oscuro' and v.logo_oscuro_ruta is null then
    raise exception 'Sube el logo para fondo oscuro en Identidad.' using errcode = '22023', hint = 'logo';
  end if;

  update public.ajustes_empresa e
     set menu_logo = v_logo,
         menu_mostrar = p_mostrar,
         actualizado_por = (select auth.uid())
   where e.id = 1
  returning e.actualizado_en into v_nueva;
  return v_nueva;
end;
$$;

revoke all on function public.empresa_guardar_menu_lateral(text, text, timestamptz) from public, anon;
grant execute on function public.empresa_guardar_menu_lateral(text, text, timestamptz) to authenticated, service_role;

comment on function public.empresa_guardar_menu_lateral(text, text, timestamptz) is
  'Guarda el logo del menú lateral (nulo = Principal, ''oscuro'' o el id de una variante) y qué se ve (logo_y_nombre, solo_logo, solo_nombre); '
  'empresa.ajustes.gestionar. Misma versión de la fila que empresa_guardar_ajustes: PT409 con quién y cuándo; 22023 con hint mostrar o logo '
  '(forma inválida, variante que ya no existe, «Para fondo oscuro» sin archivo).';

-- Lo que leen el shell y las pantallas de acceso, ahora con el logo del menú lateral ya resuelto a su ruta: nula = el par Principal y «Para fondo
-- oscuro» de siempre (también si lo elegido no tiene archivo). Cambian las columnas de salida: drop + create, y los privilegios de nuevo.
drop function web.ajustes_acceso();

create function web.ajustes_acceso()
returns table(nombre text, logo_ruta text, logo_oscuro_ruta text, color_acento text, iconos jsonb, locale text, zona_horaria text, moneda_base text,
              registro_abierto boolean, primer_registro boolean, menu_logo_ruta text, menu_mostrar text)
language sql stable security definer
set search_path = ''
as $$
  select e.nombre, e.logo_ruta, e.logo_oscuro_ruta, e.color_acento, e.iconos, e.locale, e.zona_horaria, e.moneda_base::text,
         e.registro_abierto, not exists (select 1 from public.perfiles),
         case when e.menu_logo is null then null
              when e.menu_logo = 'oscuro' then e.logo_oscuro_ruta
              else (select l.ruta from public.logos_empresa l where l.id = e.menu_logo::uuid) end,
         e.menu_mostrar
  from public.ajustes_empresa e
  where e.id = 1;
$$;

alter function web.ajustes_acceso() owner to postgres;
revoke all on function web.ajustes_acceso() from public;
grant execute on function web.ajustes_acceso() to anon, authenticated, service_role;

-- Quitar una variante: además de las ventanas de cámara, el menú lateral que la elegía vuelve al Principal (la versión de la fila se mueve: un modal
-- de Empresa abierto en otra ventana recibe PT409).
create or replace function public.logo_variante_quitar(p_id uuid, p_actualizado_en_esperado timestamptz)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare o public.logos_empresa;
begin
  perform public.assert_permiso('empresa.ajustes.gestionar');
  lock table public.logos_empresa in share row exclusive mode;
  select * into o from public.logos_empresa l where l.id = p_id for update;
  if not found then
    return jsonb_build_object('id', p_id, 'ruta', null, 'lista', public._logos_empresa_lista());
  end if;
  perform public._exigir_version(o.actualizado_en, p_actualizado_en_esperado,
    'Otra persona cambió este logo. Recarga y decide de nuevo.');
  delete from public.logos_empresa l where l.id = p_id;
  update public.preferencias_usuario p set valor = p.valor - 'logo'
   where p.clave = 'live.ventana' and p.valor ->> 'logo' = p_id::text;
  update public.ajustes_empresa e set menu_logo = null, actualizado_por = (select auth.uid())
   where e.id = 1 and e.menu_logo = p_id::text;
  return jsonb_build_object('id', p_id, 'ruta', o.ruta, 'lista', public._logos_empresa_lista());
end;
$$;

-- Dónde se usa una variante: las ventanas de cámara, las tarjetas de cotización y, ahora, si la eligió el menú lateral.
create or replace function public.logo_variante_usos(p_id text)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
begin
  perform public.assert_permiso('empresa.ajustes.gestionar');
  return jsonb_build_object(
    'ventanas_de_camara', (
      select count(*) from (
        select 1 from public.preferencias_usuario p
         where p.clave = 'live.ventana' and p.valor ->> 'logo' = p_id
         limit 101) t),
    'tarjetas', (
      select count(*) from (
        select distinct p.formula_del_origen_id from public.plantillas_tarjeta p
         where p.estado in ('publicada', 'borrador')
           and p.definicion @> jsonb_build_object('celdas', jsonb_build_array(
                 jsonb_build_object('contenido', jsonb_build_object('tipo', 'logo', 'variante', p_id))))
         limit 101) t),
    'menu_lateral', exists (select 1 from public.ajustes_empresa e where e.id = 1 and e.menu_logo = lower(p_id)));
end;
$$;
