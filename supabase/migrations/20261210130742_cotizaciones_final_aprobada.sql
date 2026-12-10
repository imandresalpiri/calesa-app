-- La final es la aprobada (glosario: «Cotización aprobada»): con una final viva y no inválida, la aprobada de su vehículo es ésa. Marcarla (y crearla final) la
-- aprueba con su primer resultado congelado, aunque quien marca no tenga `cotizaciones.aprobar`; aprobar otra da 23514 hint `hay_final`; la regla única
-- (`_aprobada_reponer`) la elige primero, y los dos triggers de la aprobada miran también la clase, para que bajarla de final reponga al confirmar. Los datos de
-- hoy se alinean: cada vehículo con su final y otra aprobada (o ninguna) pasa a tener la final. docs/COTIZADOR.md › «La cotización aprobada».

CREATE OR REPLACE FUNCTION "public"."_aprobada_reponer"("p_vehiculo" "uuid") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
  v_viva boolean;
  v_hay boolean;
  v_actual uuid;
  v_final uuid;
  a record;
  c record;
  r record;
begin
  if p_vehiculo is null then
    return;
  end if;
  select exists (select 1 from public.vehiculos v where v.id = p_vehiculo and v.eliminado_en is null) into v_viva;
  if not v_viva then
    delete from public.cotizaciones_aprobadas x where x.vehiculo_id = p_vehiculo;
    return;
  end if;
  -- Activa = con este vehículo, fuera de la papelera, no inválida (la reportada cuenta) y pública.
  select x.cotizacion_id, x.origen_id, x.creado_por, x.lead_id, x.monto, x.moneda into a
    from public.cotizaciones_aprobadas x where x.vehiculo_id = p_vehiculo;
  v_hay := found;
  if v_hay then
    v_actual := a.cotizacion_id;
  end if;
  -- La final es la aprobada: la final activa del vehículo (una final nunca es privada), y si no la hay, la reportada (el índice único de la final sólo cubre la
  -- activa). Por cotizaciones_vehiculo_creado_idx: las de este vehículo.
  select k.id into v_final from public.cotizaciones k
   where k.vehiculo_id = p_vehiculo and k.clase = 'final' and k.eliminado_en is null and k.estado <> 'invalida'
   order by (k.estado = 'activa') desc, k.creado_en, k.id limit 1;
  if v_final is not null and v_actual is distinct from v_final then
    perform public._aprobada_poner(p_vehiculo, v_final);
    return;
  end if;
  if v_hay then
    select k.origen_id, k.creado_por, k.lead_id, k.totales into c
      from public.cotizaciones k
     where k.id = a.cotizacion_id and k.vehiculo_id = p_vehiculo and k.eliminado_en is null and k.estado <> 'invalida' and not k.privada;
    if found then
      -- Se queda; sólo se refrescan el primer resultado y las copias si cambiaron.
      select * into r from public._cotizacion_primer_resultado(c.totales);
      if a.origen_id is distinct from c.origen_id or a.creado_por is distinct from c.creado_por or a.lead_id is distinct from c.lead_id
         or a.monto is distinct from r.monto or a.moneda is distinct from r.moneda then
        update public.cotizaciones_aprobadas x
           set origen_id = c.origen_id, creado_por = c.creado_por, lead_id = c.lead_id, monto = r.monto, moneda = r.moneda, actualizado_en = now()
         where x.vehiculo_id = p_vehiculo;
      end if;
      return;
    end if;
  end if;
  -- La más antigua activa (cotizaciones_vehiculo_creado_idx hacia atrás).
  select k.id into c from public.cotizaciones k
   where k.vehiculo_id = p_vehiculo and k.eliminado_en is null and k.estado <> 'invalida' and not k.privada
   order by k.creado_en, k.id limit 1;
  if found then
    perform public._aprobada_poner(p_vehiculo, c.id);
  else
    delete from public.cotizaciones_aprobadas x where x.vehiculo_id = p_vehiculo;
  end if;
end;
$$;

comment on function public._aprobada_reponer(uuid) is 'La regla única de la aprobada de un vehículo: si tiene una final viva y no inválida (la activa primero), la aprobada es ésa; si no, si apunta a una cotización activa y pública se queda (refresca monto y copias si cambiaron); si no, pasa a la más antigua activa y pública por (creado_en, id); sin activas, o con el vehículo en la papelera o inexistente, no hay fila. Supone el candado de _aprobada_candado(). De nadie.';

