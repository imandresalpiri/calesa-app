-- La final queda bloqueada (glosario: «Final bloqueada»): guardar y retocar la tarjeta de una cotización final dan 23514 hint `final_bloqueada`
-- («Es la final: quítale la final para editarla.»). Para editarla, primero se le quita la final (`cotizacion_quitar_final`). Sobre una final siguen los
-- comentarios, los adjuntos, la favorita, reportar, compartir, los comprobantes, cotizar encima (crea otra preventa) y moderar. El rechazo va después del
-- permiso de guardar (42501 primero: no sirve de sonda) y antes de los candados, del intento y de la versión; con la fila tomada, otra vez.
-- docs/COTIZADOR.md › «Cómo se guarda (4.10-3)» y «Retoques de la tarjeta».

create or replace function public.cotizacion_guardar(p_id uuid, p_intento uuid, p_actualizado_en_esperado timestamptz, p_entradas jsonb, p_modo_tc text, p_titulo text,
                                          p_notas text, p_vehiculo uuid, p_ver_total_bs boolean, p_titulo_manual boolean default null, p_lead uuid default null)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_yo uuid := (select auth.uid());
  c0 record;
  c public.cotizaciones;
  r public.cotizaciones_revisiones;
  a record;
  v_ids uuid[]; v_v uuid;
  v_huella text;
  v_titulo text := nullif(btrim(p_titulo), '');
  v_manual boolean;
  v_notas text := nullif(btrim(p_notas), '');
  v_nuevo_veh uuid;
  v_modo jsonb;
  v_visibles text[]; v_editables jsonb; v_ctx jsonb;
  v_k text; v_ent jsonb; v_res jsonb; v_total_base numeric;
  -- Lo fija `cotizacion_guardar_en_par`: con él, el vehículo y el lead de una hermana cambian (cambian los de las dos en la misma transacción).
  v_par jsonb := nullif(current_setting('importadora.en_par', true), '')::jsonb;
  v_def jsonb; v_par_nodo text; v_par_etiqueta text; v_tope int;
  v_cambia_lead boolean; v_leads uuid[]; v_l uuid;
  -- Lo fija `cotizacion_restaurar_revision`: {revision, huella}. Con él, la huella del intento es la de restaurar y la revisión marca qué restauró.
  v_rest jsonb := nullif(current_setting('importadora.restaurar', true), '')::jsonb;
