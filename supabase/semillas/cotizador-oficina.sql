-- Generado por `pnpm semilla:cotizador` (`scripts/semilla-cotizador.mjs`) de la configuración del cotizador de la demo: no se edita a mano.
-- oficina: su fórmula activa (la versión publicada, sembrada como versión 1) con su hoja, su tarjeta publicada y sus tablas de referencia,
-- con los ids de la demo (una URL guardada sirve en las dos). Un origen que ya tiene fórmula no se toca. El origen nace en seed.sql (lo
-- necesitan los flujos): acá sólo se suma si falta, y falla si seed.sql le dio otro id.
-- El logo de la empresa vive en Storage: la semilla no lo trae y la tarjeta dibuja el de fábrica.
do $$
declare v_origen uuid := 'a2454782-ea1d-4e36-83d5-073af073638d'; v_fila_del_origen jsonb; v_tablas jsonb; v_versiones jsonb; v_def jsonb; v_params jsonb; v_diseno jsonb; v_visibilidad jsonb; v_tarjeta jsonb;
begin
  v_fila_del_origen := $j${
    "id": "a2454782-ea1d-4e36-83d5-073af073638d",
    "clave": "oficina",
    "nombre": "Oficina",
    "sustantivo": "vehículo",
    "genero": "m",
    "tipo": "manual",
    "color": "#027a48",
    "icono": null,
    "orden": 1,
    "apibara_plataformas": [],
    "activo": true
  }$j$;
  insert into public.origenes (id, clave, nombre, sustantivo, genero, tipo, color, icono, orden, apibara_plataformas, activo)
  select r.id, r.clave, r.nombre, r.sustantivo, r.genero, r.tipo, r.color, r.icono, r.orden, r.apibara_plataformas, r.activo
    from jsonb_populate_record(null::public.origenes, v_fila_del_origen) r
  on conflict (clave) do nothing;
  if not exists (select 1 from public.origenes where id = v_origen and clave = 'oficina') then
    raise exception 'El origen «oficina» de seed.sql no tiene el id de la demo (%): pónselo.', v_origen;
  end if;
  if exists (select 1 from public.formulas where origen_id = v_origen) then return; end if;

  -- Las tablas de referencia, con sus filas.
  v_tablas := $j$[]$j$;
  insert into public.tablas_referencia (id, origen_id, clave, nombre, descripcion, columnas, activa, version, nota)
  select t.id, v_origen, t.clave, t.nombre, t.descripcion, t.columnas, t.activa, t.version, t.nota
    from jsonb_populate_recordset(null::public.tablas_referencia, v_tablas) t
  on conflict do nothing;
  insert into public.tablas_referencia_filas (id, tabla_id, valores, orden, activa)
  select f.id, (t.x ->> 'id')::uuid, f.valores, f.orden, f.activa
    from jsonb_array_elements(v_tablas) t (x)
    cross join lateral jsonb_populate_recordset(null::public.tablas_referencia_filas, coalesce(t.x -> 'filas', '[]')) f
   where exists (select 1 from public.tablas_referencia r where r.id = (t.x ->> 'id')::uuid and r.origen_id = v_origen)
  on conflict do nothing;

  v_versiones := $j${
    "formula_del_origen": {"id":"ace401bc-6b91-483a-bef5-a3015c6f63f0","nombre":"Fórmula"},
    "formula": {"id":"702aaac8-da60-4dbb-898d-9259d6109264","nota":"Fórmula inicial"},
    "tarjeta": {"id":"b2f8e60a-92f9-408c-83f8-544b0de7a9cd","nota":"Plantilla inicial"}
  }$j$;
  v_def := $j${
    "nodos": [
      {"id":"tc_paralelo","tipo":"tipo_cambio","clave":"paralelo","formato":"raw","etiqueta":"TC paralelo"},
      {"id":"precio","tipo":"input","bucket":"origen","formato":"usd","seccion":"Venta","etiqueta":"Precio acordado"},
      {"id":"descuento","tipo":"input","bucket":"origen","formato":"usd","seccion":"Venta","etiqueta":"Descuento"},
      {"de":["precio","descuento"],"id":"total","op":"restar","tipo":"calculo","bucket":"origen","salida":"total","formato":"usd","etiqueta":"Total"}
    ],
    "buckets": {
      "origen": "tc_paralelo"
    }
  }$j$;
  v_params := $j${}$j$;
  v_diseno := $j${
    "cabecera": {
      "modos": [],
      "ver_total_bs": false
    },
    "secciones": [
      {"id":"oficina","items":[{"nodo":"precio","tipo":"celda","ancho":"mitad"},{"nodo":"descuento","tipo":"celda","ancho":"mitad"}],"titulo":"Oficina","presentacion":"principal"}
    ],
    "tarjeta_total": {
      "nodo": "total",
      "secundarios": []
    }
  }$j$;
  -- La fórmula del origen (la activa: la activa el trigger `trg_fdo_asignar` con su primera publicada) y su versión 1, publicada por el
  -- mismo camino que publicar: `_preparar_publicacion()` valida la fórmula y la hoja (con los niveles y los colores de verdad) y compila la
  -- visibilidad. Una forma inválida tumba el seed con su regla y su `donde`.
  insert into public.formulas_del_origen (id, origen_id, nombre)
  values ((v_versiones #>> '{formula_del_origen,id}')::uuid, v_origen, v_versiones #>> '{formula_del_origen,nombre}');
  v_visibilidad := public._preparar_publicacion(v_def, v_params, v_diseno, false);
  insert into public.formulas (id, origen_id, formula_del_origen_id, version, estado, definicion, params, diseno, visibilidad, nota, publicado_en)
  values ((v_versiones #>> '{formula,id}')::uuid, v_origen, (v_versiones #>> '{formula_del_origen,id}')::uuid, 1, 'publicada', v_def, v_params,
          v_diseno, v_visibilidad, v_versiones #>> '{formula,nota}', now());

  v_tarjeta := $j${
    "logo": true,
    "total": {
      "etiqueta": "TOTAL"
    },
    "grupos": [],
    "columnas": {
      "plazo": false,
      "leyenda": true,
      "tipo_cambio": false
    }
  }$j$;
  -- La tarjeta publicada de esa fórmula del origen (versión 1), validada contra la fórmula, su hoja y su visibilidad como al publicarla.
  perform public.validar_plantilla(v_tarjeta, v_def, v_diseno, v_visibilidad, array(select t.clave from public.tonos t));
  insert into public.plantillas_tarjeta (id, origen_id, formula_del_origen_id, version, estado, definicion, nota, publicado_en)
  values ((v_versiones #>> '{tarjeta,id}')::uuid, v_origen, (v_versiones #>> '{formula_del_origen,id}')::uuid, 1, 'publicada', v_tarjeta,
          v_versiones #>> '{tarjeta,nota}', now());
end $$;
