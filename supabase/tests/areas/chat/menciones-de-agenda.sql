-- Menciones del chat de un recordatorio, un evento, una tarea o un proyecto de repuestos: guardarlas, la RLS de lo mencionado, «ya no existe» sin
-- filtrar existencia, la copia de las policies en `_chat_mencion_visible` y el selector `chat_menciones_buscar`.
-- No depende de otro archivo (`SOLO=areas/chat/menciones-de-agenda.sql`). Cada bloque abre su transacción y la revierte. Prefijo `chma_`.

-- Una persona activa con un rol propio y estas concesiones (alcance «todos»). La primera cuenta de una base vacía queda dueña: se la lleva una aparte.
create or replace function pg_temp.chma_persona(p_concesiones text[] default '{}') returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid; c text;
begin
  if not exists (select 1 from public.perfiles) then
    insert into auth.users (id, email, raw_app_meta_data) values (gen_random_uuid(), 'chma_duena-' || v_id || '@ejemplo.com', '{"invitado": true}');
  end if;
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  insert into public.roles (clave, nombre) values ('chma_' || substr(v_id::text, 1, 8), 'CHMA ' || substr(v_id::text, 1, 8)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  foreach c in array p_concesiones loop
    insert into public.roles_permisos (rol_id, permiso_clave, alcance) values (v_rol, c, 'todos');
  end loop;
  return v_id;
end $f$;

-- Corre un SQL como esa persona (authenticated) y devuelve su resultado, o {error, mensaje, hint} si falla.
create or replace function pg_temp.chma_corre(p_quien uuid, p_sql text) returns jsonb language plpgsql as $f$
declare v jsonb; v_e text; v_m text; v_h text;
begin
  perform set_config('request.jwt.claim.sub', p_quien::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  set local role authenticated;
  begin
    execute p_sql into v;
  exception when others then
    get stacked diagnostics v_m = message_text, v_h = pg_exception_hint;
    v_e := sqlstate;
    reset role;
    perform set_config('request.jwt.claim.sub', '', true);
    return jsonb_build_object('error', v_e, 'mensaje', v_m, 'hint', nullif(v_h, ''));
  end;
  reset role;
  perform set_config('request.jwt.claim.sub', '', true);
  return coalesce(v, 'null'::jsonb);
end $f$;

-- Una conversación de grupo armada como dueño de la tabla.
create or replace function pg_temp.chma_conversacion(p_miembros uuid[]) returns uuid language plpgsql as $f$
declare v uuid; u uuid;
begin
  insert into public.conversaciones (tipo, nombre, creado_por) values ('grupo', 'CHMA grupo', p_miembros[1]) returning id into v;
  foreach u in array p_miembros loop insert into public.conversaciones_miembros (conversacion_id, usuario_id) values (v, u); end loop;
  return v;
end $f$;

-- Enviar como esa persona un cuerpo con esas menciones.
create or replace function pg_temp.chma_enviar(p_quien uuid, p_conv uuid, p_cuerpo text, p_menciones jsonb default '[]') returns jsonb language sql as $f$
  select pg_temp.chma_corre(p_quien, format('select public.mensaje_enviar(%L, %L, %L, %L)', gen_random_uuid(), p_conv, p_cuerpo, p_menciones));
$f$;

-- El cuerpo y las menciones de una sola referencia.
create or replace function pg_temp.chma_mencion(p_tipo text, p_id uuid) returns jsonb language sql as $f$
  select jsonb_build_array(jsonb_build_object('tipo', p_tipo, 'id', p_id));
$f$;

-- Cuántas filas de esa tabla ve esa persona por ese id.
create or replace function pg_temp.chma_ve(p_quien uuid, p_tabla text, p_id uuid) returns integer language sql as $f$
  select (pg_temp.chma_corre(p_quien, format('select to_jsonb(count(*)) from public.%I where id = %L', p_tabla, p_id)))::text::integer;
$f$;

-- Lo que el selector le devuelve a esa persona: [{clase, id, titulo, numero, detalle}].
create or replace function pg_temp.chma_buscar(p_quien uuid, p_texto text, p_tamano integer default 5) returns jsonb language sql as $f$
  select pg_temp.chma_corre(p_quien, format(
    'select coalesce(jsonb_agg(jsonb_build_object(''clase'', b.clase, ''id'', b.id, ''titulo'', b.titulo, ''numero'', b.numero, ''detalle'', b.detalle)), ''[]'') from public.chat_menciones_buscar(%L, %s) b',
    p_texto, p_tamano));
$f$;

create or replace function pg_temp.chma_encontro(p_resultado jsonb, p_id uuid) returns boolean language sql as $f$
  select exists (select 1 from jsonb_array_elements(p_resultado) x where (x ->> 'id')::uuid = p_id);
$f$;

-- El terreno: A (dueña del recordatorio y del evento privado, `repuestos.ver` y `leads.ver`), B (sin `repuestos.ver`), C (`agenda.ver_todo`), D (miembro
-- de la conversación donde nació una tarea). Todos en `conv`; `conv_t` sólo A y D. Se guarda en una tabla temporal para cada bloque.
create or replace function pg_temp.chma_terreno() returns void language plpgsql as $f$
declare a uuid := pg_temp.chma_persona(array['chat.participar', 'repuestos.ver', 'leads.ver']);
  b uuid := pg_temp.chma_persona(array['chat.participar', 'agenda.tareas.recibir']);
  c uuid := pg_temp.chma_persona(array['chat.participar', 'agenda.ver_todo']);
  d uuid := pg_temp.chma_persona(array['chat.participar']);
  conv uuid; conv_t uuid; v_lead uuid; v_rec uuid; v_ev_priv uuid; v_ev_pub uuid; v_ev_sel uuid; v_tarea uuid; v_tarea_b uuid; v_tarea_conv uuid; v_proy uuid;
begin
  conv := pg_temp.chma_conversacion(array[a, b, c, d]);
  conv_t := pg_temp.chma_conversacion(array[a, d]);
  insert into public.leads (nombre, telefono_principal, creado_por)
  values ('CHMA Zoila Quintanilla', '59' || lpad((('x' || substr(md5(gen_random_uuid()::text), 1, 7))::bit(28)::int % 100000000)::text, 8, '0'), a)
  returning id into v_lead;
  insert into public.recordatorios (usuario_id, lead_id, titulo, recordar_en) values (a, v_lead, 'CHMA llamar zafiro', '2026-11-30 15:00+00') returning id into v_rec;
  insert into public.eventos (titulo, inicia_en, visibilidad, creado_por) values ('CHMA evento rubi', '2026-12-01 15:00+00', 'privado', a) returning id into v_ev_priv;
  insert into public.eventos (titulo, inicia_en, visibilidad, creado_por) values ('CHMA evento ambar', '2026-12-02 15:00+00', 'publico', c) returning id into v_ev_pub;
  insert into public.eventos (titulo, inicia_en, visibilidad, creado_por) values ('CHMA evento jade', '2026-12-03 15:00+00', 'seleccionados', a) returning id into v_ev_sel;
  insert into public.eventos_destinatarios (evento_id, usuario_id) values (v_ev_sel, b);
  insert into public.tareas (titulo, creado_por, responsable_id) values ('CHMA tarea onix', a, a) returning id into v_tarea;
  insert into public.tareas (titulo, creado_por, responsable_id) values ('CHMA tarea perla', a, b) returning id into v_tarea_b;
  insert into public.tareas (titulo, creado_por, responsable_id, conversacion_id) values ('CHMA tarea coral', a, a, conv_t) returning id into v_tarea_conv;
  insert into public.repuestos_proyectos (vehiculo_etiqueta, vin, cliente_nombre) values ('CHMA Hilux granate', 'CHMAVIN0001', 'CHMA Teodora Quiroga') returning id into v_proy;
  create temp table chma_t on commit drop as
    select a, b, c, d, conv, conv_t, v_lead as lead, v_rec as rec, v_ev_priv as ev_priv, v_ev_pub as ev_pub, v_ev_sel as ev_sel,
           v_tarea as tarea, v_tarea_b as tarea_b, v_tarea_conv as tarea_conv, v_proy as proy;
end $f$;

-- @test chat: el check de mensajes_menciones admite los cuatro tipos nuevos y quedan sus índices (M0)
begin;
do $$
declare v text := pg_get_constraintdef((select oid from pg_constraint where conname = 'mensajes_menciones_tipo_check'));
  t text;
begin
  foreach t in array array['usuario', 'vehiculo', 'lead', 'cotizacion', 'recordatorio', 'evento', 'tarea', 'proyecto_repuestos'] loop
    if position(quote_literal(t) in v) = 0 then raise exception 'el check no admite %: %', t, v; end if;
  end loop;
  if not (select convalidated from pg_constraint where conname = 'mensajes_menciones_tipo_check') then raise exception 'el check quedó sin validar'; end if;
  if pg_get_indexdef('public.recordatorios_usuario_vivos_idx'::regclass) not like '%(usuario_id, recordar_en DESC, id DESC) WHERE (eliminado_en IS NULL)%' then
    raise exception 'recordatorios_usuario_vivos_idx no es el esperado: %', pg_get_indexdef('public.recordatorios_usuario_vivos_idx'::regclass);
  end if;
  if pg_get_indexdef('public.tareas_creado_idx'::regclass) not like '%(creado_en DESC, id DESC) WHERE (eliminado_en IS NULL)%' then
    raise exception 'tareas_creado_idx no es el esperado: %', pg_get_indexdef('public.tareas_creado_idx'::regclass);
  end if;
end $$;
rollback;

-- @test chat: A menciona su recordatorio, un evento, una tarea y un proyecto: quedan cuatro filas de esos tipos; editar las reemplaza (M1)
begin;
select pg_temp.chma_terreno();
do $$
declare t record; r jsonb; m uuid := gen_random_uuid(); v_version timestamptz;
begin
  select * into t from chma_t;
  r := pg_temp.chma_corre(t.a, format('select public.mensaje_enviar(%L, %L, %L, %L)', m, t.conv,
    format('mira #[recordatorio:%s] #[evento:%s] #[tarea:%s] #[proyecto_repuestos:%s]', t.rec, t.ev_priv, t.tarea, t.proy),
    jsonb_build_array(jsonb_build_object('tipo', 'recordatorio', 'id', t.rec), jsonb_build_object('tipo', 'evento', 'id', t.ev_priv),
                      jsonb_build_object('tipo', 'tarea', 'id', t.tarea), jsonb_build_object('tipo', 'proyecto_repuestos', 'id', t.proy))));
  if r ->> 'resultado' is distinct from 'enviado' then raise exception 'no envió las cuatro menciones: %', r; end if;
  if (select array_agg(tipo || ':' || referencia_id order by tipo) from public.mensajes_menciones where mensaje_id = m)
     is distinct from array['evento:' || t.ev_priv, 'proyecto_repuestos:' || t.proy, 'recordatorio:' || t.rec, 'tarea:' || t.tarea] then
    raise exception 'las filas de mensajes_menciones no son las cuatro: %', (select array_agg(tipo || ':' || referencia_id) from public.mensajes_menciones where mensaje_id = m);
  end if;
  v_version := (select creado_en from public.mensajes where id = m);
  r := pg_temp.chma_corre(t.a, format('select public.mensaje_editar(%L, %L, %L, %L)', m, v_version,
    format('ahora #[evento:%s] y #[tarea:%s]', t.ev_pub, t.tarea_conv),
    jsonb_build_array(jsonb_build_object('tipo', 'evento', 'id', t.ev_pub), jsonb_build_object('tipo', 'tarea', 'id', t.tarea_conv))));
  if r ->> 'resultado' is distinct from 'editado' then raise exception 'no editó: %', r; end if;
  if (select array_agg(tipo || ':' || referencia_id order by tipo) from public.mensajes_menciones where mensaje_id = m)
     is distinct from array['evento:' || t.ev_pub, 'tarea:' || t.tarea_conv] then
    raise exception 'editar no reemplazó las menciones';
  end if;
  if exists (select 1 from public.notificaciones n where n.referencia_id = m) then raise exception 'mencionar algo de la agenda notificó'; end if;
end $$;
rollback;

-- @test chat: B no menciona lo que no ve (recordatorio de A, evento privado, tarea ajena, proyecto sin repuestos.ver) ni A su recordatorio eliminado: 42501 (M2)
begin;
select pg_temp.chma_terreno();
do $$
declare t record; r jsonb; v_par record;
begin
  select * into t from chma_t;
  for v_par in select * from (values ('recordatorio', t.rec), ('evento', t.ev_priv), ('tarea', t.tarea), ('proyecto_repuestos', t.proy)) x(tipo, id) loop
    r := pg_temp.chma_enviar(t.b, t.conv, format('mira #[%s:%s]', v_par.tipo, v_par.id), pg_temp.chma_mencion(v_par.tipo, v_par.id));
    if r ->> 'error' is distinct from '42501' or r ->> 'hint' is distinct from 'menciones' then raise exception 'B mencionó % que no ve: %', v_par.tipo, r; end if;
  end loop;
  update public.recordatorios set eliminado_en = now() where id = t.rec;
  r := pg_temp.chma_enviar(t.a, t.conv, format('mira #[recordatorio:%s]', t.rec), pg_temp.chma_mencion('recordatorio', t.rec));
  if r ->> 'error' is distinct from '42501' then raise exception 'A mencionó su recordatorio eliminado: %', r; end if;
  r := pg_temp.chma_enviar(t.a, t.conv, format('mira #[recordatorio:%s]', gen_random_uuid()), '[]');
  if r ->> 'error' is distinct from '22023' then raise exception 'un token sin su mención entró: %', r; end if;
end $$;
rollback;

-- @test chat: un token de una clase nueva sin su mención (o al revés) es 22023 «Cada mención va en el texto.»; un tipo desconocido sigue siendo 22023 (M3)
begin;
select pg_temp.chma_terreno();
do $$
declare t record; r jsonb;
begin
  select * into t from chma_t;
  r := pg_temp.chma_enviar(t.a, t.conv, format('mira #[tarea:%s]', t.tarea), '[]');
  if r ->> 'error' is distinct from '22023' or r ->> 'mensaje' is distinct from 'Cada mención va en el texto.' then raise exception 'un token sin su mención entró: %', r; end if;
  r := pg_temp.chma_enviar(t.a, t.conv, 'mira esto', pg_temp.chma_mencion('proyecto_repuestos', t.proy));
  if r ->> 'error' is distinct from '22023' or r ->> 'mensaje' is distinct from 'Cada mención va en el texto.' then raise exception 'una mención sin su token entró: %', r; end if;
  r := pg_temp.chma_enviar(t.a, t.conv, format('mira #[proyecto:%s]', t.proy), pg_temp.chma_mencion('proyecto', t.proy));
  if r ->> 'error' is distinct from '22023' or r ->> 'mensaje' is distinct from 'Esa mención no es válida.' then raise exception 'un tipo desconocido entró: %', r; end if;
end $$;
rollback;

-- @test chat: B, miembro, lee la fila de la mención pero no lo mencionado: recordatorio, evento privado y proyecto sin repuestos.ver le dan 0 filas (M4)
begin;
select pg_temp.chma_terreno();
do $$
declare t record; r jsonb; m uuid := gen_random_uuid();
begin
  select * into t from chma_t;
  r := pg_temp.chma_corre(t.a, format('select public.mensaje_enviar(%L, %L, %L, %L)', m, t.conv,
    format('#[recordatorio:%s] #[evento:%s] #[proyecto_repuestos:%s]', t.rec, t.ev_priv, t.proy),
    jsonb_build_array(jsonb_build_object('tipo', 'recordatorio', 'id', t.rec), jsonb_build_object('tipo', 'evento', 'id', t.ev_priv),
                      jsonb_build_object('tipo', 'proyecto_repuestos', 'id', t.proy))));
  if r ->> 'resultado' is distinct from 'enviado' then raise exception 'no envió: %', r; end if;
  if pg_temp.chma_corre(t.b, format('select to_jsonb(count(*)) from public.mensajes_menciones where mensaje_id = %L', m)) <> '3' then
    raise exception 'B no lee las filas de la mención';
  end if;
  if pg_temp.chma_ve(t.b, 'recordatorios', t.rec) <> 0 or pg_temp.chma_ve(t.b, 'recordatorios_vista', t.rec) <> 0 then raise exception 'B lee el recordatorio de A'; end if;
  if pg_temp.chma_ve(t.b, 'eventos', t.ev_priv) <> 0 then raise exception 'B lee el evento privado de A'; end if;
  if pg_temp.chma_ve(t.b, 'repuestos_proyectos', t.proy) <> 0 then raise exception 'B lee el proyecto sin repuestos.ver'; end if;
  if pg_temp.chma_ve(t.a, 'recordatorios_vista', t.rec) <> 1 then raise exception 'A no lee su recordatorio'; end if;
end $$;
rollback;

-- @test chat: chat_menciones_eliminadas dice «ya no existe» sólo a quien lo vería vivo; lo vivo y lo inexistente no salen; más de 100 o un lead son 22023 (M5)
begin;
select pg_temp.chma_terreno();
do $$
declare t record; r jsonb; v_pedido jsonb;
begin
  select * into t from chma_t;
  update public.recordatorios set eliminado_en = now() where id = t.rec;
  update public.tareas set eliminado_en = now() where id = t.tarea_conv;
  v_pedido := jsonb_build_array(jsonb_build_object('tipo', 'recordatorio', 'id', t.rec), jsonb_build_object('tipo', 'tarea', 'id', t.tarea_conv),
                                jsonb_build_object('tipo', 'evento', 'id', t.ev_pub), jsonb_build_object('tipo', 'proyecto_repuestos', 'id', gen_random_uuid()));
  r := pg_temp.chma_corre(t.a, format('select coalesce(jsonb_agg(e.tipo || '':'' || e.referencia_id order by e.tipo), ''[]'') from public.chat_menciones_eliminadas(%L) e', v_pedido));
  if r is distinct from jsonb_build_array('recordatorio:' || t.rec, 'tarea:' || t.tarea_conv) then raise exception 'A no recibe lo suyo eliminado: %', r; end if;
  r := pg_temp.chma_corre(t.b, format('select coalesce(jsonb_agg(e.tipo || '':'' || e.referencia_id), ''[]'') from public.chat_menciones_eliminadas(%L) e', v_pedido));
  if r <> '[]'::jsonb then raise exception 'B supo que algo ajeno se eliminó: %', r; end if;
  r := pg_temp.chma_corre(t.d, format('select coalesce(jsonb_agg(e.tipo || '':'' || e.referencia_id), ''[]'') from public.chat_menciones_eliminadas(%L) e', v_pedido));
  if r is distinct from jsonb_build_array('tarea:' || t.tarea_conv) then raise exception 'D, miembro de la conversación de la tarea, no la recibe: %', r; end if;
  r := pg_temp.chma_corre(t.a, format('select public.chat_menciones_eliminadas(%L)',
    (select jsonb_agg(jsonb_build_object('tipo', 'tarea', 'id', gen_random_uuid())) from generate_series(1, 101))));
  if r ->> 'error' is distinct from '22023' or r ->> 'hint' is distinct from 'referencias' then raise exception 'pidió más de 100: %', r; end if;
  r := pg_temp.chma_corre(t.a, format('select public.chat_menciones_eliminadas(%L)', pg_temp.chma_mencion('lead', t.lead)));
  if r ->> 'error' is distinct from '22023' then raise exception 'pidió un lead: %', r; end if;
end $$;
rollback;

-- @test chat: mencionar algo de la agenda o de repuestos sale si y sólo si quien escribe lo lee con su RLS (la copia de _chat_mencion_visible) (M6)
begin;
select pg_temp.chma_terreno();
do $$
declare t record; r jsonb; v_quien uuid; v_obj record; v_ve boolean; v_envio boolean;
begin
  select * into t from chma_t;
  foreach v_quien in array array[t.a, t.b, t.c, t.d] loop
    for v_obj in select * from (values
        ('recordatorio', 'recordatorios', t.rec), ('evento', 'eventos', t.ev_priv), ('evento', 'eventos', t.ev_pub), ('evento', 'eventos', t.ev_sel),
        ('tarea', 'tareas', t.tarea), ('tarea', 'tareas', t.tarea_b), ('tarea', 'tareas', t.tarea_conv), ('proyecto_repuestos', 'repuestos_proyectos', t.proy)) x(tipo, tabla, id) loop
      v_ve := pg_temp.chma_ve(v_quien, v_obj.tabla, v_obj.id) = 1;
      r := pg_temp.chma_enviar(v_quien, t.conv, format('#[%s:%s]', v_obj.tipo, v_obj.id), pg_temp.chma_mencion(v_obj.tipo, v_obj.id));
      v_envio := r ->> 'resultado' = 'enviado';
      if not v_envio and r ->> 'error' is distinct from '42501' then raise exception 'un error inesperado: %', r; end if;
      if v_ve <> v_envio then
        raise exception '% (%): lo ve = %, lo mencionó = % (%)', v_obj.tipo, v_obj.id, v_ve, v_envio, r;
      end if;
    end loop;
  end loop;
  -- Lo que el terreno debe cubrir: cada persona ve algo distinto.
  if pg_temp.chma_ve(t.b, 'eventos', t.ev_sel) <> 1 or pg_temp.chma_ve(t.b, 'tareas', t.tarea_b) <> 1 then raise exception 'B no ve lo suyo'; end if;
  if pg_temp.chma_ve(t.c, 'eventos', t.ev_priv) <> 1 or pg_temp.chma_ve(t.c, 'tareas', t.tarea) <> 1 then raise exception 'C no ve con agenda.ver_todo'; end if;
  if pg_temp.chma_ve(t.d, 'tareas', t.tarea_conv) <> 1 or pg_temp.chma_ve(t.d, 'tareas', t.tarea) <> 0 then raise exception 'D no ve sólo la tarea de su conversación'; end if;
end $$;
rollback;

-- @test chat: chat_menciones_buscar ofrece lo que cada quien ve: recordatorios propios por título o lead, eventos, tareas y proyectos con repuestos.ver (M7)
begin;
select pg_temp.chma_terreno();
do $$
declare t record; r jsonb;
begin
  select * into t from chma_t;
  insert into public.repuestos_proyectos (vehiculo_etiqueta) select 'CHMA otro ' || n from generate_series(1, 30) n;
  -- Recordatorio: A por título y por el nombre del lead (con su nombre en el detalle); B nunca.
  r := pg_temp.chma_buscar(t.a, 'zafiro');
  if not pg_temp.chma_encontro(r, t.rec) then raise exception 'A no encontró su recordatorio por título: %', r; end if;
  r := pg_temp.chma_buscar(t.a, 'Quintanilla');
  if not pg_temp.chma_encontro(r, t.rec) or (select x ->> 'detalle' from jsonb_array_elements(r) x where (x ->> 'id')::uuid = t.rec) is distinct from 'CHMA Zoila Quintanilla' then
    raise exception 'A no encontró su recordatorio por el lead: %', r;
  end if;
  if pg_temp.chma_encontro(pg_temp.chma_buscar(t.b, 'zafiro'), t.rec) then raise exception 'B encontró el recordatorio de A'; end if;
  -- Eventos: B el público y el de destinatarios, no el privado; C (ver_todo) todos.
  r := pg_temp.chma_buscar(t.b, 'CHMA evento');
  if not pg_temp.chma_encontro(r, t.ev_pub) or not pg_temp.chma_encontro(r, t.ev_sel) or pg_temp.chma_encontro(r, t.ev_priv) then raise exception 'B no ve los eventos que debe: %', r; end if;
  r := pg_temp.chma_buscar(t.c, 'CHMA evento');
  if not pg_temp.chma_encontro(r, t.ev_pub) or not pg_temp.chma_encontro(r, t.ev_priv) then raise exception 'C no ve todos los eventos: %', r; end if;
  -- Tareas: la encuentran su responsable y su creadora; D sólo la de su conversación.
  if not pg_temp.chma_encontro(pg_temp.chma_buscar(t.b, 'perla'), t.tarea_b) then raise exception 'la responsable no encontró su tarea'; end if;
  if not pg_temp.chma_encontro(pg_temp.chma_buscar(t.a, 'perla'), t.tarea_b) then raise exception 'la creadora no encontró su tarea'; end if;
  r := pg_temp.chma_buscar(t.d, 'CHMA tarea');
  if not pg_temp.chma_encontro(r, t.tarea_conv) or pg_temp.chma_encontro(r, t.tarea) then raise exception 'D no ve sólo la tarea de su conversación: %', r; end if;
  -- Proyectos: por número exacto y por cliente, VIN o vehículo, sólo con repuestos.ver.
  r := pg_temp.chma_buscar(t.a, '#' || (select numero from public.repuestos_proyectos where id = t.proy));
  if not pg_temp.chma_encontro(r, t.proy) or jsonb_array_length(r) <> 1 then raise exception 'A no encontró el proyecto por número: %', r; end if;
  r := pg_temp.chma_buscar(t.a, 'Quiroga');
  if not pg_temp.chma_encontro(r, t.proy) or (select x ->> 'titulo' from jsonb_array_elements(r) x where (x ->> 'id')::uuid = t.proy) is distinct from 'CHMA Hilux granate' then
    raise exception 'A no encontró el proyecto por cliente: %', r;
  end if;
  if not pg_temp.chma_encontro(pg_temp.chma_buscar(t.a, 'CHMAVIN'), t.proy) then raise exception 'A no encontró el proyecto por VIN'; end if;
  if pg_temp.chma_buscar(t.b, 'Quiroga') <> '[]'::jsonb then raise exception 'B encontró proyectos sin repuestos.ver'; end if;
  -- Bajo el mínimo no sale nada; el tamaño se acota a 20 por clase.
  if pg_temp.chma_buscar(t.a, 'ab') <> '[]'::jsonb then raise exception 'con «ab» salió algo'; end if;
  r := pg_temp.chma_buscar(t.a, 'CHMA otro', 50);
  if jsonb_array_length(r) <> 20 then raise exception 'p_tamano = 50 no se acotó a 20: %', jsonb_array_length(r); end if;
  if jsonb_array_length(pg_temp.chma_buscar(t.a, 'CHMA otro')) <> 5 then raise exception 'el tamaño por defecto no es 5'; end if;
end $$;
rollback;

-- @test chat: las RPC nuevas: el selector es invocador y de authenticated; las eliminadas, definer con search_path vacío; ninguna de anon ni PUBLIC; el ayudante sólo de service_role (M8)
begin;
do $$
declare p oid;
begin
  p := 'public.chat_menciones_buscar(text,integer)'::regprocedure;
  if (select prosecdef from pg_proc where oid = p) then raise exception 'chat_menciones_buscar es definer'; end if;
  if not (select proconfig @> array['search_path=""'] from pg_proc where oid = p) then raise exception 'chat_menciones_buscar sin search_path vacío'; end if;
  p := 'public.chat_menciones_eliminadas(jsonb)'::regprocedure;
  if not (select prosecdef and proconfig @> array['search_path=""'] from pg_proc where oid = p) then raise exception 'chat_menciones_eliminadas no es definer con search_path vacío'; end if;
  foreach p in array array['public.chat_menciones_buscar(text,integer)'::regprocedure, 'public.chat_menciones_eliminadas(jsonb)'::regprocedure] loop
    if not has_function_privilege('authenticated', p, 'execute') then raise exception '% no es de authenticated', p; end if;
    if has_function_privilege('anon', p, 'execute') then raise exception '% es de anon', p; end if;
    if exists (select 1 from pg_proc, aclexplode(proacl) a where oid = p and a.grantee = 0) then raise exception '% es de PUBLIC', p; end if;
  end loop;
  p := 'public._chat_mencion_visible(text,uuid,boolean)'::regprocedure;
  if has_function_privilege('authenticated', p, 'execute') or has_function_privilege('anon', p, 'execute') then raise exception '_chat_mencion_visible es de authenticated o anon'; end if;
end $$;
rollback;