CREATE OR REPLACE FUNCTION "public"."_cotizacion_aprobada_anotar"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
  v_ids uuid[] := '{}';
  v_actual text;
  v_activa_old boolean;
  v_activa_new boolean;
begin
  if tg_op = 'INSERT' then
    if new.vehiculo_id is not null and new.eliminado_en is null and new.estado <> 'invalida' and not new.privada then
      v_ids := array[new.vehiculo_id];
    end if;
  elsif tg_op = 'DELETE' then
    if old.vehiculo_id is not null then
      v_ids := array[old.vehiculo_id];
    end if;
  else
    v_activa_old := old.vehiculo_id is not null and old.eliminado_en is null and old.estado <> 'invalida' and not old.privada;
    v_activa_new := new.vehiculo_id is not null and new.eliminado_en is null and new.estado <> 'invalida' and not new.privada;
    if new.vehiculo_id is distinct from old.vehiculo_id then
      v_ids := array_remove(array[old.vehiculo_id, new.vehiculo_id], null);
    elsif v_activa_old is distinct from v_activa_new
          or (v_activa_new and (new.totales is distinct from old.totales or new.lead_id is distinct from old.lead_id
                                or new.creado_por is distinct from old.creado_por or new.origen_id is distinct from old.origen_id
                                or new.clase is distinct from old.clase)) then
      v_ids := array[new.vehiculo_id];
    end if;
  end if;
  if cardinality(v_ids) > 0 then
    v_actual := coalesce(current_setting('importadora.aprobadas_por_reponer', true), '');
    select string_agg(distinct x::text, ',') into v_actual
      from unnest(string_to_array(nullif(v_actual, ''), ',')::uuid[] || v_ids) as x;
    perform set_config('importadora.aprobadas_por_reponer', v_actual, true);
  end if;
  return null;
end;
$$;

-- Los dos triggers de la aprobada, también con `clase`: bajar una final a preventa (quitarle la final) repone la aprobada al confirmar.
drop trigger trg_cotizacion_aprobada_anotar on public.cotizaciones;
create trigger trg_cotizacion_aprobada_anotar
  after insert or delete or update of vehiculo_id, estado, eliminado_en, totales, lead_id, creado_por, origen_id, privada, clase on public.cotizaciones
  for each row execute function public._cotizacion_aprobada_anotar();
drop trigger trg_cotizaciones_aprobadas_al_confirmar on public.cotizaciones;
create constraint trigger trg_cotizaciones_aprobadas_al_confirmar
  after insert or delete or update of vehiculo_id, estado, eliminado_en, totales, lead_id, creado_por, origen_id, privada, clase on public.cotizaciones
  deferrable initially deferred
  for each row execute function public._cotizaciones_aprobadas_al_confirmar();

CREATE OR REPLACE FUNCTION "public"."_final_aplicar"("c" "public"."cotizaciones", "p_tomadas" "uuid"[]) RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare v_ids uuid[]; v_lote uuid; v_n int := 0; v_lead uuid; v_es_cliente boolean; v_tipo uuid; v_a_cliente boolean := false;
begin
  -- 0. (4.26-1, P7 a) Una tomada con un comprobante vigente no se reemplaza: hay que anularlo antes. Quien llama ya tomó esas filas y emitir toma la misma
  --    fila de la cotización, así que no se cuela un comprobante entre esta mirada y los `update`. El texto no dice cuál (su serie y su número): el
  --    inventario del número global de los leads tomaría a esta ayudante, y a quienes la llaman, por una fuente. La pantalla lo muestra en «Comprobantes».
  if exists (select 1 from public.comprobantes cp where cp.cotizacion_id = any (p_tomadas) and cp.cotizacion_id <> c.id and cp.anulado_en is null) then
    raise exception 'La final actual tiene un comprobante vigente: anúlalo antes de marcar otra final.' using errcode = '23514';
  end if;
  -- 1. La final anterior baja a preventa sólo si se tomó en la pasada: por id, nunca por el vehículo (una final que se confirmó después da 23505 en el paso 2).
  update public.cotizaciones x set clase = 'preventa'
   where x.id = any (p_tomadas) and x.id <> c.id and x.clase = 'final' and x.eliminado_en is null;
  -- 2. La cotización, final y pública (una final nunca es privada); una que ya lo es no se toca. La hermana deja de ser privada con ella.
  update public.cotizaciones x set clase = 'final', privada = false where x.id = c.id and (x.clase <> 'final' or x.privada);
  update public.cotizaciones x set privada = false where x.id = c.hermana_id and x.privada;
  -- 2b. La final es la aprobada de su vehículo (con su primer resultado congelado), aunque quien marca no tenga `cotizaciones.aprobar`: gestionar finales alcanza.
  --     El candado de la aprobada va después de los de las cotizaciones (el orden común: lead → vehículo → cotizaciones → aprobada).
  perform public._aprobada_candado(array[c.vehiculo_id]);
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
  select t.clase = 'cliente' into v_es_cliente from public.leads l join public.tipos_lead t on t.id = l.tipo_lead_id where l.id = c.lead_id;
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
end;
$$;

