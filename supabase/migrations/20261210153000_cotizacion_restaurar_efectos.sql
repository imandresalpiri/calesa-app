-- Lo que cambiaría al restaurar una revisión, para decirlo antes de confirmar. Es la misma reconstrucción de `cotizacion_restaurar_revision()`
-- (`_cotizacion_estado_en_revision`) y la misma regla de qué se manda (sólo lo que quien mira edita), así que lo que se anuncia es lo que se escribe. Sólo
-- lectura. El total no viaja: restaurar lo vuelve a calcular. docs/COTIZADOR.md › «Restaurar una revisión».

create function public.cotizacion_restaurar_efectos(p_id uuid, p_revision bigint)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  c public.cotizaciones;
  v_t jsonb; v_def jsonb; v_editables jsonb;
  v_ent_t jsonb; v_ent_c jsonb;
  v_par_nodo text; v_sufijo text; v_opc jsonb; v_titulo text;
  v_cambios jsonb; v_parcial boolean; v_variante jsonb;
begin
  perform public.assert_activo();
  if p_id is null or p_revision is null then
    raise exception 'Faltan la cotización o la revisión.' using errcode = '22023';
  end if;

  -- Quien no puede guardarla recibe lo mismo que si no existiera (como restaurar).
  select * into c from public.cotizaciones x where x.id = p_id and x.eliminado_en is null;
  if not found or not public._cotizacion_puede_guardar(p_id, c.clase, c.origen_id) then
    raise exception 'No tienes acceso a esta cotización.' using errcode = '42501';
  end if;
  if c.clase = 'final' then
    raise exception 'Una cotización final no se restaura.' using errcode = '23514', hint = 'final_bloqueada';
  end if;
  perform 1 from public.cotizaciones_revisiones x where x.id = p_revision and x.cotizacion_id = p_id;
  if not found then
    raise exception 'No encontramos esa revisión.' using errcode = '22023', hint = 'revision';
  end if;

  v_t := public._cotizacion_estado_en_revision(p_id, p_revision,
           jsonb_build_object('valores', c.valores, 'fuentes', c.fuentes, 'modo_tc', c.modo_tc, 'ver_total_bs', c.ver_total_bs,
                              'titulo', c.titulo, 'titulo_manual', c.titulo_manual, 'notas', c.notas));

  select f.definicion into v_def from public.formulas f where f.id = c.formula_id;
  select coalesce(jsonb_object_agg(n.nodo, true) filter (where n.editar), '{}'::jsonb) into v_editables from public._nodos_visibles(c.formula_id) n;
  v_ent_t := public._cotizacion_entradas_de(v_def, v_t -> 'valores', v_t -> 'fuentes');
  v_ent_c := public._cotizacion_entradas_de(v_def, c.valores, c.fuentes);

  -- Lo que cambia de lo que se edita, en el orden de la fórmula (`de` es lo de hoy, `a` lo de la revisión; nulo: no hay nada escrito, o sea lo automático).
  -- `parcial` sale de lo que no se edita y era distinto: un bit, y nada más.
  select coalesce(jsonb_agg(jsonb_build_object('nodo', n.valor ->> 'id', 'etiqueta', n.valor ->> 'etiqueta', 'parte', p.parte,
                                               'de', v_ent_c -> p.parte -> (n.valor ->> 'id'), 'a', v_ent_t -> p.parte -> (n.valor ->> 'id'),
                                               'formato', coalesce(n.valor ->> 'formato', 'usd'), 'decimales', n.valor -> 'decimales')
                            order by n.orden, p.parte) filter (where v_editables ? (n.valor ->> 'id')), '[]'::jsonb),
         coalesce(bool_or(not v_editables ? (n.valor ->> 'id')), false)
    into v_cambios, v_parcial
    from jsonb_array_elements(v_def -> 'nodos') with ordinality n(valor, orden)
   cross join unnest(array['inputs', 'banderas', 'overrides']) p(parte)
   where (v_ent_t -> p.parte -> (n.valor ->> 'id')) is distinct from (v_ent_c -> p.parte -> (n.valor ->> 'id'));

  -- La variante, con las etiquetas de sus opciones; en par no se restaura (la de una hermana la pone guardar).
  v_par_nodo := public._variante_en_par(v_def);
  select n into v_opc from jsonb_array_elements(v_def -> 'nodos') n where n ->> 'tipo' = 'opcion' limit 1;
  if v_opc is not null and (v_ent_t -> 'variante') is distinct from (v_ent_c -> 'variante') then
    if v_editables ? (v_opc ->> 'id') and v_par_nodo is null and v_ent_t ? 'variante' then
      v_variante := jsonb_build_object('etiqueta', v_opc ->> 'etiqueta',
        'de', (select o ->> 'etiqueta' from jsonb_array_elements(v_opc -> 'opciones') o where o ->> 'clave' = v_ent_c ->> 'variante'),
        'a', (select o ->> 'etiqueta' from jsonb_array_elements(v_opc -> 'opciones') o where o ->> 'clave' = v_ent_t ->> 'variante'));
    elsif v_ent_t ? 'variante' then
      v_parcial := true;
    end if;
  end if;

  -- El título que quedaría: el manual de la revisión; si era automático, guardar lo arma con el vehículo de hoy (con la etiqueta de la opción en una hermana).
  v_titulo := v_t ->> 'titulo';
  if (v_t -> 'titulo_manual') is distinct from 'true'::jsonb and c.vehiculo_id is not null then
    if v_par_nodo is not null then
      select ' · ' || (o ->> 'etiqueta') into v_sufijo
        from jsonb_array_elements(v_def -> 'nodos') n, jsonb_array_elements(n -> 'opciones') o
       where n ->> 'id' = v_par_nodo and o ->> 'clave' = c.valores ->> v_par_nodo;
    end if;
    if public.puede_vehiculo(c.vehiculo_id, 'vehiculos.ver') then
      select nullif(btrim(left(btrim(v.titulo), 120 - char_length(coalesce(v_sufijo, '')))), '') || coalesce(v_sufijo, '')
        into v_titulo from public.vehiculos v where v.id = c.vehiculo_id;
    else
      v_titulo := c.titulo;
    end if;
  end if;

  return jsonb_build_object(
    'actualizado_en', c.actualizado_en,
    -- La última revisión: restaurarla no escribe nada, y es a la que «Deshacer» vuelve (cotizaciones_revisiones_cotizacion_idx).
    'ultima', (select x.id from public.cotizaciones_revisiones x where x.cotizacion_id = p_id order by x.id desc limit 1),
    'creada_en', (select x.creado_en from public.cotizaciones_revisiones x where x.id = p_revision),
    'cambios', v_cambios,
    'variante', v_variante,
    'titulo', case when v_titulo is distinct from c.titulo then jsonb_build_object('de', c.titulo, 'a', v_titulo) end,
    'notas', (v_t ->> 'notas') is distinct from c.notas,
    'modo', case when (v_t ->> 'modo_tc') is distinct from c.modo_tc
                 then jsonb_build_object('de', public._nombre_del_modo(c.formula_id, c.modo_tc),
                                         'a', public._nombre_del_modo(c.formula_id, v_t ->> 'modo_tc')) end,
    'ver_total_bs', case when (v_t -> 'ver_total_bs') is distinct from to_jsonb(c.ver_total_bs) then v_t -> 'ver_total_bs' end,
    'parcial', v_parcial);
end $$;

comment on function public.cotizacion_restaurar_efectos(uuid, bigint) is 'Lo que cambiaría al restaurar p_revision (glosario: «Restaurar una revisión»), sin escribir: la misma reconstrucción y la misma regla de cotizacion_restaurar_revision(). cambios: lo tipeado que quien mira edita y sería distinto ({nodo, etiqueta, parte, de, a, formato, decimales}, en el orden de la fórmula; nulo = lo automático); variante, titulo, modo ({de, a}), notas (cambian o no) y ver_total_bs (el que quedaría); parcial: algo que no edita era distinto; actualizado_en y ultima para restaurar y deshacer. Permiso de guardar (42501 como inexistente); final: 23514 hint final_bloqueada; revisión de otra cotización: 22023 hint revision; sin reconstrucción: 22023 hint revision_no_restaurable. docs/COTIZADOR.md › «Restaurar una revisión».';

revoke all on function public.cotizacion_restaurar_efectos(uuid, bigint) from public, anon;
grant execute on function public.cotizacion_restaurar_efectos(uuid, bigint) to authenticated, service_role;
