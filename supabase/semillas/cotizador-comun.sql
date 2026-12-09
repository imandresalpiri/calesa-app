-- Generado por `pnpm semilla:cotizador` (`scripts/semilla-cotizador.mjs`) de la configuración del cotizador de la demo: no se edita a mano.
-- Lo común del cotizador, antes de la fórmula de cada origen: las monedas que nombran sus tipos de cambio, los tipos de cambio (con el por
-- defecto y los de la barra), los colores (`tonos`) y los niveles de la hoja. En una base sin fórmulas, los colores de la migración toman los de
-- la demo (por id) y los que la demo no tiene se quitan; con fórmulas, sólo se suma lo que falta. Un nivel que falta nace con sus permisos
-- (`_nivel_permisos_crear()`, como en `nivel_crear()`); uno que ya está no se toca (`trg_nivel_protegido`).
do $$
declare v_monedas jsonb; v_tipos_cambio jsonb; v_tonos jsonb; v_niveles jsonb; v_nivel record;
  v_sin_formulas boolean := not exists (select 1 from public.formulas);
begin
  v_monedas := $j$[
    {"orden":0,"activa":true,"codigo":"USD","nombre":"Dólar estadounidense","simbolo":"$","decimales":2},
    {"orden":1,"activa":true,"codigo":"BOB","nombre":"Boliviano","simbolo":"Bs","decimales":2}
  ]$j$;
  insert into public.monedas (codigo, nombre, simbolo, decimales, activa, orden)
  select m.codigo, m.nombre, m.simbolo, m.decimales, m.activa, m.orden from jsonb_populate_recordset(null::public.monedas, v_monedas) m
  on conflict do nothing;

  v_tipos_cambio := $j$[
    {"id":"8ddf74fc-fc0a-4cfb-acd6-de107492bf1f","clave":"oficial","orden":0,"valor":11.680000,"activo":true,"nombre":"Oficial","moneda_a":"BOB","moneda_de":"USD","es_default":false,"en_la_barra":false},
    {"id":"f9efbaec-a234-4395-8826-cc21ccb500b3","clave":"paralelo","orden":1,"valor":12.200000,"activo":true,"nombre":"Paralelo","moneda_a":"BOB","moneda_de":"USD","es_default":false,"en_la_barra":true},
    {"id":"22d96c79-d66b-46c8-88ef-75588461ed4e","clave":"unificado","orden":2,"valor":12.200000,"activo":true,"nombre":"Unificado","moneda_a":"BOB","moneda_de":"USD","es_default":false,"en_la_barra":false},
    {"id":"a31d2d13-6713-46e0-bed6-b93f69dd51ba","clave":"aduana","orden":3,"valor":11.680000,"activo":true,"nombre":"Aduana","moneda_a":"BOB","moneda_de":"USD","es_default":true,"en_la_barra":true}
  ]$j$;
  insert into public.tipos_cambio (id, clave, nombre, moneda_de, moneda_a, valor, es_default, activo, orden, en_la_barra)
  select t.id, t.clave, t.nombre, t.moneda_de, t.moneda_a, t.valor, t.es_default, t.activo, t.orden, t.en_la_barra
    from jsonb_populate_recordset(null::public.tipos_cambio, v_tipos_cambio) t
  on conflict do nothing;

  v_tonos := $j$[
    {"id":"124fa413-0890-4567-a267-04354eb5df2e","hex":"#ffff98","clave":"amarillo","nombre":"Amarillo","claro_borde":"#ffff98","claro_fondo":"#ffff98","claro_tinta":"#757546","oscuro_borde":"#ffff98","oscuro_fondo":"#383d3c","oscuro_tinta":"#ffff98"},
    {"id":"a3bb0d79-2ae0-478d-9fea-a3ae38849950","hex":"#34859a","clave":"azul","nombre":"Azul","claro_borde":"#34859a","claro_fondo":"#dfebef","claro_tinta":"#2c7081","oscuro_borde":"#34859a","oscuro_fondo":"#244252","oscuro_tinta":"#7db1be"},
    {"id":"639de0fb-7b7f-4661-a777-8a3eaf35996b","hex":"#ffbf00","clave":"naranja","nombre":"Naranja","claro_borde":"#ffbf00","claro_fondo":"#ffe79e","claro_tinta":"#856300","oscuro_borde":"#ffbf00","oscuro_fondo":"#413c28","oscuro_tinta":"#ffbf00"},
    {"id":"91401593-a83e-429f-844a-7821f33af649","hex":"#91cf51","clave":"verde","nombre":"Verde","claro_borde":"#91cf51","claro_fondo":"#daefc4","claro_tinta":"#4e702c","oscuro_borde":"#91cf51","oscuro_fondo":"#324236","oscuro_tinta":"#91cf51"}
  ]$j$;
  insert into public.tonos (id, clave, nombre, hex, claro_fondo, claro_borde, claro_tinta, oscuro_fondo, oscuro_borde, oscuro_tinta)
  select t.id, t.clave, t.nombre, t.hex, t.claro_fondo, t.claro_borde, t.claro_tinta, t.oscuro_fondo, t.oscuro_borde, t.oscuro_tinta
    from jsonb_populate_recordset(null::public.tonos, v_tonos) t
  on conflict (id) do update set nombre = excluded.nombre, hex = excluded.hex, claro_fondo = excluded.claro_fondo,
    claro_borde = excluded.claro_borde, claro_tinta = excluded.claro_tinta, oscuro_fondo = excluded.oscuro_fondo,
    oscuro_borde = excluded.oscuro_borde, oscuro_tinta = excluded.oscuro_tinta
  where v_sin_formulas;
  if v_sin_formulas then
    delete from public.tonos t where t.id not in (select (x ->> 'id')::uuid from jsonb_array_elements(v_tonos) x);
  end if;

  v_niveles := $j$[
    {"id":"59241133-f7a4-4359-9cbd-055694315f4b","clave":"costos","nombre":"Costos","retirado":false},
    {"id":"ebd5a44c-af64-44c7-8532-eec115540142","clave":"todos","nombre":"Todos","retirado":false}
  ]$j$;
  for v_nivel in select n.* from jsonb_to_recordset(v_niveles) n (id uuid, clave text, nombre text, retirado boolean) loop
    insert into public.cotizaciones_niveles (id, clave, nombre, retirado_en)
    values (v_nivel.id, v_nivel.clave, v_nivel.nombre, case when v_nivel.retirado then now() end)
    on conflict do nothing;
    if found then perform public._nivel_permisos_crear(v_nivel.clave, v_nivel.nombre, true); end if;
  end loop;
end $$;