comment on function public._final_aplicar(public.cotizaciones, uuid[]) is 'Los efectos de marcar final, llamado con todo tomado (el lead, el vehículo y las cotizaciones p_tomadas): si otra tomada tiene un comprobante vigente, 23514 (4.26-1); la final anterior tomada baja a preventa, c pasa a final y pública (con su hermana) y es la aprobada de su vehículo (_aprobada_candado y _aprobada_poner, con su primer resultado congelado), las preventas tomadas sin comprobante van a un lote de la papelera de quien llama (con uno anulado bajan y quedan vivas), el vehículo sin lead queda con el de c (con otro lead, 23514), el lead pasa al primer tipo activo de la clase cliente y la actividad. No toma candados de filas y escribe cotizaciones sólo por id. De nadie: lo llama cotizacion_marcar_final (y el 4.25-1b, cotizacion_crear).';

CREATE OR REPLACE FUNCTION "public"."cotizacion_aprobar"("p_cotizacion" "uuid", "p_actualizado_en_esperado" timestamp with time zone, "p_hacerla_publica" boolean DEFAULT false) RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
  c record;
  k record;
  v_ant record;
  v_ver_ant boolean;
  v_anterior jsonb := null;
  v_version timestamptz;
  v_final uuid;
begin
  perform public.assert_activo();
  -- Ver, y el permiso del origen, antes de tomar nada: quien no puede recibe 42501 sin esperar.
  select x.id, x.vehiculo_id, x.origen_id, x.estado, x.hermana_id into c from public.cotizaciones x where x.id = p_cotizacion and x.eliminado_en is null;
  if not found or not public.puede_cotizacion(p_cotizacion, 'cotizaciones.ver') then
    raise exception 'No tienes acceso a esta cotización.' using errcode = '42501';
  end if;
  if not public.tiene_permiso('cotizaciones.aprobar', c.origen_id) then
    raise exception 'No tienes permiso para aprobar cotizaciones de este origen.' using errcode = '42501';
  end if;
  if c.vehiculo_id is null then
    raise exception 'Para aprobarla, asígnale un vehículo.' using errcode = '22023', hint = 'vehiculo';
  end if;
  if c.estado = 'invalida' then
    raise exception 'Una cotización inválida no se aprueba: reactívala primero.' using errcode = '23514';
  end if;
  if p_actualizado_en_esperado is null then
    raise exception 'Falta la versión que tenías en pantalla. Recarga e intenta de nuevo.' using errcode = '22023';
  end if;
  -- Candados en el orden común: vehículo, la cotización y su hermana por id, y al final el de la aprobada.
  perform 1 from public.vehiculos v where v.id = c.vehiculo_id for key share;
  perform 1 from public.cotizaciones x where x.id in (c.id, c.hermana_id) order by x.id for no key update;
  select x.id, x.numero, x.vehiculo_id, x.estado, x.actualizado_en, x.privada, x.hermana_id into k
    from public.cotizaciones x where x.id = p_cotizacion and x.eliminado_en is null;
  if not found or not public.puede_cotizacion(p_cotizacion, 'cotizaciones.ver') then
    raise exception 'No tienes acceso a esta cotización.' using errcode = '42501';
  end if;
  if k.vehiculo_id is distinct from c.vehiculo_id or k.actualizado_en is distinct from p_actualizado_en_esperado then
    perform public._conflicto_de_edicion('cotizaciones', k.id, k.actualizado_en, 'esta cotización');
  end if;
  if k.estado = 'invalida' then
    raise exception 'Una cotización inválida no se aprueba: reactívala primero.' using errcode = '23514';
  end if;
  if k.privada and not coalesce(p_hacerla_publica, false) then
    raise exception 'Al aprobarla deja de ser privada.' using errcode = '22023', hint = 'privada';
  end if;
  perform public._aprobada_candado(array[k.vehiculo_id]);
  -- La final es la aprobada de su vehículo: con una final viva y no inválida, otra no se aprueba. Después del candado de la aprobada (marcar y quitar la final lo
  -- toman), en su propia sentencia: quien esperaba lee lo confirmado. Por cotizaciones_vehiculo_creado_idx.
  select x.id into v_final from public.cotizaciones x
   where x.vehiculo_id = k.vehiculo_id and x.clase = 'final' and x.eliminado_en is null and x.estado <> 'invalida' and x.id <> k.id
   limit 1;
  if v_final is not null then
    raise exception 'La final es la aprobada de este vehículo.' using errcode = '23514', hint = 'hay_final';
  end if;

  select a.cotizacion_id into v_ant from public.cotizaciones_aprobadas a where a.vehiculo_id = k.vehiculo_id;
  if found and v_ant.cotizacion_id = k.id then
    return jsonb_build_object('cotizacion', jsonb_build_object('id', k.id, 'numero', k.numero, 'actualizado_en', k.actualizado_en), 'anterior', null);
  end if;

  -- La aprobada nunca es privada: deja de serlo antes de aprobarla (sube su versión y deja su revisión).
  v_version := k.actualizado_en;
  if k.privada then
    update public.cotizaciones x set privada = false where x.id in (k.id, k.hermana_id) and x.privada;
    select x.actualizado_en into v_version from public.cotizaciones x where x.id = k.id;
  end if;
  perform public._aprobada_poner(k.vehiculo_id, k.id);
  perform public.registrar_actividad('cotizacion.aprobada', 'cotizaciones', k.id::text,
    jsonb_build_object('aprobada', v_ant.cotizacion_id), jsonb_build_object('aprobada', k.id), jsonb_build_object('vehiculo', k.vehiculo_id));

  -- La anterior sólo se nombra si quien llama la ve, puede aprobarla (su origen) y sigue activa: es lo que «Deshacer» necesita.
  if v_ant.cotizacion_id is not null then
    select x.id, x.numero, x.origen_id, x.actualizado_en into c
      from public.cotizaciones x where x.id = v_ant.cotizacion_id and x.eliminado_en is null and x.estado <> 'invalida';
    if found then
      v_ver_ant := public.puede_cotizacion(c.id, 'cotizaciones.ver') and public.tiene_permiso('cotizaciones.aprobar', c.origen_id);
      if v_ver_ant then
        v_anterior := jsonb_build_object('id', c.id, 'numero', c.numero, 'actualizado_en', c.actualizado_en);
      end if;
    end if;
  end if;

  return jsonb_build_object('cotizacion', jsonb_build_object('id', k.id, 'numero', k.numero, 'actualizado_en', v_version), 'anterior', v_anterior);
