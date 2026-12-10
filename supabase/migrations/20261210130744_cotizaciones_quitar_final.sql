-- Quitar la final (glosario: «Quitar la final»): `cotizacion_quitar_final()` deshace lo que hizo marcarla, con un motivo. Las preventas que marcar mandó a la
-- papelera vuelven (las que pueden), el lead vuelve a su tipo si marcar lo pasó a cliente y nadie lo cambió, la aprobada vuelve a la anterior, el comprobante
-- vigente se anula con el mismo motivo y la cotización baja a preventa con una revisión que dice qué hizo. Lo que marcar hizo se anota al marcarla
-- (`cotizaciones_final_anotaciones`); las finales de antes reciben una anotación parcial. docs/COTIZADOR.md › «Quitar la final».

-- La anotación de una final (glosario: «Anotación de la final»): lo que marcarla cambió y quitarla deshace. Una fila por final, la escribe `_final_aplicar()` y la
-- borra quitar (o marcar otra del vehículo, que la baja). Nadie la lee ni la escribe por PostgREST: sin grants ni policies.
create table public.cotizaciones_final_anotaciones (
  cotizacion_id uuid primary key references public.cotizaciones (id) on delete cascade,
  con_anotacion boolean not null default true,
  lote_papelera_id uuid references public.lotes_papelera (id) on delete set null,
  aprobada_anterior_id uuid references public.cotizaciones (id) on delete set null,
  lead_a_cliente boolean not null default false,
  lead_tipo_anterior_id uuid references public.tipos_lead (id) on delete set null,
  creado_en timestamptz not null default now(),
  creado_por uuid references auth.users (id) on delete set null
);
create index cotizaciones_final_anotaciones_lote_idx on public.cotizaciones_final_anotaciones (lote_papelera_id);
create index cotizaciones_final_anotaciones_aprobada_anterior_idx on public.cotizaciones_final_anotaciones (aprobada_anterior_id);
create index cotizaciones_final_anotaciones_tipo_idx on public.cotizaciones_final_anotaciones (lead_tipo_anterior_id);
create index cotizaciones_final_anotaciones_creado_por_idx on public.cotizaciones_final_anotaciones (creado_por);
alter table public.cotizaciones_final_anotaciones enable row level security;
revoke all on table public.cotizaciones_final_anotaciones from anon, authenticated;
comment on table public.cotizaciones_final_anotaciones is 'Lo que marcar final cambió y quitar la final deshace (glosario: «Anotación de la final»), una fila por final: el lote de la papelera con las preventas, la aprobada anterior del vehículo y, si el lead pasó a cliente, su tipo anterior. con_anotacion = false: una final marcada antes de que existiera, con sólo el lote si se identificó con certeza. La escribe _final_aplicar() y la borran quitar y marcar otra final del vehículo. Nadie la lee ni la escribe por PostgREST: RLS sin policies y sin grants.';

-- Lo que dice una revisión de una acción (quitar la final: {accion, motivo, comprobante_anulado, sin_anotacion}); nula en lo demás. La escribe `cotizacion_revision()` desde
-- `importadora.revision_detalle`. Nace sin grant: sale por `cotizacion_revisiones()`, que ya pide ver la cotización.
alter table public.cotizaciones_revisiones add column detalle jsonb;
comment on column public.cotizaciones_revisiones.detalle is 'Lo que hizo la acción que dejó esta revisión (quitar la final: {accion: final_quitada, motivo, comprobante_anulado, sin_anotacion}: nada que dependa de lo que ve quien la hizo); nula en un guardado. Sin grant: sale por cotizacion_revisiones().';

-- El núcleo de anular un comprobante: el `update` y la actividad, sin permiso ni candado (quien llama los tiene). Recibe ids, nunca una fila.
create or replace function public._comprobante_anular_nucleo(p_comprobante uuid, p_motivo text)
returns timestamptz
language plpgsql security definer
set search_path = ''
as $$
declare v_en timestamptz; v_serie text; v_numero bigint;
begin
  update public.comprobantes cp set anulado_por = (select auth.uid()), anulado_en = now(), motivo_anulacion = p_motivo
   where cp.id = p_comprobante
  returning cp.anulado_en, cp.serie, cp.numero into v_en, v_serie, v_numero;
  perform public.registrar_actividad('comprobante.anulado', 'comprobantes', p_comprobante::text, null, jsonb_build_object('serie', v_serie, 'numero', v_numero));
  return v_en;
