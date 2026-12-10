-- El lead de una preventa guardada. Guardar (y guardar en par) suma `p_lead` al final de su firma: nulo = no se toca (quitar no existe); otro = ponerlo o
-- cambiarlo, sólo en una preventa (en una final, 23514 `final_bloqueada`) y, en una hermana, sólo con su par. El lead se valida como al crear (visible con
-- `leads.ver`, `for key share`), en el orden común de candados: los leads (el actual y el nuevo, por id) → el vehículo → la cotización → la aprobada (la copia
-- de `cotizaciones_aprobadas.lead_id` la refresca su trigger diferido al confirmar). La revisión deja `diff.lead_id` sola; `cotizacion_revisiones()` nombra
-- esos leads al leer, con la visibilidad de quien lee. docs/COTIZADOR.md › «Cómo se guarda».

-- Firma nueva: drop + create (si no, quedan dos sobrecargas y PostgREST no sabe cuál llamar).
drop function public.cotizacion_guardar(uuid, uuid, timestamptz, jsonb, text, text, text, uuid, boolean, boolean);

create function public.cotizacion_guardar(p_id uuid, p_intento uuid, p_actualizado_en_esperado timestamptz, p_entradas jsonb, p_modo_tc text, p_titulo text,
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

  -- El lead: nulo no lo toca (quitar no existe); otro lo pone o lo cambia, sólo en una preventa. Lo que se pide se valida antes de tomar nada. La condición va a
  -- una variable: un `if` termina en el primer `then`.
  v_cambia_lead := p_lead is not null and p_lead is distinct from c0.lead_id;
  if v_cambia_lead then
    if c0.clase = 'final' then
      raise exception 'Una cotización final no cambia de lead.' using errcode = '23514', hint = 'final_bloqueada';
    end if;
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

  -- El vehículo: sólo cambia el de una preventa y nunca se quita. Lo que se pide se valida antes de tomar nada.
  if p_vehiculo is distinct from c0.vehiculo_id then
    if c0.clase = 'final' then
      raise exception 'Una cotización final no cambia de vehículo.' using errcode = '22023', hint = 'vehiculo';
    end if;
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

  -- El intento: la misma persona con los mismos datos recibe lo guardado; otros datos, un error claro. El lead entra a la huella sólo si llega: la de un guardado
  -- sin lead no cambia.
  v_huella := md5((jsonb_build_object('version', to_char(p_actualizado_en_esperado at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US'), 'entradas', p_entradas, 'modo', p_modo_tc,
                                      'titulo', p_titulo, 'notas', p_notas, 'vehiculo', p_vehiculo, 'ver_total_bs', p_ver_total_bs,
                                      'titulo_manual', p_titulo_manual)
                   || case when p_lead is not null then jsonb_build_object('lead', p_lead) else '{}'::jsonb end)::text);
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
  -- Con la fila tomada: una final no cambia de lead (marcarla mueve la versión, así que esto sólo cubre lo que la versión no ve).
  if v_cambia_lead and c.clase = 'final' then
    raise exception 'Una cotización final no cambia de lead.' using errcode = '23514', hint = 'final_bloqueada';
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
  -- «Ver total Bs»: contra el diseño de SU versión, como el modo (una final también lo cambia).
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

  perform set_config('importadora.guardado', jsonb_build_object('intento', p_intento, 'huella', v_huella)::text, true);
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

comment on function public.cotizacion_guardar(uuid, uuid, timestamptz, jsonb, text, text, text, uuid, boolean, boolean, uuid) is 'Guarda una cotización calculada en la base con SU versión de la fórmula y SUS tipos de cambio; lo que quien guarda no ve ni edita se conserva de lo guardado. Versión esperada (PT409), intento idempotente y devuelve lo que quien llama ve (_cotizacion_respuesta) con repetido. «Ver total Bs» (p_ver_total_bs, sin valor por omisión: el estado entero de lo que se edita) se valida contra el diseño de SU versión (_cotizacion_ver_total_bs). El título (T307): manual si trae texto y p_titulo_manual no es falso (nulo = manual si trae texto; sin vehículo, el texto es manual; más de 120: 22023 detail titulo_largo); si no, el del vehículo que queda, cortado a 120; sin vehículo y sin título, 22023 hint titulo. El lead (p_lead, nulo = no se toca; quitar no existe): ponerlo o cambiarlo sólo en una preventa (final: 23514 hint final_bloqueada) y, en una hermana, sólo con guardar en par (22023 detail lead_de_la_hermana); visible con leads.ver y vivo, antes y después de su candado (si no, 22023 hint lead); candados: los leads (el actual y el nuevo, por id) → los vehículos → la cotización; la copia de la aprobada la refresca su trigger al confirmar. docs/COTIZADOR.md › «Cómo se guarda (4.10-3)».';

revoke all on function public.cotizacion_guardar(uuid, uuid, timestamptz, jsonb, text, text, text, uuid, boolean, boolean, uuid) from public, anon;
grant execute on function public.cotizacion_guardar(uuid, uuid, timestamptz, jsonb, text, text, text, uuid, boolean, boolean, uuid) to authenticated, service_role;


drop function public.cotizacion_guardar_en_par(uuid[], uuid[], timestamptz[], jsonb, text, text, text[], uuid, boolean, boolean);

create function public.cotizacion_guardar_en_par(p_ids uuid[], p_intentos uuid[], p_actualizados_en_esperados timestamptz[], p_entradas jsonb, p_modo_tc text, p_titulo text,
                                                 p_notas text[], p_vehiculo uuid, p_ver_total_bs boolean, p_titulo_manual boolean default null, p_lead uuid default null)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_a uuid := p_ids[1]; v_b uuid := p_ids[2];
  v_ok boolean; a0 record; b0 record; v_vehiculos uuid[]; v_v uuid; v_primera int; v_i int; v_id uuid;
  r jsonb[] := array[null, null]::jsonb[]; v_m text;
  v_leads uuid[]; v_l uuid;
begin
  perform public.assert_activo();
  v_ok := coalesce(array_length(p_ids, 1), 0) = 2 and v_a is not null and v_b is not null and v_a <> v_b
          and coalesce(array_length(p_intentos, 1), 0) = 2 and p_intentos[1] is not null and p_intentos[2] is not null
          and coalesce(array_length(p_actualizados_en_esperados, 1), 0) = 2 and coalesce(array_length(p_notas, 1), 0) = 2;
  if v_ok is not true then
    raise exception 'Guardar en par lleva las dos cotizaciones, con su guardado, su versión y sus notas.' using errcode = '22023';
  end if;
  perform public._entradas_en_par(p_entradas);

  -- Sin candado, quién guarda (quien no la ve recibe lo mismo que si no existiera) y que sean hermanas entre sí; antes de cualquier candado.
  select x.origen_id, x.clase, x.vehiculo_id, x.hermana_id, x.lead_id into a0 from public.cotizaciones x where x.id = v_a and x.eliminado_en is null;
  v_ok := found and public._cotizacion_puede_guardar(v_a, a0.clase, a0.origen_id);
  if v_ok is not true then
    raise exception 'No tienes acceso a esta cotización.' using errcode = '42501';
  end if;
  select x.origen_id, x.clase, x.vehiculo_id, x.hermana_id into b0 from public.cotizaciones x where x.id = v_b and x.eliminado_en is null;
  v_ok := found and public._cotizacion_puede_guardar(v_b, b0.clase, b0.origen_id);
  if v_ok is not true then
    raise exception 'No tienes acceso a esta cotización.' using errcode = '42501';
  end if;
  v_ok := a0.hermana_id = v_b and b0.hermana_id = v_a;
  if v_ok is not true then
    raise exception 'Esas cotizaciones no son hermanas.' using errcode = '22023', detail = 'no_son_hermanas', hint = 'ids';
  end if;

  -- El orden de candados: los leads (el actual y el nuevo) en orden de id, los vehículos (el actual y el nuevo) en orden de id, y después las dos cotizaciones
  -- en orden de id. `cotizacion_guardar` los vuelve a tomar sin esperar (y valida el lead y el vehículo con ellos tomados). Las hermanas comparten el lead.
  if p_lead is not null and p_lead is distinct from a0.lead_id and public.puede_lead(p_lead, 'leads.ver') then
    v_leads := array(select distinct x from unnest(array[a0.lead_id, p_lead]) x where x is not null order by 1);
    foreach v_l in array v_leads loop
      perform 1 from public.leads l where l.id = v_l for key share;
    end loop;
  end if;
  if p_vehiculo is distinct from a0.vehiculo_id and p_vehiculo is not null and public.puede_vehiculo(p_vehiculo, 'vehiculos.ver') then
    v_vehiculos := array(select distinct x from unnest(array[a0.vehiculo_id, p_vehiculo]) x where x is not null order by 1);
    foreach v_v in array v_vehiculos loop
      perform 1 from public.vehiculos v where v.id = v_v for key share;
    end loop;
  end if;
  perform 1 from public.cotizaciones x where x.id = least(v_a, v_b) for no key update;
  perform 1 from public.cotizaciones x where x.id = greatest(v_a, v_b) for no key update;
  -- Con las dos tomadas: otra vez quién guarda y que sigan siendo hermanas.
  select x.origen_id, x.clase, x.hermana_id into a0 from public.cotizaciones x where x.id = v_a and x.eliminado_en is null;
  select x.origen_id, x.clase, x.hermana_id into b0 from public.cotizaciones x where x.id = v_b and x.eliminado_en is null;
  v_ok := public._cotizacion_puede_guardar(v_a, a0.clase, a0.origen_id) and public._cotizacion_puede_guardar(v_b, b0.clase, b0.origen_id);
  if v_ok is not true then
    raise exception 'No tienes acceso a esta cotización.' using errcode = '42501';
  end if;
  v_ok := a0.hermana_id = v_b and b0.hermana_id = v_a;
  if v_ok is not true then
    raise exception 'Esas cotizaciones no son hermanas.' using errcode = '22023', detail = 'no_son_hermanas', hint = 'ids';
  end if;

  -- Cada una con `cotizacion_guardar`, en orden de id: un error de la segunda deshace la primera. Un PT409 lleva en el hint la que cambió.
  v_primera := case when v_a < v_b then 1 else 2 end;
  perform set_config('importadora.en_par', '{"en_par": true}', true);
  foreach v_i in array array[v_primera, 3 - v_primera] loop
    v_id := p_ids[v_i];
    begin
      r[v_i] := public.cotizacion_guardar(v_id, p_intentos[v_i], p_actualizados_en_esperados[v_i], p_entradas -> (v_i - 1), p_modo_tc, p_titulo, p_notas[v_i],
                                          p_vehiculo, p_ver_total_bs, p_titulo_manual, p_lead);
    exception when sqlstate 'PT409' then
      get stacked diagnostics v_m = message_text;
      raise exception using errcode = 'PT409', message = v_m, hint = v_id::text;
    end;
  end loop;
  perform set_config('importadora.en_par', '', true);
  return jsonb_build_object('cotizaciones', jsonb_build_array(r[1] - 'repetido', r[2] - 'repetido'),
                            'repetido', coalesce((r[1] ->> 'repetido')::boolean, false) and coalesce((r[2] ->> 'repetido')::boolean, false));
end $$;

comment on function public.cotizacion_guardar_en_par(uuid[], uuid[], timestamptz[], jsonb, text, text, text[], uuid, boolean, boolean, uuid) is 'Guarda las dos cotizaciones hermanas en una transacción (glosario: «Cotizaciones hermanas»): cada una con su intento, su versión esperada (sin default: una edición por elemento), lo tipeado de su opción (p_entradas, un arreglo de dos sin la variante) y sus notas; el título (sin la opción: la base pone la etiqueta de cada una), el modo, «Ver total Bs», el vehículo y el lead (p_lead, nulo = no se toca) son comunes (cambiarlos cambia los de las dos). Pide poder guardar las dos y que sean hermanas (no_son_hermanas) antes de los candados: los leads, los vehículos y después las dos cotizaciones, cada grupo en orden de id. Llama a cotizacion_guardar para cada una, en orden de id: si una cambió, PT409 con su id en el hint y no se guarda ninguna. Devuelve {cotizaciones: [en el orden de p_ids], repetido}. docs/COTIZADOR.md › «Cómo se guarda».';

revoke all on function public.cotizacion_guardar_en_par(uuid[], uuid[], timestamptz[], jsonb, text, text, text[], uuid, boolean, boolean, uuid) from public, anon;
grant execute on function public.cotizacion_guardar_en_par(uuid[], uuid[], timestamptz[], jsonb, text, text, text[], uuid, boolean, boolean, uuid) to authenticated, service_role;


-- Las revisiones nombran los leads de su página (los de `diff.lead_id`, de y a) que quien lee ve: resueltos al leer, nunca copiados a la revisión.
create or replace function public.cotizacion_revisiones(p_cotizacion uuid, p_antes bigint default null, p_tamano integer default null, p_hasta timestamptz default null)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_formula uuid; v_def jsonb; v_vis jsonb; v_visibles text[]; v_ctx jsonb; v_legibles text[];
  v_n int := public._acotar_pagina(p_tamano, 20, 100);
  v_filas jsonb; v_hay boolean;
  v_ancla bigint; v_tope bigint := p_antes;
  v_leads jsonb;
begin
  perform public.assert_activo();
  if not public.puede_cotizacion(p_cotizacion, 'cotizaciones.ver') then
    raise exception 'No tienes acceso a esta cotización.' using errcode = '42501';
  end if;
  -- El ancla (cotizaciones_revisiones_cotizacion_creado_idx): la más nueva de ESTA cotización antes del instante. Sin ella no hay nada que leer.
  if p_hasta is not null then
    select x.id into v_ancla from public.cotizaciones_revisiones x
     where x.cotizacion_id = p_cotizacion and x.creado_en < p_hasta order by x.creado_en desc, x.id desc limit 1;
    if v_ancla is null then
      return jsonb_build_object('revisiones', '[]'::jsonb, 'hay_mas', false, 'siguiente', null,
                                'etiquetas', jsonb_build_object('nodos', '{}'::jsonb, 'grupos', '{}'::jsonb), 'leads', '{}'::jsonb);
    end if;
    -- La página empieza en el ancla (inclusive) y, si llegó un cursor, en el menor de los dos.
    v_tope := least(coalesce(p_antes, v_ancla + 1), v_ancla + 1);
  end if;
  select c.formula_id into v_formula from public.cotizaciones c where c.id = p_cotizacion;
  select f.definicion, coalesce(f.visibilidad, '{}'::jsonb) into v_def, v_vis from public.formulas f where f.id = v_formula;
  v_visibles := coalesce(array(select n.nodo from public._nodos_visibles(v_formula) n), '{}');
  v_ctx := public._cotizacion_contexto(v_visibles, v_def, v_vis);
  v_legibles := coalesce(array(select a.attname::text from pg_attribute a
                                where a.attrelid = 'public.cotizaciones'::regclass and a.attnum > 0 and not a.attisdropped and has_column_privilege('authenticated', a.attrelid, a.attnum, 'select')), '{}');
  -- Una página y una de más, para saber si hay otra (cotizaciones_revisiones_cotizacion_idx). Con cursor y sin cursor son dos consultas.
  -- El autor, por la clave de `perfiles` (una fila por revisión de la página; `left join`: una revisión sin usuario sigue).
  if v_tope is null then
    select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'usuario_id', r.usuario_id, 'creado_en', r.creado_en,
                                                 'autor', case when r.usuario_id is not null then jsonb_build_object('id', r.usuario_id, 'nombre', nullif(btrim(p.nombre), '')) end,
                                                 'diff', public._cotizacion_diff_recortado(r.diff, v_ctx, v_legibles)) order by r.id desc), '[]'::jsonb),
           coalesce(count(*) > v_n, false)
      into v_filas, v_hay
      from (select x.id, x.usuario_id, x.creado_en, x.diff from public.cotizaciones_revisiones x where x.cotizacion_id = p_cotizacion order by x.id desc limit v_n + 1) r
      left join public.perfiles p on p.id = r.usuario_id;
  else
    select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'usuario_id', r.usuario_id, 'creado_en', r.creado_en,
                                                 'autor', case when r.usuario_id is not null then jsonb_build_object('id', r.usuario_id, 'nombre', nullif(btrim(p.nombre), '')) end,
                                                 'diff', public._cotizacion_diff_recortado(r.diff, v_ctx, v_legibles)) order by r.id desc), '[]'::jsonb),
           coalesce(count(*) > v_n, false)
      into v_filas, v_hay
      from (select x.id, x.usuario_id, x.creado_en, x.diff from public.cotizaciones_revisiones x where x.cotizacion_id = p_cotizacion and x.id < v_tope order by x.id desc limit v_n + 1) r
      left join public.perfiles p on p.id = r.usuario_id;
  end if;
  -- La de más no viaja: es sólo el aviso de que hay otra página.
  if v_hay then v_filas := v_filas - v_n; end if;
  -- Los nombres de los leads que nombran los diffs de la página (a lo sumo dos por revisión; lo normal, ninguno), por `leads_pkey`: sólo los vivos que quien
  -- lee ve (la misma regla de la policy de leads). Nunca se copian a la revisión: un lead que dejó de verse deja de nombrarse.
  select coalesce(jsonb_object_agg(l.id, l.nombre), '{}'::jsonb) into v_leads
    from public.leads l
   where l.id in (select distinct x.v::uuid
                    from jsonb_array_elements(v_filas) f,
                         lateral (values (f -> 'diff' -> 'lead_id' ->> 'de'), (f -> 'diff' -> 'lead_id' ->> 'a')) x(v)
                   where x.v is not null)
     and l.eliminado_en is null and public.puede_lead(l.id, 'leads.ver');
  -- Las etiquetas, de lo que ya viaja recortado en esta página.
  return jsonb_build_object('revisiones', v_filas, 'hay_mas', v_hay,
                            'siguiente', case when v_hay then (v_filas -> (jsonb_array_length(v_filas) - 1) ->> 'id')::bigint end,
                            'etiquetas', public._revision_etiquetas(v_def, v_filas), 'leads', v_leads);
end $$;

comment on function public.cotizacion_revisiones(uuid, bigint, integer, timestamptz) is 'Una página de revisiones de una cotización, de la más nueva a la más vieja, con cada diff recortado por nodo (la visibilidad de SU versión) y su autor ({id, nombre}); etiquetas de los nodos y grupos que nombran los diffs de la página, y leads ({id: nombre}) de los diff.lead_id de la página que quien lee ve (vivos, con leads.ver; resueltos al leer, nunca copiados). El cursor es el id de la última de la página anterior. Con p_hasta (un instante, exclusivo) empieza en la más nueva de esa cotización con creado_en < p_hasta, por cotizaciones_revisiones_cotizacion_creado_idx; sin ninguna, va vacía. Supone que el id crece con creado_en (4-95: los caminos sin versión pueden invertirlo dentro de una ventana). docs/COTIZADOR.md › «En la base (4.10-1)».';