end;
$$;

comment on function public.cotizacion_aprobar(uuid, timestamptz, boolean) is 'Aprueba una cotización: pasa a ser la aprobada de su vehículo y la anterior deja de serlo (una por vehículo). Pide ver (42501, también si no existe o está en la papelera) y cotizaciones.aprobar de su origen (42501); sin vehículo 22023 (hint vehiculo); inválida 23514; la versión de esa cotización (PT409); una privada sin p_hacerla_publica, 22023 (hint privada). Con una final viva y no inválida en el vehículo, otra no se aprueba: 23514 hint hay_final («La final es la aprobada de este vehículo.»), mirado después del candado de la aprobada; aprobar la propia final no cambia nada. No mueve su versión ni escribe cotizaciones, salvo una privada: con p_hacerla_publica la hace pública con su hermana (la versión sube y queda su revisión). Deja cotizacion.aprobada en la actividad. Candados: vehículo (for key share), la cotización y su hermana por id (for no key update) y el de la aprobada. {cotizacion: {id, numero, actualizado_en}, anterior: {id, numero, actualizado_en} | null} (la anterior sólo si quien llama la ve, la aprueba y sigue activa).';

CREATE OR REPLACE FUNCTION "public"."_cotizaciones_aprobadas_rellenar"() RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare n integer;
begin
  insert into public.cotizaciones_aprobadas (vehiculo_id, cotizacion_id, origen_id, creado_por, lead_id, monto, moneda)
  select distinct on (c.vehiculo_id) c.vehiculo_id, c.id, c.origen_id, c.creado_por, c.lead_id, r.monto, r.moneda
    from public.cotizaciones c
    join public.vehiculos v on v.id = c.vehiculo_id and v.eliminado_en is null
    cross join lateral public._cotizacion_primer_resultado(c.totales) r
   where c.eliminado_en is null and c.estado <> 'invalida' and not c.privada
   order by c.vehiculo_id, (c.clase = 'final') desc, (c.clase = 'final' and c.estado = 'activa') desc, c.creado_en, c.id
  on conflict do nothing;
  get diagnostics n = row_count;
  return n;