end;
$$;

revoke all on function public._comprobante_anular_nucleo(uuid, text) from public, anon, authenticated;
grant execute on function public._comprobante_anular_nucleo(uuid, text) to service_role;
comment on function public._comprobante_anular_nucleo(uuid, text) is 'Anula ese comprobante con ese motivo (el update y la actividad comprobante.anulado), sin mirar permiso ni tomar candado: lo llaman comprobante_anular (con cotizaciones.comprobantes.emitir) y cotizacion_quitar_final (con cotizaciones.final.gestionar), con la fila ya tomada. Devuelve anulado_en. De nadie.';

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
    -- `importadora.revision_detalle`: lo que hizo la acción que escribe (quitar la final), igual de vacío fuera de ella.
    v_g := nullif(current_setting('importadora.guardado', true), '')::jsonb;
    insert into public.cotizaciones_revisiones (cotizacion_id, usuario_id, diff, intento, huella, restaura_revision, detalle)
    values (new.id, (select auth.uid()), d, (v_g ->> 'intento')::uuid, v_g ->> 'huella', (v_g ->> 'restaura')::bigint,
            nullif(current_setting('importadora.revision_detalle', true), '')::jsonb);
  end if;
  return null;
end;
$$;

comment on function public.cotizacion_revision() is 'Trigger de cotizaciones: una revisión por cambio, con el diff por columna ({de, a}; en valores y fuentes sólo los nodos que cambiaron; en totales, las claves y los grupos que cambiaron, cada grupo entero), el intento y la huella de cotizacion_guardar, si el guardado restauró una revisión, cuál (restaura_revision) y, si la escribió una acción, lo que hizo (detalle, de importadora.revision_detalle: quitar la final). La hermana no cuenta (purgar una la suelta en la otra). docs/COTIZADOR.md › «Cómo se guarda (4.10-3)».';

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
                                       -- El detalle sólo si lo hay: una clave nula en cada revisión pesa en la página (su presupuesto de bytes).
                                       || case when r.detalle is not null then jsonb_build_object('detalle', r.detalle) else '{}'::jsonb end
                    order by r.id desc), '[]'::jsonb),
           coalesce(count(*) > v_n, false)
      into v_filas, v_hay
      from (select x.id, x.usuario_id, x.creado_en, x.diff, x.restaura_revision, x.detalle from public.cotizaciones_revisiones x where x.cotizacion_id = p_cotizacion order by x.id desc limit v_n + 1) r
      left join public.perfiles p on p.id = r.usuario_id;
  else
    select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'usuario_id', r.usuario_id, 'creado_en', r.creado_en,
                                                 'autor', case when r.usuario_id is not null then jsonb_build_object('id', r.usuario_id, 'nombre', nullif(btrim(p.nombre), '')) end,
                                                 'diff', public._cotizacion_diff_recortado(r.diff, v_ctx, v_legibles),
                                                 'restaura', (select jsonb_build_object('id', y.id, 'creado_en', y.creado_en) from public.cotizaciones_revisiones y where y.id = r.restaura_revision))
                                       -- El detalle sólo si lo hay: una clave nula en cada revisión pesa en la página (su presupuesto de bytes).
                                       || case when r.detalle is not null then jsonb_build_object('detalle', r.detalle) else '{}'::jsonb end
                    order by r.id desc), '[]'::jsonb),
           coalesce(count(*) > v_n, false)
      into v_filas, v_hay
      from (select x.id, x.usuario_id, x.creado_en, x.diff, x.restaura_revision, x.detalle from public.cotizaciones_revisiones x where x.cotizacion_id = p_cotizacion and x.id < v_tope order by x.id desc limit v_n + 1) r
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

