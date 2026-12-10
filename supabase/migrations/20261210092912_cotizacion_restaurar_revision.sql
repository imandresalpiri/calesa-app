-- Restaurar una revisión de una cotización (glosario: «Restaurar una revisión»). Vuelve lo editable (lo tipeado, el modo, «Ver total Bs», el título y las notas)
-- a como quedó justo después de esa revisión, con una revisión nueva que dice cuál restauró; la historia no se borra. No hay una foto por revisión: el estado se
-- reconstruye hacia atrás desde la fila actual deshaciendo los diffs posteriores (a lo sumo 500, por `cotizaciones_revisiones_cotizacion_idx`), y se escribe
-- por `cotizacion_guardar` (el único camino: permiso, versión, intento, SU versión de la fórmula, SUS tipos de cambio, lo que no se edita byte a byte). Nunca
-- toca el lead ni el vehículo. docs/COTIZADOR.md › «Restaurar una revisión».

-- La marca: qué revisión restauró este guardado. Sin FK ni índice (misma cotización, se borran juntas; ninguna lista ni policy la filtra). Se lee como `id` y
-- `creado_en` (un id de la misma cotización, ningún valor): una columna nueva nace sin grant.
alter table public.cotizaciones_revisiones add column restaura_revision bigint;
grant select (restaura_revision) on public.cotizaciones_revisiones to authenticated;
comment on column public.cotizaciones_revisiones.restaura_revision is 'La revisión que este guardado restauró (misma cotización; sin FK: se borran juntas). Metadato como id y creado_en: authenticated la lee; la app, por cotizacion_revisiones().';

-- El trigger de revisión copia la marca que deja `cotizacion_guardar()` en `importadora.guardado.restaura`.
create or replace function public.cotizacion_revision()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  d jsonb := '{}'::jsonb; k text; a jsonb := to_jsonb(old); b jsonb := to_jsonb(new);
  v_de jsonb; v_a jsonb; v_g jsonb; v_gde jsonb; v_ga jsonb;
begin
  for k in select jsonb_object_keys(b) loop
    if k in ('actualizado_en', 'reportes_count', 'favoritos_count', 'hermana_id') or a -> k is not distinct from b -> k then continue; end if;
    if k in ('valores', 'fuentes') and jsonb_typeof(a -> k) = 'object' and jsonb_typeof(b -> k) = 'object' then
      -- Sólo los nodos que cambiaron (`-> clave` da el jsonb null de un valor nulo y el SQL null de una clave que no está).
      select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb) into v_de from jsonb_each(a -> k) e where (b -> k) -> e.key is distinct from e.value;
      select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb) into v_a from jsonb_each(b -> k) e where (a -> k) -> e.key is distinct from e.value;
      d := d || jsonb_build_object(k, jsonb_build_object('de', v_de, 'a', v_a));
    elsif k = 'totales' and jsonb_typeof(a -> k) = 'object' and jsonb_typeof(b -> k) = 'object' then
      -- Las claves de primer nivel que cambiaron (menos `grupos`), y de `grupos` cada grupo entero que cambió.
      select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb) into v_de from jsonb_each(a -> k) e where e.key <> 'grupos' and (b -> k) -> e.key is distinct from e.value;
      select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb) into v_a from jsonb_each(b -> k) e where e.key <> 'grupos' and (a -> k) -> e.key is distinct from e.value;
      if jsonb_typeof(a -> k -> 'grupos') = 'object' and jsonb_typeof(b -> k -> 'grupos') = 'object' then
        select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb) into v_gde from jsonb_each(a -> k -> 'grupos') e where (b -> k -> 'grupos') -> e.key is distinct from e.value;
        select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb) into v_ga from jsonb_each(b -> k -> 'grupos') e where (a -> k -> 'grupos') -> e.key is distinct from e.value;
        if v_gde <> '{}'::jsonb then v_de := v_de || jsonb_build_object('grupos', v_gde); end if;
        if v_ga <> '{}'::jsonb then v_a := v_a || jsonb_build_object('grupos', v_ga); end if;
      elsif (a -> k -> 'grupos') is distinct from (b -> k -> 'grupos') then
        -- `grupos` de un solo lado (o que no es un objeto): entero, del lado donde está.
        if (a -> k) ? 'grupos' then v_de := v_de || jsonb_build_object('grupos', a -> k -> 'grupos'); end if;
        if (b -> k) ? 'grupos' then v_a := v_a || jsonb_build_object('grupos', b -> k -> 'grupos'); end if;
      end if;
      d := d || jsonb_build_object(k, jsonb_build_object('de', v_de, 'a', v_a));
    elsif k = 'tarjeta_retoques' then
      -- Los retoques de la tarjeta no van enteros (hasta 24 KiB por lado, en cada revisión de la página): cuántas celdas y cuántas filas ocultas, o nulo.
      d := d || jsonb_build_object(k, jsonb_build_object('de', public._retoques_resumen(a -> k), 'a', public._retoques_resumen(b -> k)));
    else
      d := d || jsonb_build_object(k, jsonb_build_object('de', a -> k, 'a', b -> k));
    end if;
  end loop;
  if d <> '{}'::jsonb then
    -- Lo deja `cotizacion_guardar()`; un ajuste que alguna vez se fijó en la sesión vuelve como texto vacío, no como nulo. `restaura`, sólo al restaurar.
    v_g := nullif(current_setting('importadora.guardado', true), '')::jsonb;
    insert into public.cotizaciones_revisiones (cotizacion_id, usuario_id, diff, intento, huella, restaura_revision)
    values (new.id, (select auth.uid()), d, (v_g ->> 'intento')::uuid, v_g ->> 'huella', (v_g ->> 'restaura')::bigint);
  end if;
  return null;
