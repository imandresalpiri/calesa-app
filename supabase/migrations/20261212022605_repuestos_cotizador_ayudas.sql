-- La ayuda al cotizar repuestos: tablas de referencia de la empresa (pieza → monto o rango, por moneda) que se ven junto a la hoja de una cotización
-- con los tramos y las cajas de su snapshot. Es referencia, no cálculo: no entra en el snapshot ni en la fórmula. Se leen con `repuestos.cotizar` o
-- `repuestos.configurar` y se escriben sólo por RPC con `repuestos.configurar` y versión (`actualizado_en`, PT409). Topes: 20 tablas (contando las
-- desactivadas: no se borran, se renombran y se reusan) y 100 filas por tabla; los mismos que `entities/cotizador/ayuda.ts`.

create table public.repuestos_cotizador_ayudas (
  id uuid primary key default gen_random_uuid(),
  moneda character(3) not null references public.monedas (codigo),
  titulo text not null check (char_length(btrim(titulo)) between 1 and 80),
  orden smallint not null default 0,
  activa boolean not null default true,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
comment on table public.repuestos_cotizador_ayudas is
  'Tablas de ayuda al cotizar repuestos (referencia de la empresa, por moneda). Se escriben sólo por repuestos_cotizador_ayuda_guardar y _mover; no entran en el snapshot ni en la fórmula.';

-- El título no se repite en una moneda; también sostiene la FK de `moneda`.
create unique index repuestos_cotizador_ayudas_titulo_key on public.repuestos_cotizador_ayudas (moneda, lower(btrim(titulo)));
-- Configuración (todas, en su orden) y la vecina de «Subir» y «Bajar».
create index repuestos_cotizador_ayudas_orden_idx on public.repuestos_cotizador_ayudas (orden, id);
-- El panel de la hoja: las activas de la moneda de la cotización, en su orden.
create index repuestos_cotizador_ayudas_moneda_idx on public.repuestos_cotizador_ayudas (moneda, orden, id) where activa;
create trigger trg_actualizado_en before update on public.repuestos_cotizador_ayudas
  for each row execute function public.set_actualizado_en();

create table public.repuestos_cotizador_ayudas_filas (
  id uuid primary key default gen_random_uuid(),
  ayuda_id uuid not null references public.repuestos_cotizador_ayudas (id) on delete cascade,
  orden smallint not null,
  texto text not null check (char_length(btrim(texto)) between 1 and 120),
  monto numeric(18,2) not null check (monto >= 0),
  hasta numeric(18,2),
  constraint repuestos_cotizador_ayudas_filas_hasta_check check (hasta is null or hasta > monto)
);
comment on table public.repuestos_cotizador_ayudas_filas is
  'Filas de una tabla de ayuda al cotizar repuestos: texto y monto, o un rango si lleva «hasta». Las reemplaza entera repuestos_cotizador_ayuda_guardar.';
-- La FK y las filas embebidas en su orden.
create unique index repuestos_cotizador_ayudas_filas_orden_key on public.repuestos_cotizador_ayudas_filas (ayuda_id, orden);

-- Sólo se leen: la escritura es de las RPC de abajo (`security definer`), así que no hay grant ni policy de escritura.
alter table public.repuestos_cotizador_ayudas enable row level security;
alter table public.repuestos_cotizador_ayudas_filas enable row level security;
revoke all on table public.repuestos_cotizador_ayudas from anon, authenticated;
revoke all on table public.repuestos_cotizador_ayudas_filas from anon, authenticated;
grant select on table public.repuestos_cotizador_ayudas to authenticated;
grant select on table public.repuestos_cotizador_ayudas_filas to authenticated;
grant all on table public.repuestos_cotizador_ayudas to service_role;
grant all on table public.repuestos_cotizador_ayudas_filas to service_role;

create policy "repuestos_cotizador_ayudas: leer" on public.repuestos_cotizador_ayudas for select to authenticated
  using ((select public.tiene_permiso('repuestos.cotizar')) or (select public.tiene_permiso('repuestos.configurar')));
create policy "repuestos_cotizador_ayudas_filas: leer" on public.repuestos_cotizador_ayudas_filas for select to authenticated
  using ((select public.tiene_permiso('repuestos.cotizar')) or (select public.tiene_permiso('repuestos.configurar')));

-- La tabla con sus filas, como la devuelve la RPC de guardar (corre dentro de ella; nadie más la llama).
create function public._repuestos_cotizador_ayuda_json(p_id uuid) returns jsonb
  language sql stable
  set search_path = ''
as $$
  select jsonb_build_object(
           'id', a.id, 'moneda', btrim(a.moneda), 'titulo', a.titulo, 'orden', a.orden, 'activa', a.activa, 'actualizado_en', a.actualizado_en,
           'filas', coalesce((select jsonb_agg(jsonb_build_object('texto', f.texto, 'monto', f.monto::text, 'hasta', f.hasta::text, 'orden', f.orden)
                                                order by f.orden)
                                from public.repuestos_cotizador_ayudas_filas f where f.ayuda_id = a.id), '[]'::jsonb))
    from public.repuestos_cotizador_ayudas a
   where a.id = p_id;
$$;
revoke all on function public._repuestos_cotizador_ayuda_json(uuid) from public, anon, authenticated;
grant execute on function public._repuestos_cotizador_ayuda_json(uuid) to service_role;

-- Crea (con la versión esperada nula, con el id del navegador: si ya existe, PT409; nunca pisa) o edita una tabla de ayuda y reemplaza sus filas en
-- la misma transacción. La moneda se elige al crear y no cambia. Cada error de validación lleva en `hint` el campo (`titulo`, `moneda`, `filas`,
-- `filas.<i>.texto|monto|hasta`, con `i` desde 0 como en la lista que llegó).
create function public.repuestos_cotizador_ayuda_guardar(
  p_id uuid, p_moneda text, p_titulo text, p_activa boolean, p_filas jsonb, p_actualizado_en_esperado timestamptz
) returns jsonb
  language plpgsql security definer
  set search_path = ''
as $$
declare
  a public.repuestos_cotizador_ayudas;
  v_titulo text := btrim(coalesce(p_titulo, ''));
  v_moneda text := upper(btrim(coalesce(p_moneda, '')));
  v_crear boolean := p_actualizado_en_esperado is null;
  v_n integer;
  v_fila jsonb;
  v_texto text;
  v_monto numeric;
  v_hasta numeric;
  v_textos text[] := array[]::text[];
  v_montos numeric[] := array[]::numeric[];
  v_hastas numeric[] := array[]::numeric[];
  v_restriccion text;
begin
  perform public.assert_activo();
  if not public.tiene_permiso('repuestos.configurar') then
    raise exception 'No tienes permiso para configurar el cotizador de repuestos.' using errcode = '42501';
  end if;
  if p_id is null then
    raise exception 'Falta el id de la tabla de ayuda.' using errcode = '22023', hint = 'id';
  end if;
  if char_length(v_titulo) not between 1 and 80 then
    raise exception 'El título va de 1 a 80 caracteres.' using errcode = '22023', hint = 'titulo';
  end if;
  if p_activa is null then
    raise exception 'Falta decir si la tabla de ayuda está activa.' using errcode = '22023', hint = 'activa';
  end if;
  if p_filas is null or jsonb_typeof(p_filas) <> 'array' then
    raise exception 'Las filas van como una lista.' using errcode = '22023', hint = 'filas';
  end if;
  v_n := jsonb_array_length(p_filas);
  if v_n > 100 then
    raise exception 'Una tabla de ayuda lleva como mucho 100 filas.' using errcode = '22023', hint = 'filas';
  end if;

  for i in 0 .. v_n - 1 loop
    v_fila := p_filas -> i;
    if jsonb_typeof(v_fila) is distinct from 'object' then
      raise exception 'Fila %: no tiene la forma de una fila.', i + 1 using errcode = '22023', hint = format('filas.%s.texto', i);
    end if;
    v_texto := btrim(case when jsonb_typeof(v_fila -> 'texto') = 'string' then v_fila ->> 'texto' else '' end);
    if char_length(v_texto) not between 1 and 120 then
      raise exception 'Fila %: el texto va de 1 a 120 caracteres.', i + 1 using errcode = '22023', hint = format('filas.%s.texto', i);
    end if;
    begin
      v_monto := case when jsonb_typeof(v_fila -> 'monto') in ('string', 'number') then (v_fila ->> 'monto')::numeric end;
    exception when invalid_text_representation then
      v_monto := null;
    end;
    if v_monto is null or v_monto = 'NaN'::numeric or v_monto < 0 or v_monto <> round(v_monto, 2) or v_monto > 999999999999.99 then
      raise exception 'Fila %: el monto es un número cero o mayor, con hasta 2 decimales.', i + 1
        using errcode = '22023', hint = format('filas.%s.monto', i);
    end if;
    v_hasta := null;
    if coalesce(jsonb_typeof(v_fila -> 'hasta'), 'null') <> 'null' then
      begin
        v_hasta := case when jsonb_typeof(v_fila -> 'hasta') in ('string', 'number') then (v_fila ->> 'hasta')::numeric end;
      exception when invalid_text_representation then
        v_hasta := null;
      end;
      if v_hasta is null or v_hasta = 'NaN'::numeric or v_hasta <> round(v_hasta, 2) or v_hasta > 999999999999.99 then
        raise exception 'Fila %: "Hasta" es un número con hasta 2 decimales.', i + 1 using errcode = '22023', hint = format('filas.%s.hasta', i);
      end if;
      if v_hasta <= v_monto then
        raise exception 'Fila %: "Hasta" tiene que ser mayor que el monto.', i + 1 using errcode = '22023', hint = format('filas.%s.hasta', i);
      end if;
    end if;
    v_textos := v_textos || v_texto;
    v_montos := v_montos || v_monto;
    v_hastas := v_hastas || v_hasta;
  end loop;

  if v_crear then
    -- Crear y mover se serializan: el tope de 20 y el orden nuevo se cuentan sin carrera.
    perform pg_advisory_xact_lock(hashtext('repuestos_cotizador_ayudas'));
    if exists (select 1 from public.repuestos_cotizador_ayudas x where x.id = p_id) then
      raise exception 'Esa tabla de ayuda ya se creó. Recarga para verla.' using errcode = 'PT409';
    end if;
    if not exists (select 1 from public.monedas m where m.codigo = v_moneda and m.activa) then
      raise exception 'Elige una moneda activa.' using errcode = '22023', hint = 'moneda';
    end if;
    if (select count(*) from (select 1 from public.repuestos_cotizador_ayudas x limit 20) t) >= 20 then
      raise exception 'Ya hay 20 tablas de ayuda: renombra y reusa una desactivada.' using errcode = '23514', hint = 'titulo';
    end if;
  else
    select * into a from public.repuestos_cotizador_ayudas x where x.id = p_id for update;
    if a.id is null then
      raise exception 'Esa tabla de ayuda ya no está. Recarga.' using errcode = 'PT409';
    end if;
    perform public._exigir_version(a.actualizado_en, p_actualizado_en_esperado,
                                   'Otra persona cambió esta tabla de ayuda. Recarga para ver lo nuevo.');
    if v_moneda <> '' and v_moneda <> btrim(a.moneda) then
      raise exception 'La moneda de una tabla de ayuda no cambia.' using errcode = '22023', hint = 'moneda';
    end if;
    v_moneda := btrim(a.moneda);
  end if;

  if exists (select 1 from public.repuestos_cotizador_ayudas x
              where x.moneda = v_moneda and lower(btrim(x.titulo)) = lower(v_titulo) and x.id <> p_id) then
    raise exception 'Ya hay una tabla de ayuda con ese título.' using errcode = '23505', hint = 'titulo';
  end if;

  begin
    if v_crear then
      insert into public.repuestos_cotizador_ayudas (id, moneda, titulo, orden, activa)
      values (p_id, v_moneda, v_titulo,
              (select coalesce(max(x.orden) + 1, 0) from public.repuestos_cotizador_ayudas x), p_activa);
    else
      update public.repuestos_cotizador_ayudas x set titulo = v_titulo, activa = p_activa where x.id = p_id;
      delete from public.repuestos_cotizador_ayudas_filas f where f.ayuda_id = p_id;
    end if;
  exception when unique_violation then
    get stacked diagnostics v_restriccion = constraint_name;
    if v_restriccion = 'repuestos_cotizador_ayudas_titulo_key' then
      raise exception 'Ya hay una tabla de ayuda con ese título.' using errcode = '23505', hint = 'titulo';
    end if;
    raise exception 'Esa tabla de ayuda ya se creó. Recarga para verla.' using errcode = 'PT409';
  end;

  insert into public.repuestos_cotizador_ayudas_filas (ayuda_id, orden, texto, monto, hasta)
  select p_id, (o - 1)::smallint, t, m, h
    from unnest(v_textos, v_montos, v_hastas) with ordinality as u (t, m, h, o);

  return public._repuestos_cotizador_ayuda_json(p_id);
end;
$$;
revoke all on function public.repuestos_cotizador_ayuda_guardar(uuid, text, text, boolean, jsonb, timestamptz) from public, anon;
grant execute on function public.repuestos_cotizador_ayuda_guardar(uuid, text, text, boolean, jsonb, timestamptz) to authenticated, service_role;

-- «Subir» y «Bajar» una tabla de ayuda: intercambia su `orden` con el de la vecina por `(orden, id)`. Se serializa con crear.
create function public.repuestos_cotizador_ayuda_mover(p_id uuid, p_hacia text, p_actualizado_en_esperado timestamptz) returns void
  language plpgsql security definer
  set search_path = ''
as $$
declare
  a public.repuestos_cotizador_ayudas;
  v public.repuestos_cotizador_ayudas;
  v_arriba boolean := p_hacia = 'arriba';
  v_orden smallint;
begin
  perform public.assert_activo();
  if not public.tiene_permiso('repuestos.configurar') then
    raise exception 'No tienes permiso para configurar el cotizador de repuestos.' using errcode = '42501';
  end if;
  if p_hacia is null or p_hacia not in ('arriba', 'abajo') then
    raise exception 'Una tabla de ayuda se mueve «arriba» o «abajo».' using errcode = '22023', hint = 'hacia';
  end if;
  perform pg_advisory_xact_lock(hashtext('repuestos_cotizador_ayudas'));
  select * into a from public.repuestos_cotizador_ayudas x where x.id = p_id for update;
  if a.id is null then
    raise exception 'Esa tabla de ayuda ya no está. Recarga.' using errcode = 'PT409';
  end if;
  perform public._exigir_version(a.actualizado_en, p_actualizado_en_esperado,
                                 'Otra persona cambió esta tabla de ayuda. Recarga para ver lo nuevo.');
  if v_arriba then
    select * into v from public.repuestos_cotizador_ayudas x
     where (x.orden, x.id) < (a.orden, a.id) order by x.orden desc, x.id desc limit 1 for update;
  else
    select * into v from public.repuestos_cotizador_ayudas x
     where (x.orden, x.id) > (a.orden, a.id) order by x.orden, x.id limit 1 for update;
  end if;
  if v.id is null then
    raise exception '%', case when v_arriba then 'Ya es la primera.' else 'Ya es la última.' end using errcode = '22023', hint = 'hacia';
  end if;
  -- Con el mismo orden (filas sembradas a mano), la que se mueve pasa un paso más allá de la vecina.
  v_orden := case when v.orden <> a.orden then v.orden when v_arriba then v.orden - 1 else v.orden + 1 end;
  update public.repuestos_cotizador_ayudas x set orden = v_orden where x.id = a.id;
  if v.orden <> a.orden then
    update public.repuestos_cotizador_ayudas x set orden = a.orden where x.id = v.id;
  end if;
end;
$$;
revoke all on function public.repuestos_cotizador_ayuda_mover(uuid, text, timestamptz) from public, anon;
grant execute on function public.repuestos_cotizador_ayuda_mover(uuid, text, timestamptz) to authenticated, service_role;

-- El catálogo de permisos nombra dónde se aplican (el mismo texto va en `supabase/seed.sql`, que lo pisa).
update public.permisos
   set aplicado_en = 'policy repuestos_cotizaciones, repuestos_cotizacion_crear, repuestos_cotizacion_guardar, repuestos_cotizacion_aceptar, repuestos_cotizacion_anular, policy repuestos_cotizador_ayudas'
 where clave = 'repuestos.cotizar';
update public.permisos
   set aplicado_en = 'puede_configurar_flujo, policy repuestos_catalogos, policy repuestos_cotizador_config, policy repuestos_tramos_logistica, policy repuestos_cajas, policy repuestos_cotizador_ayudas, repuestos_cotizador_ayuda_guardar, repuestos_cotizador_ayuda_mover'
 where clave = 'repuestos.configurar';