comment on function public.cotizacion_revisiones(uuid, bigint, integer, timestamptz) is 'Una página de revisiones de una cotización, de la más nueva a la más vieja, con cada diff recortado por nodo (la visibilidad de SU versión), su autor ({id, nombre}), si restauró una, cuál (restaura: {id, creado_en}) y, si la dejó una acción, lo que hizo (detalle, sólo si lo hay: quitar la final); etiquetas de los nodos y grupos que nombran los diffs de la página, y leads ({id: nombre}) de los diff.lead_id de la página que quien lee ve (vivos, con leads.ver; resueltos al leer, nunca copiados). El cursor es el id de la última de la página anterior. Con p_hasta (un instante, exclusivo) empieza en la más nueva de esa cotización con creado_en < p_hasta, por cotizaciones_revisiones_cotizacion_creado_idx; sin ninguna, va vacía. Supone que el id crece con creado_en (4-95: los caminos sin versión pueden invertirlo dentro de una ventana). docs/COTIZADOR.md › «En la base (4.10-1)».';

CREATE OR REPLACE FUNCTION "public"."_final_aplicar"("c" "public"."cotizaciones", "p_tomadas" "uuid"[]) RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
  v_ids uuid[]; v_lote uuid; v_n int := 0; v_lead uuid; v_es_cliente boolean; v_tipo uuid; v_a_cliente boolean := false;
  v_aprobada_anterior uuid; v_tipo_anterior uuid;