begin
  perform public.assert_activo();
  if p_id is null or p_intento is null then
    raise exception 'Faltan el identificador de la cotización y el del guardado.' using errcode = '22023';
  end if;

  -- Sin candado: sólo para saber qué lead y qué vehículo hay que tomar antes que la cotización.
  select x.origen_id, x.clase, x.vehiculo_id, x.hermana_id, x.lead_id into c0 from public.cotizaciones x where x.id = p_id and x.eliminado_en is null;
  if not found then
    raise exception 'No tienes acceso a esta cotización.' using errcode = '42501';
  end if;
  -- Quien no la ve recibe lo mismo que si no existiera, antes del lead, del vehículo, del candado, del intento, de la versión y del título (4-34).
  if not public._cotizacion_puede_guardar(p_id, c0.clase, c0.origen_id) then
    raise exception 'No tienes acceso a esta cotización.' using errcode = '42501';
  end if;
  -- Una final no se edita: primero se le quita la final (`cotizacion_quitar_final`). Después del permiso (quien no puede guardarla recibe lo de lo
  -- inexistente: el rechazo no sirve de sonda) y antes de los candados, del intento y de la versión. Cubre el lead, el vehículo, lo tipeado y el título.
  if c0.clase = 'final' then
    raise exception 'Es la final: quítale la final para editarla.' using errcode = '23514', hint = 'final_bloqueada';
  end if;

  -- El lead: nulo no lo toca (quitar no existe); otro lo pone o lo cambia (una final ya salió arriba). Lo que se pide se valida antes de tomar nada. La
  -- condición va a una variable: un `if` termina en el primer `then`.
  v_cambia_lead := p_lead is not null and p_lead is distinct from c0.lead_id;
  if v_cambia_lead then
    -- Las hermanas comparten el lead: el de una se cambia con el de la otra (`cotizacion_guardar_en_par`).
    if c0.hermana_id is not null and v_par is null then
      raise exception 'El lead de una cotización en par se cambia con su hermana.' using errcode = '22023', detail = 'lead_de_la_hermana', hint = 'lead';
    end if;
    if not public.puede_lead(p_lead, 'leads.ver') then
      raise exception 'No encontramos ese lead o ya no lo ves.' using errcode = '22023', hint = 'lead';
    end if;
    -- El actual y el nuevo, en orden de id, antes que el vehículo y la cotización (el orden común: lead → vehículo → cotización → aprobada).
    v_leads := array(select distinct x from unnest(array[c0.lead_id, p_lead]) x where x is not null order by 1);
    foreach v_l in array v_leads loop
      perform 1 from public.leads l where l.id = v_l for key share;
    end loop;
    -- Con el candado, otra vez: la papelera toma el lead `for update`, así que quien esperaba lo ve ya enviado (o fuera de su vista).
    perform 1 from public.leads l where l.id = p_lead and l.eliminado_en is null;
    if not found or not public.puede_lead(p_lead, 'leads.ver') then
      raise exception 'No encontramos ese lead o ya no lo ves.' using errcode = '22023', hint = 'lead';
    end if;
  end if;

  -- El vehículo: sólo cambia el de una preventa (una final ya salió arriba) y nunca se quita. Lo que se pide se valida antes de tomar nada.
  if p_vehiculo is distinct from c0.vehiculo_id then
    -- Las hermanas comparten el vehículo: el de una se cambia con el de la otra (`cotizacion_guardar_en_par`).
    if c0.hermana_id is not null and v_par is null then
      raise exception 'El vehículo de una cotización en par se cambia con su hermana.' using errcode = '22023', detail = 'vehiculo_de_la_hermana', hint = 'vehiculo';
    end if;
    if p_vehiculo is null then
      raise exception 'No se quita el vehículo de una cotización: elige otro.' using errcode = '22023', hint = 'vehiculo';
    end if;
    if not public.puede_vehiculo(p_vehiculo, 'vehiculos.ver') then
      raise exception 'No tienes acceso a este vehículo.' using errcode = '42501';
    end if;
    -- El actual y el nuevo, en orden de id (como la papelera por lotes), antes que la cotización.
    v_ids := array(select distinct x from unnest(array[c0.vehiculo_id, p_vehiculo]) x where x is not null order by 1);
    foreach v_v in array v_ids loop
      perform 1 from public.vehiculos v where v.id = v_v for key share;
    end loop;
    perform 1 from public.vehiculos v where v.id = p_vehiculo and v.eliminado_en is null;
    if not found or not public.puede_vehiculo(p_vehiculo, 'vehiculos.ver') then
      raise exception 'No tienes acceso a este vehículo.' using errcode = '42501';
    end if;
  end if;

  select * into c from public.cotizaciones x where x.id = p_id and x.eliminado_en is null for no key update;
  if not found then
    raise exception 'No tienes acceso a esta cotización.' using errcode = '42501';
  end if;
  -- Si mientras esperaba le cambiaron el vehículo o el lead, los candados de arriba son de otros. No hace falta una comprobación aparte: cualquier cambio de la
  -- fila mueve su versión (`cotizacion_version()`), así que quien la tenía en pantalla recibe el conflicto de la versión más abajo, y el repetido de un intento
  -- ya guardado no mira candados.

  -- El permiso con la fila tomada (la clase o el alcance pudieron cambiar mientras esperaba).
  if not public._cotizacion_puede_guardar(p_id, c.clase, c.origen_id) then
    raise exception 'No tienes acceso a esta cotización.' using errcode = '42501';
  end if;
  -- Con la fila tomada, otra vez: la marcaron final mientras esperaba. Antes del intento: un guardado que se confirmó antes de marcarla también da esto (lo
  -- guardado está; recargar lo muestra).
  if c.clase = 'final' then
    raise exception 'Es la final: quítale la final para editarla.' using errcode = '23514', hint = 'final_bloqueada';
  end if;

  -- El intento: la misma persona con los mismos datos recibe lo guardado; otros datos, un error claro. El lead entra a la huella sólo si llega: la de un guardado
  -- sin lead no cambia. Al restaurar, la huella es la de restaurar (la revisión y la versión), no la de lo que se armó.
  v_huella := coalesce(v_rest ->> 'huella', md5((jsonb_build_object('version', to_char(p_actualizado_en_esperado at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US'), 'entradas', p_entradas, 'modo', p_modo_tc,
                                      'titulo', p_titulo, 'notas', p_notas, 'vehiculo', p_vehiculo, 'ver_total_bs', p_ver_total_bs,
                                      'titulo_manual', p_titulo_manual)
                   || case when p_lead is not null then jsonb_build_object('lead', p_lead) else '{}'::jsonb end)::text));
  select * into r from public.cotizaciones_revisiones x where x.cotizacion_id = p_id and x.intento = p_intento;
  if found then
    if r.usuario_id is distinct from v_yo or r.huella is distinct from v_huella then
      raise exception 'Ese guardado ya se hizo con otros datos. Recarga la cotización.' using errcode = '22023', detail = 'intento_reusado', hint = 'intento';
    end if;
    return public._cotizacion_respuesta(c) || jsonb_build_object('repetido', true);
  end if;

  -- La versión.
  if p_actualizado_en_esperado is null then
    perform public._exigir_version(c.actualizado_en, null, '');
  elsif c.actualizado_en is distinct from p_actualizado_en_esperado then
    perform public._conflicto_de_edicion('cotizaciones', c.id, c.actualizado_en, 'esta cotización');
  end if;

  -- Título y notas. El título (T307): manual si trae texto (`p_titulo_manual` nulo = manual si trae texto; sin vehículo no hay automático: el texto que llega es
  -- manual); si no, el del vehículo que queda (el pedido es el de la cotización o el nuevo: no se quita), cortado a 120 puntos de código y leído con la fila tomada
  -- (quien no ve ese vehículo no llega a guardar: `_cotizacion_armar` lo rechaza con 42501 y la transacción se deshace). Sin vehículo y sin título, no se guarda.
  v_manual := v_titulo is not null and (coalesce(p_titulo_manual, true) or p_vehiculo is null);
  if v_manual then
    if char_length(v_titulo) > 120 then
      raise exception 'El título tiene como máximo 120 caracteres.' using errcode = '22023', detail = 'titulo_largo', hint = 'titulo';
    end if;
  elsif p_vehiculo is null then
    raise exception 'Escribe el título de la cotización.' using errcode = '22023', hint = 'titulo';
  else
    select nullif(btrim(left(btrim(v.titulo), 120)), '') into v_titulo from public.vehiculos v where v.id = p_vehiculo;
  end if;
  -- La variante en par: la opción es la guardada (mandarla es `variante_en_par`) y el título lleva su etiqueta, como al crear.
  select f.definicion into v_def from public.formulas f where f.id = c.formula_id;
  v_par_nodo := public._variante_en_par(v_def);
  if v_par_nodo is not null then
    if coalesce(p_entradas ? 'variante', false) then
      raise exception 'En esta hoja las dos opciones se cotizan a la vez: la opción no se elige.' using errcode = '22023', detail = 'variante_en_par', hint = 'variante';
    end if;
    select o ->> 'etiqueta' into v_par_etiqueta
      from jsonb_array_elements(v_def -> 'nodos') n, jsonb_array_elements(n -> 'opciones') o
     where n ->> 'id' = v_par_nodo and o ->> 'clave' = c.valores ->> v_par_nodo;
    if v_par_etiqueta is not null then
      v_tope := 120 - char_length(' · ' || v_par_etiqueta);
      if v_manual then
        if char_length(v_titulo) > v_tope then
          raise exception 'El título tiene como máximo % caracteres.', v_tope using errcode = '22023', detail = 'titulo_largo', hint = 'titulo';
        end if;
      elsif p_vehiculo is not null then
        select nullif(btrim(left(btrim(v.titulo), v_tope)), '') into v_titulo from public.vehiculos v where v.id = p_vehiculo;
      end if;
      v_titulo := v_titulo || ' · ' || v_par_etiqueta;
    end if;
  end if;
  if char_length(v_notas) > 2000 then
    raise exception 'Las notas tienen como máximo 2.000 caracteres.' using errcode = '22023', hint = 'notas';
  end if;

  -- SU versión de la fórmula, SUS tipos de cambio y (si cambia) el vehículo nuevo; el modo de esa versión.
  v_nuevo_veh := case when p_vehiculo is distinct from c.vehiculo_id then p_vehiculo end;
  select * into a from public._cotizacion_armar(p_entradas, p_id, null, v_nuevo_veh);
  v_modo := public._cotizacion_modo(c.formula_id, p_modo_tc);
  -- «Ver total Bs»: contra el diseño de SU versión, como el modo.
  perform public._cotizacion_ver_total_bs(c.formula_id, p_ver_total_bs);

  -- Lo que se ve y lo que se edita, y la revisión de lo tipeado (la misma de `cotizacion_evaluar()` y `cotizacion_crear()`).
  select coalesce(array_agg(n.nodo), '{}'), coalesce(jsonb_object_agg(n.nodo, true) filter (where n.editar), '{}'::jsonb) into v_visibles, v_editables from public._nodos_visibles(a.formula_id) n;
  v_ctx := public._cotizacion_contexto(v_visibles, a.definicion, a.visibilidad);
  perform public._cotizacion_tipeado(a.definicion, a.entrada, v_modo, v_ctx -> 'ok', true);
  -- Un override de un nodo que no se ve y uno de un nodo que no existe: el mismo error (el primero por id, en bytes).
  select min(k collate "C") into v_k from jsonb_object_keys(a.entrada -> 'overrides') k where not (v_ctx -> 'ok') ? k;
  if v_k is not null then
    raise exception 'La hoja no tiene un nodo «%».', v_k using errcode = '22023', detail = 'nodo_inexistente', hint = v_k;
  end if;

  -- Lo que no se edita sale de lo guardado; el motor; y lo guardable.
  v_ent := public._cotizacion_conservar(a.definicion, a.entrada, v_editables, a.guardado);
  v_res := public.evaluar_formula(a.definicion, a.params, v_ent, v_modo);
  v_total_base := public._cotizacion_guardable(v_res, a.entrada -> 'overrides');

  -- Nada cambió: no se escribe (ni la versión ni la revisión).
  if c.valores is not distinct from (v_res -> 'valores') and c.fuentes is not distinct from coalesce(v_res -> 'fuentes', '{}'::jsonb) and c.totales is not distinct from (v_res -> 'totales')
     and c.total_base = v_total_base and c.modo_tc is not distinct from p_modo_tc and c.titulo is not distinct from v_titulo and c.titulo_manual = v_manual and c.notas is not distinct from v_notas
     and c.vehiculo_id is not distinct from p_vehiculo and c.ver_total_bs is not distinct from p_ver_total_bs and (p_lead is null or c.lead_id = p_lead) then
    return public._cotizacion_respuesta(c, v_ctx) || jsonb_build_object('repetido', false);
  end if;

  perform set_config('importadora.guardado', jsonb_build_object('intento', p_intento, 'huella', v_huella, 'restaura', v_rest -> 'revision')::text, true);
  -- El lead: la copia de la aprobada (`cotizaciones_aprobadas.lead_id`) la refresca `trg_cotizaciones_aprobadas_al_confirmar`, en esta misma transacción.
  update public.cotizaciones x
     set valores = v_res -> 'valores', fuentes = coalesce(v_res -> 'fuentes', '{}'::jsonb), totales = v_res -> 'totales', total_base = v_total_base,
         modo_tc = p_modo_tc, titulo = v_titulo, titulo_manual = v_manual, notas = v_notas, vehiculo_id = p_vehiculo, ver_total_bs = p_ver_total_bs,
         lead_id = coalesce(p_lead, x.lead_id)
   where x.id = p_id
   returning * into c;
  perform set_config('importadora.guardado', '', true);

  return public._cotizacion_respuesta(c, v_ctx) || jsonb_build_object('repetido', false);
end $$;

comment on function public.cotizacion_guardar(uuid, uuid, timestamptz, jsonb, text, text, text, uuid, boolean, boolean, uuid) is 'Guarda una cotización calculada en la base con SU versión de la fórmula y SUS tipos de cambio; lo que quien guarda no ve ni edita se conserva de lo guardado. Versión esperada (PT409), intento idempotente y devuelve lo que quien llama ve (_cotizacion_respuesta) con repetido. Una final no se guarda: 23514 hint final_bloqueada («Es la final: quítale la final para editarla.»), después del permiso (42501 primero) y antes de los candados, del intento y de la versión, y otra vez con la fila tomada. «Ver total Bs» (p_ver_total_bs, sin valor por omisión: el estado entero de lo que se edita) se valida contra el diseño de SU versión (_cotizacion_ver_total_bs). El título (T307): manual si trae texto y p_titulo_manual no es falso (nulo = manual si trae texto; sin vehículo, el texto es manual; más de 120: 22023 detail titulo_largo); si no, el del vehículo que queda, cortado a 120; sin vehículo y sin título, 22023 hint titulo. El lead (p_lead, nulo = no se toca; quitar no existe): ponerlo o cambiarlo y, en una hermana, sólo con guardar en par (22023 detail lead_de_la_hermana); visible con leads.ver y vivo, antes y después de su candado (si no, 22023 hint lead); candados: los leads (el actual y el nuevo, por id) → los vehículos → la cotización; la copia de la aprobada la refresca su trigger al confirmar. Restaurar una revisión escribe por aquí: fija importadora.restaurar ({revision, huella}), que da la huella del intento y la marca restaura_revision de la revisión. docs/COTIZADOR.md › «Cómo se guarda (4.10-3)».';

CREATE OR REPLACE FUNCTION "public"."cotizacion_retocar_tarjeta"("p_id" "uuid", "p_actualizado_en_esperado" timestamp with time zone, "p_retoques" "jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
  c0 record; c public.cotizaciones; v_tarjeta jsonb; v_pla jsonb; v_r jsonb;
begin
  perform public.assert_activo();
  if p_id is null then
    raise exception 'Falta el identificador de la cotización.' using errcode = '22023';
  end if;
  -- Sin candado: quien no la puede guardar recibe lo mismo que si no existiera, antes del candado y de la versión.
  select x.origen_id, x.clase into c0 from public.cotizaciones x where x.id = p_id and x.eliminado_en is null;
  if not found or not public._cotizacion_puede_guardar(p_id, c0.clase, c0.origen_id) then
    raise exception 'No tienes acceso a esta cotización.' using errcode = '42501';
  end if;
  -- Una final no se retoca: primero se le quita la final. Después del permiso y antes del candado y de la versión; con la fila tomada, otra vez.
  if c0.clase = 'final' then
    raise exception 'Es la final: quítale la final para editarla.' using errcode = '23514', hint = 'final_bloqueada';
  end if;
  select * into c from public.cotizaciones x where x.id = p_id and x.eliminado_en is null for no key update;
  if not found or not public._cotizacion_puede_guardar(p_id, c.clase, c.origen_id) then
    raise exception 'No tienes acceso a esta cotización.' using errcode = '42501';
  end if;
  if c.clase = 'final' then
    raise exception 'Es la final: quítale la final para editarla.' using errcode = '23514', hint = 'final_bloqueada';
  end if;

  if p_actualizado_en_esperado is null then
    perform public._exigir_version(c.actualizado_en, null, '');
  elsif c.actualizado_en is distinct from p_actualizado_en_esperado then
    perform public._conflicto_de_edicion('cotizaciones', c.id, c.actualizado_en, 'esta cotización');
  end if;

  -- Lo que se dibuja hoy (plantillas_publicada_unica y formulas_pkey, dentro de `cotizacion_tarjeta`): la cuadrícula si está lista; si no, ninguna.
  v_tarjeta := public.cotizacion_tarjeta(c.formula_id);
  v_pla := case when (v_tarjeta ->> 'estado') = 'lista' then v_tarjeta -> 'definicion' end;
  if p_retoques is not null then
    perform public.validar_retoques(p_retoques, v_pla);
  end if;
  v_r := public._retoques_normalizados(p_retoques);

  if c.tarjeta_retoques is not distinct from v_r then
    return jsonb_build_object('actualizado_en', c.actualizado_en, 'retoques', c.tarjeta_retoques, 'repetido', true);
  end if;
  update public.cotizaciones x set tarjeta_retoques = v_r where x.id = p_id returning * into c;
  return jsonb_build_object('actualizado_en', c.actualizado_en, 'retoques', c.tarjeta_retoques, 'repetido', false);
end $$;

comment on function public.cotizacion_retocar_tarjeta(uuid, timestamptz, jsonb) is 'Guarda los retoques de la tarjeta de una cotización (nulo o vacío: vuelve a la plantilla). Pide poder guardarla (_cotizacion_puede_guardar, antes y después del candado); una final no se retoca (23514 hint final_bloqueada, después del permiso y antes del candado y de la versión, y otra vez con la fila tomada); la versión esperada (PT409 con quién y cuándo) y valida contra la plantilla publicada de hoy (validar_retoques). Devuelve {actualizado_en, retoques, repetido}. docs/COTIZADOR.md › «Retoques de la tarjeta».';