end;
$$;
comment on function public.cotizacion_revision() is 'Trigger de cotizaciones: una revisión por cambio, con el diff por columna ({de, a}; en valores y fuentes sólo los nodos que cambiaron; en totales, las claves y los grupos que cambiaron, cada grupo entero), el intento y la huella de cotizacion_guardar y, si el guardado restauró una revisión, cuál (restaura_revision). La hermana no cuenta (purgar una la suelta en la otra). docs/COTIZADOR.md › «Cómo se guarda».';


-- Guardar toma `importadora.restaurar` si lo fijó restaurar: su huella y la revisión que restaura (para el trigger). Lo demás, igual.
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

comment on function public.cotizacion_guardar(uuid, uuid, timestamptz, jsonb, text, text, text, uuid, boolean, boolean, uuid) is 'Guarda una cotización calculada en la base con SU versión de la fórmula y SUS tipos de cambio; lo que quien guarda no ve ni edita se conserva de lo guardado. Versión esperada (PT409), intento idempotente y devuelve lo que quien llama ve (_cotizacion_respuesta) con repetido. «Ver total Bs» (p_ver_total_bs, sin valor por omisión: el estado entero de lo que se edita) se valida contra el diseño de SU versión (_cotizacion_ver_total_bs). El título (T307): manual si trae texto y p_titulo_manual no es falso (nulo = manual si trae texto; sin vehículo, el texto es manual; más de 120: 22023 detail titulo_largo); si no, el del vehículo que queda, cortado a 120; sin vehículo y sin título, 22023 hint titulo. El lead (p_lead, nulo = no se toca; quitar no existe): ponerlo o cambiarlo sólo en una preventa (final: 23514 hint final_bloqueada) y, en una hermana, sólo con guardar en par (22023 detail lead_de_la_hermana); visible con leads.ver y vivo, antes y después de su candado (si no, 22023 hint lead); candados: los leads (el actual y el nuevo, por id) → los vehículos → la cotización; la copia de la aprobada la refresca su trigger al confirmar. Restaurar una revisión escribe por aquí: fija importadora.restaurar ({revision, huella}), que da la huella del intento y la marca restaura_revision de la revisión. docs/COTIZADOR.md › «Cómo se guarda (4.10-3)».';


-- El estado editable justo después de la revisión p_revision, reconstruido hacia atrás desde p_actual ({valores, fuentes, modo_tc, ver_total_bs, titulo,
-- titulo_manual, notas}, lo de la fila de hoy) deshaciendo cada revisión posterior, de la más nueva a la más vieja. Antes de deshacer una, su `a` tiene que
-- ser lo que hay: si no casa (o le falta `de`/`a`, o cambió la versión de la fórmula), no se adivina. Lo demás de un diff (lead, vehículo, clase, retoques,
-- totales) no se mira. De nadie: la llama `cotizacion_restaurar_revision()`.
create function public._cotizacion_estado_en_revision(p_cotizacion uuid, p_revision bigint, p_actual jsonb)
returns jsonb
language plpgsql stable
set search_path = ''
as $$
declare
  v_t jsonb := p_actual;
  r record;
  v_vueltas int := 0;
  v_col text; v_d jsonb; v_de jsonb; v_a jsonb; v_casa boolean;