begin
  -- 0. (4.26-1, P7 a) Una tomada con un comprobante vigente no se reemplaza: hay que anularlo antes. Quien llama ya tomó esas filas y emitir toma la misma
  --    fila de la cotización, así que no se cuela un comprobante entre esta mirada y los `update`. El texto no dice cuál (su serie y su número): el
  --    inventario del número global de los leads tomaría a esta ayudante, y a quienes la llaman, por una fuente. La pantalla lo muestra en «Comprobantes».
  if exists (select 1 from public.comprobantes cp where cp.cotizacion_id = any (p_tomadas) and cp.cotizacion_id <> c.id and cp.anulado_en is null) then
    raise exception 'La final actual tiene un comprobante vigente: anúlalo antes de marcar otra final.' using errcode = '23514';
  end if;
  -- 0b. Las tomadas que bajan de final pierden su anotación: quitarlas ya no deshace nada (su lote, su aprobada y su lead son de antes de ésta).
  delete from public.cotizaciones_final_anotaciones n where n.cotizacion_id = any (p_tomadas) and n.cotizacion_id <> c.id;
  -- 1. La final anterior baja a preventa sólo si se tomó en la pasada: por id, nunca por el vehículo (una final que se confirmó después da 23505 en el paso 2).
  update public.cotizaciones x set clase = 'preventa'
   where x.id = any (p_tomadas) and x.id <> c.id and x.clase = 'final' and x.eliminado_en is null;
  -- 2. La cotización, final y pública (una final nunca es privada), con el lead y el vehículo de `c` (marcar los completa si le faltaban): una sola sentencia,
  --    una sola revisión. Una que ya está así no se toca. La hermana, por id, deja de ser privada con ella y recibe lo mismo (`trg_cotizaciones_hermanas`).
  update public.cotizaciones x set clase = 'final', privada = false, lead_id = c.lead_id, vehiculo_id = c.vehiculo_id
   where x.id = c.id and (x.clase <> 'final' or x.privada or x.lead_id is distinct from c.lead_id or x.vehiculo_id is distinct from c.vehiculo_id);
  update public.cotizaciones x set privada = false, lead_id = c.lead_id, vehiculo_id = c.vehiculo_id
   where x.id = c.hermana_id and (x.privada or x.lead_id is distinct from c.lead_id or x.vehiculo_id is distinct from c.vehiculo_id);
  -- 2b. La final es la aprobada de su vehículo (con su primer resultado congelado), aunque quien marca no tenga `cotizaciones.aprobar`: gestionar finales alcanza.
  --     El candado de la aprobada va después de los de las cotizaciones (el orden común: lead → vehículo → cotizaciones → aprobada).
  --     La que era la aprobada, para la anotación: se lee con el candado tomado.
  perform public._aprobada_candado(array[c.vehiculo_id]);
  select a.cotizacion_id into v_aprobada_anterior from public.cotizaciones_aprobadas a where a.vehiculo_id = c.vehiculo_id;
  perform public._aprobada_poner(c.vehiculo_id, c.id);
  -- 3. Las preventas tomadas (con la que bajó), a un lote de la papelera de quien marca, como `_cotizacion_a_papelera`. Una con comprobante (sólo anulados, por
  --    el paso 0) baja y queda viva: ninguna cotización con comprobante entra a la papelera (4.26-1, P7 a).
  v_ids := array(select x.id from public.cotizaciones x
                  where x.id = any (p_tomadas) and x.id <> c.id and x.clase = 'preventa' and x.eliminado_en is null
                    and not exists (select 1 from public.comprobantes cp where cp.cotizacion_id = x.id)
                  order by x.id);
  v_n := coalesce(array_length(v_ids, 1), 0);
  if v_n > 0 then
    insert into public.lotes_papelera (tipo, creado_por) values ('cotizaciones', (select auth.uid())) returning id into v_lote;
    update public.cotizaciones x set eliminado_en = now(), eliminado_por = (select auth.uid()), lote_papelera_id = v_lote where x.id = any (v_ids);
    update public.lotes_papelera l set resumen = jsonb_build_object('cantidad', v_n, 'restaurados', 0, 'purgados', 0) where l.id = v_lote;
    perform public._lote_papelera_tocar(v_lote);
    perform public.registrar_actividad('papelera.enviado', 'lotes_papelera', v_lote::text, null, jsonb_build_object('tipo', 'cotizaciones', 'cantidad', v_n));
  end if;
  -- 4. El vínculo (el historial lo escribe su trigger). Cinturón: si ya es de otro lead, el 23514 de P4 a; si ya es de éste, no se escribe.
  update public.vehiculos v set lead_id = c.lead_id where v.id = c.vehiculo_id and v.lead_id is null;
  if not found then
    select v.lead_id into v_lead from public.vehiculos v where v.id = c.vehiculo_id;
    if v_lead is distinct from c.lead_id then
      raise exception 'Este vehículo está vinculado a otro lead. Desvincúlalo antes de marcar la final.' using errcode = '23514';
    end if;
  end if;
  -- 5. El lead, a cliente: al primer tipo activo de esa clase por orden y nombre (el orden de `_tipo_lead_por_defecto`), si no era de esa clase.
  select t.clase = 'cliente', l.tipo_lead_id into v_es_cliente, v_tipo_anterior from public.leads l join public.tipos_lead t on t.id = l.tipo_lead_id where l.id = c.lead_id;
  if not coalesce(v_es_cliente, false) then
    select t.id into v_tipo from public.tipos_lead t where t.clase = 'cliente' and t.activo order by t.orden, t.nombre limit 1;
    if v_tipo is null then
      raise exception 'No hay un tipo de lead activo de la clase cliente.' using errcode = '23514';
    end if;
    update public.leads l set tipo_lead_id = v_tipo where l.id = c.lead_id;
    v_a_cliente := true;
  end if;
  -- 6. La actividad.
  perform public.registrar_actividad('cotizacion.final', 'cotizaciones', c.id::text, null,
    jsonb_build_object('vehiculo', c.vehiculo_id, 'preventas_a_papelera', v_n, 'lead_a_cliente', v_a_cliente));
  -- 7. La anotación, para quitarla (`cotizacion_quitar_final`): el lote, la aprobada anterior (si era otra) y el tipo del lead si pasó a cliente. Una que ya era
  --    final conserva la suya (marcarla otra vez no hace nada). Primero se mira y después se inserta: nunca `on conflict` en lo que se llama siempre.
  if not exists (select 1 from public.cotizaciones_final_anotaciones n where n.cotizacion_id = c.id) then
    insert into public.cotizaciones_final_anotaciones (cotizacion_id, lote_papelera_id, aprobada_anterior_id, lead_a_cliente, lead_tipo_anterior_id, creado_por)
    values (c.id, v_lote, nullif(v_aprobada_anterior, c.id), v_a_cliente, case when v_a_cliente then v_tipo_anterior end, (select auth.uid()));
  end if;
end;
$$;

comment on function public._final_aplicar(public.cotizaciones, uuid[]) is 'Los efectos de marcar final, llamado con todo tomado (el lead, el vehículo y las cotizaciones p_tomadas): si otra tomada tiene un comprobante vigente, 23514 (4.26-1); las otras tomadas pierden su anotación; la final anterior tomada baja a preventa, c pasa a final y pública con el lead y el vehículo del registro c (marcar los completa) en una sentencia, y su hermana igual, y es la aprobada de su vehículo (_aprobada_candado y _aprobada_poner, con su primer resultado congelado), las preventas tomadas sin comprobante van a un lote de la papelera de quien llama (con uno anulado bajan y quedan vivas), el vehículo sin lead queda con el de c (con otro lead, 23514), el lead pasa al primer tipo activo de la clase cliente, la actividad y la anotación (cotizaciones_final_anotaciones: el lote, la aprobada anterior y el tipo anterior del lead; una que ya era final conserva la suya). No toma candados de filas y escribe cotizaciones sólo por id. De nadie: lo llama cotizacion_marcar_final (y el 4.25-1b, cotizacion_crear).';

