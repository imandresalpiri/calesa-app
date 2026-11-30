-- La vista por defecto de compartir (docs/GLOSARIO.md › «Vista por defecto de compartir»): en qué vista abre «Compartir la cotización».
-- La de la empresa vive en ajustes_empresa (con su RPC propia, como la vigencia y la leyenda); la de cada persona, en preferencias_usuario
-- (clave compartir.vista; sin fila = la de la empresa).

alter table public.ajustes_empresa
  add column compartir_vista text not null default 'imagen'
  constraint ajustes_empresa_compartir_vista_valida check (compartir_vista in ('imagen', 'texto', 'pdf'));

comment on column public.ajustes_empresa.compartir_vista is 'En qué vista abre «Compartir la cotización» para quien no eligió la suya (docs/GLOSARIO.md › «Vista por defecto de compartir»): imagen, texto o pdf. Sólo la escribe empresa_guardar_vista_de_compartir().';

alter table public.preferencias_usuario
  add constraint preferencias_compartir_vista_valida
  check (clave <> 'compartir.vista' or valor = any (array['"imagen"'::jsonb, '"texto"'::jsonb, '"pdf"'::jsonb]));

create or replace function public.empresa_guardar_vista_de_compartir(p_vista text, p_actualizado_en_esperado timestamptz)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.ajustes_empresa;
  v_nombre text;
  v_nueva timestamptz;
begin
  perform public.assert_permiso('empresa.ajustes.gestionar');
  if p_vista is null or p_vista not in ('imagen', 'texto', 'pdf') then
    raise exception 'Elige imagen, texto o PDF.' using errcode = '22023', hint = 'vista';
  end if;
  if p_actualizado_en_esperado is null then
    raise exception 'Falta la versión que tenías en pantalla. Recarga e intenta de nuevo.';
  end if;

  select * into v from public.ajustes_empresa e where e.id = 1 for update;
  -- La versión es la de toda la fila (la comparten Datos, íconos, vigencia, leyenda y esta): el PT409 dice quién y cuándo, con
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

  update public.ajustes_empresa e
     set compartir_vista = p_vista,
         actualizado_por = (select auth.uid())
   where e.id = 1
  returning e.actualizado_en into v_nueva;
  return v_nueva;
end;
$$;

revoke all on function public.empresa_guardar_vista_de_compartir(text, timestamptz) from public, anon;
grant execute on function public.empresa_guardar_vista_de_compartir(text, timestamptz) to authenticated;

comment on function public.empresa_guardar_vista_de_compartir(text, timestamptz) is 'Guarda la vista por defecto de compartir de la empresa (imagen, texto o pdf; empresa.ajustes.gestionar). Misma versión de la fila que empresa_guardar_ajustes: PT409 con quién y cuándo; 22023 con hint vista por un valor que no es una vista.';