begin
  -- De la más nueva hacia atrás, a lo sumo 500 y una de más para saber si hay más (cotizaciones_revisiones_cotizacion_idx: cotizacion_id, id desc). El
  -- contador va a mano: ninguna acción cuenta la historia entera.
  for r in select x.id, x.diff from public.cotizaciones_revisiones x
            where x.cotizacion_id = p_cotizacion and x.id > p_revision
            order by x.id desc limit 501 loop
    v_vueltas := v_vueltas + 1;
    if v_vueltas > 500 then
      raise exception 'Esa revisión está demasiado atrás para restaurarla.' using errcode = '22023', detail = 'demasiado_atras', hint = 'revision_no_restaurable';
    end if;
    if r.diff ? 'formula_id' then
      raise exception 'Esa revisión ya no se puede restaurar.' using errcode = '22023', detail = 'incompleta', hint = 'revision_no_restaurable';
    end if;
    foreach v_col in array array['valores', 'fuentes', 'modo_tc', 'ver_total_bs', 'titulo', 'titulo_manual', 'notas'] loop
      continue when not r.diff ? v_col;
      v_d := r.diff -> v_col;
      v_casa := jsonb_typeof(v_d) = 'object' and v_d ? 'de' and v_d ? 'a';
      if v_casa then
        v_de := v_d -> 'de'; v_a := v_d -> 'a';
        if v_col in ('valores', 'fuentes') and jsonb_typeof(v_de) = 'object' and jsonb_typeof(v_a) = 'object' then
          -- Sólo los nodos que cambiaron: los de `a` tienen que estar así, y los de `de` que no están en `a` (los que se fueron) no tienen que estar.
          v_casa := jsonb_typeof(v_t -> v_col) = 'object'
                and not exists (select 1 from jsonb_each(v_a) e where (v_t -> v_col) -> e.key is distinct from e.value)
                and not exists (select 1 from jsonb_object_keys(v_de) k where not v_a ? k and (v_t -> v_col) ? k);
          if v_casa then
            v_t := jsonb_set(v_t, array[v_col], ((v_t -> v_col) - array(select jsonb_object_keys(v_a))) || v_de);
          end if;
        else
          v_casa := (v_t -> v_col) is not distinct from v_a;
          if v_casa then
            v_t := jsonb_set(v_t, array[v_col], v_de);
          end if;
        end if;
      end if;
      if not v_casa then
        raise exception 'Esa revisión ya no se puede restaurar.' using errcode = '22023', detail = 'incompleta', hint = 'revision_no_restaurable';
      end if;
    end loop;
  end loop;
  return v_t;
end $$;

comment on function public._cotizacion_estado_en_revision(uuid, bigint, jsonb) is 'Lo editable de una cotización justo después de una revisión (valores, fuentes, modo_tc, ver_total_bs, titulo, titulo_manual, notas), reconstruido hacia atrás desde el estado de hoy deshaciendo las revisiones posteriores, a lo sumo 500 (22023 hint revision_no_restaurable: detail demasiado_atras; una que no casa, sin de/a o con formula_id, incompleta). De nadie: la llama cotizacion_restaurar_revision(). docs/COTIZADOR.md › «Restaurar una revisión».';

revoke all on function public._cotizacion_estado_en_revision(uuid, bigint, jsonb) from public, anon, authenticated;
grant execute on function public._cotizacion_estado_en_revision(uuid, bigint, jsonb) to service_role;