CREATE OR REPLACE FUNCTION "public"."comprobante_anular"("p_comprobante" "uuid", "p_motivo" "text") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare v_cot uuid; v_motivo text; k public.comprobantes; v_en timestamptz;
begin
  perform public.assert_activo();
  perform public.assert_permiso('cotizaciones.comprobantes.emitir');
  -- Sin candado: el que no existe y el de una cotización que no se ve dan lo mismo.
  select cp.cotizacion_id into v_cot from public.comprobantes cp where cp.id = p_comprobante;
  if v_cot is null or not public.puede_cotizacion(v_cot, 'cotizaciones.ver') then
    raise exception 'No tienes acceso a este comprobante.' using errcode = '42501';
  end if;
  v_motivo := btrim(coalesce(p_motivo, ''));
  if v_motivo = '' or char_length(v_motivo) > 500 then
    raise exception 'Anular pide un motivo de hasta 500 caracteres.' using errcode = '22023', hint = 'motivo';
  end if;
  select * into k from public.comprobantes cp where cp.id = p_comprobante for no key update;
  if k.anulado_en is not null then
    raise exception 'Este comprobante ya estaba anulado.' using errcode = 'PT409';
  end if;
  v_en := public._comprobante_anular_nucleo(k.id, v_motivo);
  return jsonb_build_object('id', k.id, 'anulado_en', v_en);
end;
$$;

comment on function public.comprobante_anular(uuid, text) is 'Anula un comprobante (4.26-1): cotizaciones.comprobantes.emitir (P5 a); ver su cotización (si no, 42501); motivo de 1 a 500 caracteres (22023, hint motivo); uno ya anulado da PT409. El update y la actividad, en _comprobante_anular_nucleo (lo comparte quitar la final). El número no vuelve: la serie sigue. Devuelve {id, anulado_en}.';

-- Quitar la final: deshace lo que hizo marcarla y la baja a preventa, con un motivo. Sin permiso nuevo: `cotizaciones.final.gestionar` del origen (alcanza para
-- anular su comprobante en este paso). Candados en el orden común: los leads → el vehículo → la final y su hermana → el lote → lo del lote → la aprobada → el
-- comprobante.
create function public.cotizacion_quitar_final(p_cotizacion uuid, p_actualizado_en_esperado timestamptz, p_motivo text)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  c public.cotizaciones; k public.cotizaciones;
  v_motivo text; v_lote uuid; v_leads uuid[]; v_l uuid;
  v_hay_anotacion boolean; v_con_anotacion boolean; v_aprobada_anterior uuid; v_lead_a_cliente boolean; v_tipo_anterior uuid; v_sin_anotacion boolean;
  v_r jsonb; v_restauradas int := 0; v_no_restauradas int := 0;
  v_sigue_cliente boolean; v_otra_final boolean; v_tipo uuid; v_lead_clase text; v_anterior uuid;
  v_comp_id uuid; v_comp_serie text; v_comp_numero bigint; v_comprobante jsonb := null;
  v_detalle jsonb; v_version timestamptz;