end;
$$;

comment on function public._cotizaciones_aprobadas_rellenar() is 'Relleno de cotizaciones_aprobadas con la final viva y no inválida de cada vehículo vivo (la activa primero) o, sin ella, la más antigua activa; no pisa lo que ya hay. La llama la siembra de volumen (que inserta sin triggers).';

-- Alinea la aprobada de los vehículos con su final: cada vehículo vivo con una final viva y no inválida cuya aprobada es otra (o no tiene) pasa a tener la final,
-- en orden de id y con el candado de la aprobada de cada uno. Devuelve cuántos cambió. La llama esta migración; las pruebas, para ver qué hace.
create or replace function public._aprobadas_alinear_con_finales()
returns integer
language plpgsql security definer
set search_path = ''
as $$
declare r record; n integer := 0;
begin
  for r in
    select distinct on (k.vehiculo_id) k.vehiculo_id, k.id
      from public.cotizaciones k
      join public.vehiculos v on v.id = k.vehiculo_id and v.eliminado_en is null
     where k.clase = 'final' and k.eliminado_en is null and k.estado <> 'invalida'
     order by k.vehiculo_id, (k.estado = 'activa') desc, k.creado_en, k.id
  loop
    if not exists (select 1 from public.cotizaciones_aprobadas a where a.vehiculo_id = r.vehiculo_id and a.cotizacion_id = r.id) then
      perform public._aprobada_candado(array[r.vehiculo_id]);
      perform public._aprobada_poner(r.vehiculo_id, r.id);
      n := n + 1;
    end if;
  end loop;
  return n;
end $$;
comment on function public._aprobadas_alinear_con_finales() is 'Alinea la aprobada de cada vehículo vivo con su final viva y no inválida (la activa primero): si la aprobada es otra o falta, pasa a ser la final (_aprobada_candado y _aprobada_poner, en orden de vehículo). Devuelve cuántos vehículos cambió. De nadie: la llama la migración que hizo de la final la aprobada.';
revoke all on function public._aprobadas_alinear_con_finales() from public, anon, authenticated;
grant execute on function public._aprobadas_alinear_con_finales() to service_role;

do $$
declare n integer;
begin
  n := public._aprobadas_alinear_con_finales();
  raise notice 'Aprobadas alineadas con su final: %', n;
end $$;

comment on table public.cotizaciones_aprobadas is 'La cotización aprobada de cada vehículo (una fila por vehículo) con su primer resultado congelado (monto, moneda). Con una final viva y no inválida, es la final. Sólo la escriben cotizacion_aprobar(), _final_aplicar() (marcar y crear una final) y _aprobada_reponer() (al confirmar, por trg_cotizaciones_aprobadas_al_confirmar). origen_id, creado_por y lead_id son copias de la cotización: su policy espeja «cotizaciones: leer», así que la fila y el monto los ve exactamente quien ve esa cotización. La aprobada nunca es privada (aprobarla la hace pública, una privada no se elige al reponer, una final nunca es privada y la aprobada no se hace privada): la regla de la marca no hace falta en su policy.';
comment on function public._aprobada_candado(uuid[]) is 'Serializa la aprobada de cada vehículo (candado de aviso por vehículo, en orden de id y sin repetir). Sólo lo toman quienes tocan cotizaciones_aprobadas: cotizacion_aprobar(), _final_aplicar() (marcar y crear una final), cotizacion_privada_cambiar() y trg_cotizaciones_aprobadas_al_confirmar; siempre después de los candados de filas. De nadie.';