-- Restaurar: arma lo editable de esa revisión y lo guarda por `cotizacion_guardar` con el vehículo de hoy y sin lead (no los toca). Lo que quien restaura no
-- edita no se manda (guardar lo conserva byte a byte) y, si difería, la respuesta dice `parcial`.
create function public.cotizacion_restaurar_revision(p_id uuid, p_revision bigint, p_actualizado_en_esperado timestamptz, p_intento uuid)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_yo uuid := (select auth.uid());
  c0 record;
  c public.cotizaciones;
  r public.cotizaciones_revisiones;
  v_huella text;
  v_t jsonb; v_def jsonb; v_editables jsonb;
  v_ent_t jsonb; v_ent_c jsonb; v_ent jsonb := '{}'::jsonb;
  v_parte text; v_opc text; v_par_nodo text; v_par_etiqueta text; v_sufijo text;
  v_manda_variante boolean; v_parcial boolean := false; v_difiere boolean;
  v_titulo text;
  v_res jsonb;
  v_ahora timestamptz;
begin
  perform public.assert_activo();
  if p_id is null or p_revision is null or p_intento is null then
    raise exception 'Faltan la cotización, la revisión o el identificador del pedido.' using errcode = '22023';
  end if;

  -- Sin candado: quien no puede guardarla recibe lo mismo que si no existiera, antes de todo lo demás (como guardar).
  select x.origen_id, x.clase into c0 from public.cotizaciones x where x.id = p_id and x.eliminado_en is null;
  if not found then
    raise exception 'No tienes acceso a esta cotización.' using errcode = '42501';
  end if;
  if not public._cotizacion_puede_guardar(p_id, c0.clase, c0.origen_id) then
    raise exception 'No tienes acceso a esta cotización.' using errcode = '42501';
  end if;

  -- La cotización (guardar la vuelve a tomar: ya es de esta transacción). Sin lead ni vehículo que cambien, no hay candados antes.
  select * into c from public.cotizaciones x where x.id = p_id and x.eliminado_en is null for no key update;
  if not found then
    raise exception 'No tienes acceso a esta cotización.' using errcode = '42501';
  end if;
  if not public._cotizacion_puede_guardar(p_id, c.clase, c.origen_id) then
    raise exception 'No tienes acceso a esta cotización.' using errcode = '42501';
  end if;

  -- El intento, antes que la versión (como guardar): la huella de restaurar es la revisión y la versión que se tenía en pantalla.
  v_huella := md5(jsonb_build_object('restaurar', p_revision,
                                     'version', to_char(p_actualizado_en_esperado at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US'))::text);
  select * into r from public.cotizaciones_revisiones x where x.cotizacion_id = p_id and x.intento = p_intento;
  if found then
    if r.usuario_id is distinct from v_yo or r.huella is distinct from v_huella then
      raise exception 'Ese guardado ya se hizo con otros datos. Recarga la cotización.' using errcode = '22023', detail = 'intento_reusado', hint = 'intento';
    end if;
    return public._cotizacion_respuesta(c) || jsonb_build_object('repetido', true, 'sin_cambios', false);
  end if;

  -- Una final no se restaura. Después del intento: el reintento de una restauración ya hecha devuelve lo guardado aunque después la marcaran final.
  if c.clase = 'final' then
    raise exception 'Una cotización final no se restaura.' using errcode = '23514', hint = 'final_bloqueada';
  end if;

  -- La versión.
  if p_actualizado_en_esperado is null then
    perform public._exigir_version(c.actualizado_en, null, '');
  elsif c.actualizado_en is distinct from p_actualizado_en_esperado then
    perform public._conflicto_de_edicion('cotizaciones', c.id, c.actualizado_en, 'esta cotización');
  end if;

  -- La revisión, de ESTA cotización (por la PK). Si es la última, no hay nada que restaurar.
  perform 1 from public.cotizaciones_revisiones x where x.id = p_revision and x.cotizacion_id = p_id;
  if not found then
    raise exception 'No encontramos esa revisión.' using errcode = '22023', hint = 'revision';
  end if;
  perform 1 from public.cotizaciones_revisiones x where x.cotizacion_id = p_id and x.id > p_revision limit 1;
  if not found then
    return public._cotizacion_respuesta(c) || jsonb_build_object('repetido', false, 'sin_cambios', true, 'parcial', false);
  end if;

  v_t := public._cotizacion_estado_en_revision(p_id, p_revision,
           jsonb_build_object('valores', c.valores, 'fuentes', c.fuentes, 'modo_tc', c.modo_tc, 'ver_total_bs', c.ver_total_bs,
                              'titulo', c.titulo, 'titulo_manual', c.titulo_manual, 'notas', c.notas));

  -- Lo tipeado de esa revisión y el de hoy, con SU versión de la fórmula. Se manda sólo lo que quien restaura edita; lo demás lo conserva guardar.
  select f.definicion into v_def from public.formulas f where f.id = c.formula_id;
  select coalesce(jsonb_object_agg(n.nodo, true) filter (where n.editar), '{}'::jsonb) into v_editables from public._nodos_visibles(c.formula_id) n;
  v_ent_t := public._cotizacion_entradas_de(v_def, v_t -> 'valores', v_t -> 'fuentes');
  v_ent_c := public._cotizacion_entradas_de(v_def, c.valores, c.fuentes);
  foreach v_parte in array array['inputs', 'banderas', 'overrides'] loop
    v_ent := v_ent || jsonb_build_object(v_parte,
               coalesce((select jsonb_object_agg(e.key, e.value) from jsonb_each(v_ent_t -> v_parte) e where v_editables ? e.key), '{}'::jsonb));
    -- `parcial`: algo que no edita (oculto o visible sin editar) era distinto en esa revisión. Delata un bit, y nada más.
    select exists (select 1 from (select jsonb_object_keys(v_ent_t -> v_parte) union select jsonb_object_keys(v_ent_c -> v_parte)) k(k)
                    where not v_editables ? k.k and (v_ent_t -> v_parte -> k.k) is distinct from (v_ent_c -> v_parte -> k.k)) into v_difiere;
    v_parcial := v_parcial or v_difiere;
  end loop;
  -- La variante: se manda si se edita y no va en par (la de una hermana la pone guardar); si no se manda y era otra, es parcial.
  select n ->> 'id' into v_opc from jsonb_array_elements(coalesce(v_def -> 'nodos', '[]'::jsonb)) n where n ->> 'tipo' = 'opcion' limit 1;
  v_par_nodo := public._variante_en_par(v_def);
  if v_opc is not null then
    v_manda_variante := v_editables ? v_opc and v_par_nodo is null;
    if v_manda_variante and v_ent_t ? 'variante' then
      v_ent := v_ent || jsonb_build_object('variante', v_ent_t -> 'variante');
    elsif not v_manda_variante then
      v_parcial := v_parcial or (v_ent_t -> 'variante') is distinct from (v_ent_c -> 'variante');
    end if;
  end if;

  -- El título manual de una hermana se guardó con « · etiqueta», que guardar vuelve a poner: se le quita antes de mandarlo.
  v_titulo := v_t ->> 'titulo';
  if v_par_nodo is not null and (v_t -> 'titulo_manual') = 'true'::jsonb and v_titulo is not null then
    select o ->> 'etiqueta' into v_par_etiqueta
      from jsonb_array_elements(v_def -> 'nodos') n, jsonb_array_elements(n -> 'opciones') o
     where n ->> 'id' = v_par_nodo and o ->> 'clave' = c.valores ->> v_par_nodo;
    v_sufijo := ' · ' || v_par_etiqueta;
    if v_sufijo is not null and right(v_titulo, char_length(v_sufijo)) = v_sufijo then
      v_titulo := left(v_titulo, char_length(v_titulo) - char_length(v_sufijo));
    end if;
  end if;

  -- Por guardar, con el vehículo de hoy y sin lead. `importadora.restaurar` le da la huella de restaurar y la marca de la revisión; se limpia al volver.
  perform set_config('importadora.restaurar', jsonb_build_object('revision', p_revision, 'huella', v_huella)::text, true);
  v_res := public.cotizacion_guardar(p_id, p_intento, p_actualizado_en_esperado, v_ent, v_t ->> 'modo_tc', v_titulo, v_t ->> 'notas', c.vehiculo_id,
                                     (v_t ->> 'ver_total_bs')::boolean, (v_t ->> 'titulo_manual')::boolean);
  perform set_config('importadora.restaurar', '', true);

  -- Si guardar no escribió (lo restaurable ya era así), la versión no se movió.
  select x.actualizado_en into v_ahora from public.cotizaciones x where x.id = p_id;
  return (v_res - 'repetido') || jsonb_build_object('repetido', false, 'sin_cambios', v_ahora is not distinct from c.actualizado_en, 'parcial', v_parcial);
end $$;

comment on function public.cotizacion_restaurar_revision(uuid, bigint, timestamptz, uuid) is 'Restaura una revisión de una preventa (glosario: «Restaurar una revisión»): lo editable (lo tipeado, modo_tc, ver_total_bs, titulo, titulo_manual, notas) vuelve a como quedó justo después de p_revision, reconstruido hacia atrás (_cotizacion_estado_en_revision, a lo sumo 500 revisiones: 22023 hint revision_no_restaurable, detail demasiado_atras o incompleta), y se escribe por cotizacion_guardar con el vehículo de hoy y sin lead; la revisión nueva lleva restaura_revision. Permiso de guardar (42501 como inexistente); final: 23514 hint final_bloqueada; una revisión de otra cotización: 22023 hint revision. Intento con huella {restaurar, version}, mirado antes que la versión (PT409). Lo que quien restaura no edita no se manda (se conserva byte a byte) y si difería, parcial: true. Devuelve lo de guardar con repetido, sin_cambios (la última, o nada que escribir) y parcial. docs/COTIZADOR.md › «Restaurar una revisión».';

revoke all on function public.cotizacion_restaurar_revision(uuid, bigint, timestamptz, uuid) from public, anon;
grant execute on function public.cotizacion_restaurar_revision(uuid, bigint, timestamptz, uuid) to authenticated, service_role;


-- Las revisiones dicen cuál restauraron (`restaura: {id, creado_en}`, por la PK), para que la pantalla diga «Restauró la revisión del …».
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
  -- La que restauró (`restaura`, si restauró una), por la PK: una lectura por fila de la página.
  if v_tope is null then
    select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'usuario_id', r.usuario_id, 'creado_en', r.creado_en,
                                                 'autor', case when r.usuario_id is not null then jsonb_build_object('id', r.usuario_id, 'nombre', nullif(btrim(p.nombre), '')) end,
                                                 'diff', public._cotizacion_diff_recortado(r.diff, v_ctx, v_legibles),
                                                 'restaura', (select jsonb_build_object('id', y.id, 'creado_en', y.creado_en) from public.cotizaciones_revisiones y where y.id = r.restaura_revision))
                    order by r.id desc), '[]'::jsonb),
           coalesce(count(*) > v_n, false)
      into v_filas, v_hay
      from (select x.id, x.usuario_id, x.creado_en, x.diff, x.restaura_revision from public.cotizaciones_revisiones x where x.cotizacion_id = p_cotizacion order by x.id desc limit v_n + 1) r
      left join public.perfiles p on p.id = r.usuario_id;
  else
    select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'usuario_id', r.usuario_id, 'creado_en', r.creado_en,
                                                 'autor', case when r.usuario_id is not null then jsonb_build_object('id', r.usuario_id, 'nombre', nullif(btrim(p.nombre), '')) end,
                                                 'diff', public._cotizacion_diff_recortado(r.diff, v_ctx, v_legibles),
                                                 'restaura', (select jsonb_build_object('id', y.id, 'creado_en', y.creado_en) from public.cotizaciones_revisiones y where y.id = r.restaura_revision))
                    order by r.id desc), '[]'::jsonb),
           coalesce(count(*) > v_n, false)
      into v_filas, v_hay
      from (select x.id, x.usuario_id, x.creado_en, x.diff, x.restaura_revision from public.cotizaciones_revisiones x where x.cotizacion_id = p_cotizacion and x.id < v_tope order by x.id desc limit v_n + 1) r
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

comment on function public.cotizacion_revisiones(uuid, bigint, integer, timestamptz) is 'Una página de revisiones de una cotización, de la más nueva a la más vieja, con cada diff recortado por nodo (la visibilidad de SU versión), su autor ({id, nombre}) y, si restauró una, cuál (restaura: {id, creado_en}); etiquetas de los nodos y grupos que nombran los diffs de la página, y leads ({id: nombre}) de los diff.lead_id de la página que quien lee ve (vivos, con leads.ver; resueltos al leer, nunca copiados). El cursor es el id de la última de la página anterior. Con p_hasta (un instante, exclusivo) empieza en la más nueva de esa cotización con creado_en < p_hasta, por cotizaciones_revisiones_cotizacion_creado_idx; sin ninguna, va vacía. Supone que el id crece con creado_en (4-95: los caminos sin versión pueden invertirlo dentro de una ventana). docs/COTIZADOR.md › «En la base (4.10-1)».';