begin
  perform public.assert_activo();
  -- 1. Sin candado: lo que no se ve da lo mismo que lo inexistente y no espera nada.
  select * into c from public.cotizaciones x where x.id = p_cotizacion and x.eliminado_en is null;
  if not found or not public.puede_cotizacion(p_cotizacion, 'cotizaciones.ver') then
    raise exception 'No tienes acceso a esta cotización.' using errcode = '42501';
  end if;
  if not public.tiene_permiso('cotizaciones.final.gestionar', c.origen_id) then
    raise exception 'No tienes permiso para quitar la final.' using errcode = '42501';
  end if;
  if c.lead_id is not null and not public.puede_actuar_lead(c.lead_id, 'leads.editar') then
    raise exception 'No encontramos este lead o no tienes acceso.' using errcode = '42501';
  end if;
  v_motivo := btrim(coalesce(p_motivo, ''));
  if v_motivo = '' or char_length(v_motivo) > 500 then
    raise exception 'Quitar la final pide un motivo de hasta 500 caracteres.' using errcode = '22023', hint = 'motivo';
  end if;
  if c.clase <> 'final' then
    raise exception 'Esta cotización ya no es la final.' using errcode = '22023', hint = 'no_es_final';
  end if;
  if p_actualizado_en_esperado is null then
    perform public._exigir_version(c.actualizado_en, null, '');
  end if;
  -- El lote de su anotación (la PK) y los leads de lo que sigue en él (cotizaciones_lote_papelera_idx, a lo sumo 200 por lote), para tomarlos primero.
  select n.lote_papelera_id into v_lote from public.cotizaciones_final_anotaciones n where n.cotizacion_id = c.id;
  v_leads := array(select distinct x from unnest(array[c.lead_id]
                     || array(select y.lead_id from public.cotizaciones y where y.lote_papelera_id = v_lote and y.eliminado_en is not null)) x
                   where x is not null order by 1);

  -- 2. Los leads por id (el de la final, que puede cambiar de tipo, for no key update; los del lote, for key share) → el vehículo → la final y su hermana viva.
  foreach v_l in array v_leads loop
    if v_l = c.lead_id then
      perform 1 from public.leads l where l.id = v_l for no key update;
    else
      perform 1 from public.leads l where l.id = v_l for key share;
    end if;
  end loop;
  perform 1 from public.vehiculos v where v.id = c.vehiculo_id for key share;
  perform 1 from public.cotizaciones x where x.id in (c.id, c.hermana_id) and x.eliminado_en is null order by x.id for no key update;
  -- Con todo tomado, sobre lo confirmado: quien esperaba (a otro quitar, a marcar) lo ve ya hecho.
  select * into k from public.cotizaciones x where x.id = c.id;
  if k.eliminado_en is not null or not public.puede_cotizacion(k.id, 'cotizaciones.ver') then
    raise exception 'No tienes acceso a esta cotización.' using errcode = '42501';
  end if;
  if not public.tiene_permiso('cotizaciones.final.gestionar', k.origen_id) then
    raise exception 'No tienes permiso para quitar la final.' using errcode = '42501';
  end if;
  if k.lead_id is not null and not public.puede_actuar_lead(k.lead_id, 'leads.editar') then
    raise exception 'No encontramos este lead o no tienes acceso.' using errcode = '42501';
  end if;
  if k.clase <> 'final' then
    raise exception 'Esta cotización ya no es la final.' using errcode = '22023', hint = 'no_es_final';
  end if;
  if k.lead_id is distinct from c.lead_id or k.vehiculo_id is distinct from c.vehiculo_id or k.actualizado_en is distinct from p_actualizado_en_esperado then
    perform public._conflicto_de_edicion('cotizaciones', k.id, k.actualizado_en, 'esta cotización');
  end if;
  -- La anotación, ya estable: la escriben y la borran marcar y quitar con esta fila tomada. Sin fila o parcial: `sin_anotacion`.
  select true, n.con_anotacion, n.lote_papelera_id, n.aprobada_anterior_id, n.lead_a_cliente, n.lead_tipo_anterior_id
    into v_hay_anotacion, v_con_anotacion, v_lote, v_aprobada_anterior, v_lead_a_cliente, v_tipo_anterior
    from public.cotizaciones_final_anotaciones n where n.cotizacion_id = k.id;
  v_sin_anotacion := not coalesce(v_hay_anotacion and v_con_anotacion, false);

  -- 3. El lote, si sigue pendiente (ni restaurado ni purgado): lo que puede vuelve; lo que no, sigue en la papelera con su motivo. Se cuenta lo que quien quita
  --    ve (las privadas ajenas vuelven sin nombrarse, como al restaurar).
  if v_lote is not null then
    perform 1 from public.lotes_papelera l where l.id = v_lote and l.restaurado_en is null and l.purgado_en is null for no key update;
    if found then
      v_r := public._papelera_restaurar_cotizaciones(v_lote, null);
      v_restauradas := jsonb_array_length(v_r -> 'restaurados');
      v_no_restauradas := jsonb_array_length(v_r -> 'pendientes');
    end if;
  end if;

  -- 4. El lead vuelve a su tipo sólo si marcar lo pasó a cliente, sigue en esa clase y no tiene otra final viva (cotizaciones_lead_creado_idx): el tipo anotado si
  --    sigue activo, si no el de por omisión; sin ninguno, sigue cliente. Si alguien ya lo sacó de la clase cliente, no se toca.
  if coalesce(v_lead_a_cliente, false) then
    select t.clase = 'cliente' into v_sigue_cliente from public.leads l join public.tipos_lead t on t.id = l.tipo_lead_id where l.id = k.lead_id;
    v_otra_final := exists (select 1 from public.cotizaciones x where x.lead_id = k.lead_id and x.clase = 'final' and x.eliminado_en is null and x.id <> k.id);
    if coalesce(v_sigue_cliente, false) and not v_otra_final then
      select t.id into v_tipo from public.tipos_lead t where t.id = v_tipo_anterior and t.activo;
      v_tipo := coalesce(v_tipo, public._tipo_lead_por_defecto());
      if v_tipo is not null then
        update public.leads l set tipo_lead_id = v_tipo where l.id = k.lead_id;
      end if;
    end if;
  end if;
  select t.clase::text into v_lead_clase from public.leads l join public.tipos_lead t on t.id = l.tipo_lead_id where l.id = k.lead_id;

  -- 5. La aprobada, con su candado (después del lote: la anterior suele volver de ahí): la anterior si sigue viva, del vehículo, no inválida y pública. Si no,
  --    nada: al confirmar, `trg_cotizaciones_aprobadas_al_confirmar` aplica la regla de siempre.
  perform public._aprobada_candado(array[k.vehiculo_id]);
  if v_aprobada_anterior is not null then
    select x.id into v_anterior from public.cotizaciones x
     where x.id = v_aprobada_anterior and x.vehiculo_id = k.vehiculo_id and x.eliminado_en is null and x.estado <> 'invalida' and not x.privada;
    if v_anterior is not null then
      perform public._aprobada_poner(k.vehiculo_id, v_anterior);
    end if;
  end if;

  -- 6. El comprobante vigente (comprobantes_un_vigente_por_cotizacion), tomado: se anula con el mismo motivo. Uno ya anulado no se toca.
  select cp.id, cp.serie, cp.numero into v_comp_id, v_comp_serie, v_comp_numero
    from public.comprobantes cp where cp.cotizacion_id = k.id and cp.anulado_en is null for no key update;
  if v_comp_id is not null then
    perform public._comprobante_anular_nucleo(v_comp_id, v_motivo);
    v_comprobante := jsonb_build_object('id', v_comp_id, 'serie', v_comp_serie, 'numero', v_comp_numero);
  end if;

  -- 7. La clase, al final: su revisión lleva lo que se hizo (`detalle`). Después, la actividad y la anotación. Sin los conteos ni la clase del lead: se cuentan
  --    con lo que ve quien quita y la revisión la lee quien vea la cotización (delatarían privadas ajenas o un lead que no ve). Van sólo en lo que devuelve.
  v_detalle := jsonb_build_object('accion', 'final_quitada', 'motivo', v_motivo, 'comprobante_anulado', v_comprobante, 'sin_anotacion', v_sin_anotacion);
  perform set_config('importadora.revision_detalle', v_detalle::text, true);
  update public.cotizaciones x set clase = 'preventa' where x.id = k.id returning x.actualizado_en into v_version;
  perform set_config('importadora.revision_detalle', '', true);
  perform public.registrar_actividad('cotizacion.final_quitada', 'cotizaciones', k.id::text, null,
    (v_detalle - 'accion') || jsonb_build_object('vehiculo', k.vehiculo_id));
  delete from public.cotizaciones_final_anotaciones n where n.cotizacion_id = k.id;

  return jsonb_build_object('restauradas', v_restauradas, 'no_restauradas', v_no_restauradas, 'comprobante_anulado', v_comprobante,
                            'lead_clase', v_lead_clase, 'sin_anotacion', v_sin_anotacion, 'actualizado_en', v_version);
end;
$$;

revoke all on function public.cotizacion_quitar_final(uuid, timestamptz, text) from public, anon;
grant execute on function public.cotizacion_quitar_final(uuid, timestamptz, text) to authenticated, service_role;
comment on function public.cotizacion_quitar_final(uuid, timestamptz, text) is 'Quita la final (glosario: «Quitar la final»): mira sin candado (ver, si no 42501; cotizaciones.final.gestionar del origen, 42501 «No tienes permiso para quitar la final.»; el lead en la cartera con leads.editar, 42501; motivo de 1 a 500, 22023 hint motivo; que sea la final, 22023 hint no_es_final; la versión, _exigir_version); toma los leads (el suyo no key update, los del lote key share) → el vehículo → la final y su hermana viva → y, con todo tomado, vuelve a mirar y la versión (PT409 por _conflicto_de_edicion). Con su anotación: restaura el lote (_papelera_restaurar_cotizaciones), el lead a su tipo anterior (si marcar lo pasó a cliente, sigue cliente y no tiene otra final viva), la aprobada anterior (viva, del vehículo, no inválida y pública) y anula el comprobante vigente con el mismo motivo; baja la clase con su revisión (detalle) y la actividad cotizacion.final_quitada, y borra la anotación. No deshace el vínculo vehículo→lead ni la marca privada. Devuelve {restauradas, no_restauradas, comprobante_anulado: {id, serie, numero} | null, lead_clase, sin_anotacion, actualizado_en}. docs/COTIZADOR.md › «Quitar la final».';

-- Las finales de antes de la anotación: una anotación parcial (con_anotacion = false) para cada final viva sin ella, con sólo el lote si se identifica con certeza:
-- el único lote de cotizaciones creado en el mismo instante y por la misma persona que la última actividad cotizacion.final de esa cotización (actividad_tabla_id_idx),
-- con su cantidad igual a las preventas que esa actividad dice que mandó, y cuyas cotizaciones aún en él son todas de su vehículo. Devuelve cuántas anotó.
create or replace function public._final_anotaciones_rellenar()
returns integer
language plpgsql security definer
set search_path = ''
as $$
declare r record; v_en timestamptz; v_actor uuid; v_despues jsonb; v_lotes uuid[]; v_lote uuid; n integer := 0;
begin
  for r in
    select k.id, k.vehiculo_id from public.cotizaciones k
     where k.clase = 'final' and k.eliminado_en is null
       and not exists (select 1 from public.cotizaciones_final_anotaciones a where a.cotizacion_id = k.id)
     order by k.id
  loop
    v_lote := null;
    select a.creado_en, a.actor_id, a.despues into v_en, v_actor, v_despues from public.actividad a
     where a.tabla = 'cotizaciones' and a.registro_id = r.id::text and a.accion = 'cotizacion.final' order by a.id desc limit 1;
    if v_en is not null then
      v_lotes := array(select l.id from public.lotes_papelera l
                        where l.tipo = 'cotizaciones' and l.creado_en = v_en and l.creado_por is not distinct from v_actor
                          and (l.resumen ->> 'cantidad') is not distinct from (v_despues ->> 'preventas_a_papelera')
                          and not exists (select 1 from public.cotizaciones x where x.lote_papelera_id = l.id and x.vehiculo_id is distinct from r.vehiculo_id)
                        limit 2);
      if cardinality(v_lotes) = 1 then
        v_lote := v_lotes[1];
      end if;
    end if;
    insert into public.cotizaciones_final_anotaciones (cotizacion_id, con_anotacion, lote_papelera_id) values (r.id, false, v_lote);
    n := n + 1;
  end loop;
  return n;
end;
$$;

revoke all on function public._final_anotaciones_rellenar() from public, anon, authenticated;
grant execute on function public._final_anotaciones_rellenar() to service_role;
comment on function public._final_anotaciones_rellenar() is 'Anota las finales vivas sin anotación (marcadas antes de que existiera): con_anotacion = false y sólo el lote, si se identifica con certeza (el único lote de cotizaciones con el creado_en y el creado_por de su última actividad cotizacion.final, la misma cantidad que esa actividad dice y todas sus cotizaciones aún en él de su vehículo). Devuelve cuántas anotó. La llama la migración que crea la anotación; las pruebas, para ver qué hace. De nadie.';

do $$
declare n integer;
begin
  n := public._final_anotaciones_rellenar();
  raise notice 'Finales anotadas sin anotación: % (con su lote: %)', n,
    (select count(*) from public.cotizaciones_final_anotaciones a where not a.con_anotacion and a.lote_papelera_id is not null);
end $$;
