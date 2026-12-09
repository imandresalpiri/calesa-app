-- Generado por `pnpm semilla:cotizador` (`scripts/semilla-cotizador.mjs`) de la configuración del cotizador de la demo: no se edita a mano.
-- planilla_usa: su fórmula activa (la versión publicada, sembrada como versión 1) con su hoja, su tarjeta publicada y sus tablas de referencia,
-- con los ids de la demo (una URL guardada sirve en las dos). Un origen que ya tiene fórmula no se toca. El origen nace en seed.sql (lo
-- necesitan los flujos): acá sólo se suma si falta, y falla si seed.sql le dio otro id.
-- El logo de la empresa vive en Storage: la semilla no lo trae y la tarjeta dibuja el de fábrica.
do $$
declare v_origen uuid := 'd8d59cca-d8d7-4f0e-bf2f-4d7a8ef413c1'; v_fila_del_origen jsonb; v_tablas jsonb; v_versiones jsonb; v_def jsonb; v_params jsonb; v_diseno jsonb; v_visibilidad jsonb; v_tarjeta jsonb;
begin
  v_fila_del_origen := $j${
    "id": "d8d59cca-d8d7-4f0e-bf2f-4d7a8ef413c1",
    "clave": "planilla_usa",
    "nombre": "Planilla EE. UU.",
    "sustantivo": "vehículo",
    "genero": "m",
    "tipo": "subasta",
    "color": "#7a5af8",
    "icono": null,
    "orden": 2,
    "apibara_plataformas": ["copart","iaai"],
    "activo": true
  }$j$;
  insert into public.origenes (id, clave, nombre, sustantivo, genero, tipo, color, icono, orden, apibara_plataformas, activo)
  select r.id, r.clave, r.nombre, r.sustantivo, r.genero, r.tipo, r.color, r.icono, r.orden, r.apibara_plataformas, r.activo
    from jsonb_populate_record(null::public.origenes, v_fila_del_origen) r
  on conflict (clave) do nothing;
  if not exists (select 1 from public.origenes where id = v_origen and clave = 'planilla_usa') then
    raise exception 'El origen «planilla_usa» de seed.sql no tiene el id de la demo (%): pónselo.', v_origen;
  end if;
  if exists (select 1 from public.formulas where origen_id = v_origen) then return; end if;

  -- Las tablas de referencia, con sus filas.
  v_tablas := $j$[
    {
      "id": "82df2c6b-9e43-4dc8-999e-029c4bdf62b2",
      "nota": null,
      "clave": "comision_por_variante",
      "filas": [
        {"id":"ca7ed213-7fb9-4366-9467-ba6ec862f4b6","orden":0,"activa":true,"valores":{"monto":400,"variante":"moto"}},
        {"id":"b1f186cf-5666-4c03-91c2-bc061846df59","orden":1,"activa":true,"valores":{"monto":500,"variante":"gasolina"}},
        {"id":"0c25aca8-e36f-40fa-81d1-f578ed57c7fd","orden":2,"activa":true,"valores":{"monto":400,"variante":"chile"}},
        {"id":"9007a149-4ee5-44d1-9fa1-6d063917c18d","orden":3,"activa":true,"valores":{"monto":500,"variante":"hibrido"}}
      ],
      "activa": true,
      "nombre": "Comisión por variante",
      "version": 1,
      "columnas": [
        {"tipo":"texto","clave":"variante","etiqueta":"Variante"},
        {"tipo":"numero","clave":"monto","etiqueta":"Monto"}
      ],
      "descripcion": null
    },
    {
      "id": "9c47b253-daac-4e0d-9723-0dd718e55387",
      "nota": null,
      "clave": "depreciacion",
      "filas": [
        {"id":"02bd8fa2-8253-447f-bc45-465ee563bc91","orden":0,"activa":true,"valores":{"anio":2018,"factor":0.328}},
        {"id":"43c29a80-ce5e-47e4-85b6-886ca51bccb9","orden":1,"activa":true,"valores":{"anio":2019,"factor":0.328}},
        {"id":"326bdf9c-74b6-48c8-aeec-67a04aaa9c9d","orden":2,"activa":true,"valores":{"anio":2020,"factor":0.328}},
        {"id":"d8193898-341c-4bc4-b19c-5d04c14fa8b7","orden":3,"activa":true,"valores":{"anio":2021,"factor":0.328}},
        {"id":"57c175d0-b17b-4c81-ac47-ba13c9be6fc8","orden":4,"activa":true,"valores":{"anio":2022,"factor":0.41}},
        {"id":"c28a1be6-5c28-4bb8-bdad-58b63808f952","orden":5,"activa":true,"valores":{"anio":2023,"factor":0.512}},
        {"id":"e72ebcb0-44cb-4202-ba1a-8c19e044f870","orden":6,"activa":true,"valores":{"anio":2024,"factor":0.64}},
        {"id":"07dc36d0-f339-4b7e-ad4b-688b3b33287d","orden":7,"activa":true,"valores":{"anio":2025,"factor":0.8}},
        {"id":"f82bb12f-49a2-46b1-a339-61acd4533f32","orden":8,"activa":true,"valores":{"anio":2026,"factor":1}}
      ],
      "activa": true,
      "nombre": "Depreciación por año",
      "version": 1,
      "columnas": [
        {"tipo":"anio","clave":"anio","etiqueta":"Año"},
        {"tipo":"numero","clave":"factor","etiqueta":"Factor"}
      ],
      "descripcion": null
    },
    {
      "id": "8e249ec6-2c3a-4214-b304-98f243dbcfd0",
      "nota": null,
      "clave": "transporte_usa_bolivia",
      "filas": [
        {"id":"53b7e926-7fcb-4ed1-846a-8db76a801491","orden":0,"activa":true,"valores":{"tipo":"autos","cliente":3000,"oficina":2700}},
        {"id":"f133c18e-2656-452b-a19f-5561c03490f9","orden":1,"activa":true,"valores":{"tipo":"vagonetas_medianas","cliente":3600,"oficina":3300}},
        {"id":"6b50f256-e093-44f8-9806-6fbcfaf8f794","orden":2,"activa":true,"valores":{"tipo":"vagonetas_grandes","cliente":3700,"oficina":3400}},
        {"id":"37c33f77-321c-4c77-8aa5-3a34253f643e","orden":3,"activa":true,"valores":{"tipo":"camionetas_medianas","cliente":3700,"oficina":3400}},
        {"id":"e2314591-522e-4847-9901-be053366d705","orden":4,"activa":true,"valores":{"tipo":"camionetas_grandes","cliente":4000,"oficina":3700}},
        {"id":"cfb562ca-c0da-4a11-9662-0cdb167b0354","orden":5,"activa":true,"valores":{"tipo":"utv","cliente":3000,"oficina":2700}},
        {"id":"88ea1c05-3ce8-4d1b-becf-9bcb9c228f0e","orden":6,"activa":true,"valores":{"tipo":"atv","cliente":null,"oficina":null}},
        {"id":"6a5482d5-5f55-45c0-b224-4a0ce9dfa8e4","orden":7,"activa":true,"valores":{"tipo":"motos","cliente":null,"oficina":null}}
      ],
      "activa": true,
      "nombre": "Transporte EE. UU. a Bolivia",
      "version": 1,
      "columnas": [
        {"tipo":"texto","clave":"tipo","etiqueta":"Tipo de vehículo"},
        {"tipo":"numero","clave":"oficina","etiqueta":"Oficina"},
        {"tipo":"numero","clave":"cliente","etiqueta":"Cliente"}
      ],
      "descripcion": null
    },
    {
      "id": "52e9a572-14f2-436f-9b2a-b4c69a22d4a2",
      "nota": null,
      "clave": "transporte_usa_chile",
      "filas": [
        {"id":"e86c9666-fba2-4faa-8e31-2fbab6d7bad1","orden":0,"activa":true,"valores":{"tipo":"autos","cliente":2700,"oficina":2400}},
        {"id":"d5f85820-3738-47da-ac4f-b0f5e27fffaf","orden":1,"activa":true,"valores":{"tipo":"vagonetas_medianas","cliente":3300,"oficina":3000}},
        {"id":"f7d5324e-82a5-40a3-b869-727ea7ade5c1","orden":2,"activa":true,"valores":{"tipo":"vagonetas_grandes","cliente":3400,"oficina":3100}},
        {"id":"f2dbbe15-6f1f-43ef-b87b-7cd3072fb26d","orden":3,"activa":true,"valores":{"tipo":"camionetas_medianas","cliente":3400,"oficina":3100}},
        {"id":"8bfcee60-bff9-4016-a85c-962a28b11fd9","orden":4,"activa":true,"valores":{"tipo":"camionetas_grandes","cliente":3700,"oficina":3400}},
        {"id":"6b0d4d29-4fa2-46b3-9140-4e207f85e0c8","orden":5,"activa":true,"valores":{"tipo":"utv","cliente":2700,"oficina":2400}},
        {"id":"ed8ce9f4-cb34-493c-8001-27fe579b0418","orden":6,"activa":true,"valores":{"tipo":"atv","cliente":null,"oficina":null}},
        {"id":"cd30f730-db1c-4ea0-8de7-c6f5176f603a","orden":7,"activa":true,"valores":{"tipo":"motos","cliente":null,"oficina":null}}
      ],
      "activa": true,
      "nombre": "Transporte EE. UU. a Chile",
      "version": 1,
      "columnas": [
        {"tipo":"texto","clave":"tipo","etiqueta":"Tipo de vehículo"},
        {"tipo":"numero","clave":"oficina","etiqueta":"Oficina"},
        {"tipo":"numero","clave":"cliente","etiqueta":"Cliente"}
      ],
      "descripcion": null
    }
  ]$j$;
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
    "formula_del_origen": {"id":"9985fabe-32ea-42be-98f4-501807c8967c","nombre":"Fórmula"},
    "formula": {"id":"60c35f5c-d296-41a4-a387-e5725d1d3a1a","nota":"Fórmula inicial"},
    "tarjeta": {"id":"37993beb-2fdf-49bf-aec7-90b36492c316","nota":"Plantilla inicial"}
  }$j$;
  v_def := $j${
    "nodos": [
      {"id":"variante","tipo":"opcion","etiqueta":"Variante","opciones":[{"clave":"moto","titulo":"COTIZACIÓN MOTO EEUU - BOLIVIA","etiqueta":"Moto"},{"clave":"gasolina","titulo":"COTIZACIÓN VEHÍCULOS A GASOLINA EEUU - BOL","etiqueta":"Auto gasolina"},{"clave":"chile","titulo":"COTIZACIÓN VEHÍCULOS EEUU - CHILE","etiqueta":"USA → Chile"},{"clave":"hibrido","titulo":"COTIZACIÓN HÍBRIDOS Y ELÉCTRICOS EEUU - BOL","etiqueta":"Híbrido / eléctrico"}],"por_defecto":"gasolina"},
      {"id":"tc_oficial","tipo":"tipo_cambio","clave":"oficial","formato":"raw","etiqueta":"TC oficial"},
      {"id":"tc_paralelo","tipo":"tipo_cambio","clave":"paralelo","formato":"raw","etiqueta":"TC paralelo"},
      {"id":"tc_unificado","tipo":"tipo_cambio","clave":"unificado","formato":"raw","etiqueta":"Dólar unificado"},
      {"id":"anio","tipo":"campo_vehiculo","campo":"anio","formato":"raw","etiqueta":"Año"},
      {"id":"cuenta_especial_usa","tipo":"bandera","formato":"raw","etiqueta":"Cuenta especial USA"},
      {"id":"remate","tipo":"input","grupo":"compra","etiqueta":"Remate (costo aprox.)","descripcion":"Probabilidad de compra en subasta"},
      {"id":"fees_pct","tipo":"constante","formato":"pct","etiqueta":"Fees (%)"},
      {"de":["remate"],"id":"fees","op":"porcentaje_de","pct":"fees_pct","tipo":"calculo","grupo":"compra","etiqueta":"Fees / Tarifa USA","descripcion":"Comisión de subasta USA (aprox.)","sobrescribible":true},
      {"id":"transferencia_pct","tipo":"constante","formato":"pct","etiqueta":"Transferencia (%)"},
      {"de":["remate","fees"],"id":"transferencia","op":"porcentaje_de","pct":"transferencia_pct","tipo":"calculo","grupo":"compra","etiqueta":"Transferencia a USA","descripcion":"Comisión giro 4%"},
      {"id":"cuenta_especial","tipo":"input","grupo":"compra","etiqueta":"Cuenta especial USA","condicion":"cuenta_especial_usa"},
      {"id":"grua","tipo":"input","grupo":"logistica","etiqueta":"Grúa","descripcion":"Traslado al puerto (USA)"},
      {"id":"transporte_bolivia","tipo":"tabla","grupo":"logistica","match":{"tipo":"tipo_vehiculo"},"tabla":"transporte_usa_bolivia","columna":"cliente","solo_en":["moto","gasolina","hibrido"],"etiqueta":"Transporte","descripcion":"USA - Chile / Chile - Bolivia (Cbba.)","sobrescribible":true},
      {"id":"transporte_chile","tipo":"tabla","grupo":"logistica","match":{"tipo":"tipo_vehiculo"},"tabla":"transporte_usa_chile","columna":"cliente","solo_en":["chile"],"etiqueta":"Transporte","descripcion":"USA - Chile","sobrescribible":true},
      {"id":"comision","tipo":"tabla","grupo":"logistica","match":{"variante":"variante"},"tabla":"comision_por_variante","columna":"monto","etiqueta":"Comisión","descripcion":"Servicio de logística","sobrescribible":true},
      {"id":"documentacion","tipo":"constante","grupo":"logistica","solo_en":["gasolina","hibrido"],"etiqueta":"Documentación de ingreso","descripcion":"Facturas y documentos de ingreso"},
      {"id":"export","tipo":"constante","grupo":"logistica","solo_en":["hibrido"],"etiqueta":"Export. Hybrid o Electric","descripcion":"Trámite en USA"},
      {"id":"valor_tabla","tipo":"input","etiqueta":"Valor tabla (FOB o MSRP)"},
      {"id":"factor_dp","tipo":"tabla","match":{"anio":"anio"},"tabla":"depreciacion","columna":"factor","formato":"raw","etiqueta":"Factor DP gasolina","sobrescribible":true},
      {"de":["valor_tabla","factor_dp"],"id":"fob","op":"multiplicar","tipo":"calculo","etiqueta":"Valor FOB"},
      {"id":"seguro_pct","tipo":"constante","formato":"pct","etiqueta":"Seguro (%)"},
      {"de":["fob"],"id":"seguro","op":"porcentaje_de","pct":"seguro_pct","tipo":"calculo","etiqueta":"Seguro"},
      {"id":"flete","tipo":"constante","etiqueta":"Flete I y II"},
      {"id":"gasto_puerto","tipo":"constante","etiqueta":"Gasto de puerto"},
      {"id":"gasto_taller","tipo":"constante","etiqueta":"Gasto de taller"},
      {"id":"utilidad","tipo":"constante","etiqueta":"Utilidad"},
      {"de":["fob","seguro","flete","gasto_puerto","gasto_taller","utilidad"],"id":"cif","op":"suma","tipo":"calculo","salida":"base_imponible","etiqueta":"Valor CIF"},
      {"id":"ga_pct","tipo":"constante","formato":"pct","etiqueta":"Gravamen arancelario (%)"},
      {"de":["cif"],"id":"ga","op":"porcentaje_de","pct":"ga_pct","tipo":"calculo","etiqueta":"Gravamen arancelario (GA)"},
      {"id":"iva_pct","tipo":"constante","formato":"pct","etiqueta":"IVA (%)"},
      {"de":["cif","ga"],"id":"iva","op":"porcentaje_de","pct":"iva_pct","tipo":"calculo","etiqueta":"IVA"},
      {"id":"ice_pct","tipo":"constante","formato":"pct","etiqueta":"ICE (%)"},
      {"de":["cif","ga"],"id":"ice","op":"porcentaje_de","pct":"ice_pct","tipo":"calculo","etiqueta":"ICE"},
      {"de":["ga","iva","ice"],"id":"total_impuesto","op":"suma","tipo":"calculo","etiqueta":"Total impuesto"},
      {"id":"factura_taller","tipo":"constante","etiqueta":"Factura de taller"},
      {"id":"almacenaje","tipo":"constante","etiqueta":"Almacenaje"},
      {"de":["total_impuesto","factura_taller","almacenaje"],"id":"total_gastos","op":"suma","tipo":"calculo","etiqueta":"Total gastos"},
      {"id":"agencia","tipo":"constante","etiqueta":"Agencia"},
      {"id":"gas_sao","tipo":"constante","etiqueta":"Gas, SAO"},
      {"id":"factura_venta","tipo":"constante","etiqueta":"Factura de venta"},
      {"id":"almacenaje_salida","tipo":"constante","etiqueta":"Almacenaje de salida"},
      {"de":["total_gastos","agencia","gas_sao","factura_venta","almacenaje_salida"],"id":"nacionalizacion","op":"suma","tipo":"calculo","grupo":"aduana","solo_en":["moto","gasolina","hibrido"],"etiqueta":"Nacionalización","descripcion":"Póliza y gastos aduaneros","sobrescribible":true},
      {"id":"garantia_pct","tipo":"constante","formato":"pct","etiqueta":"Garantía (%)"},
      {"de":["remate"],"id":"garantia","op":"porcentaje_de","pct":"garantia_pct","tipo":"calculo","salida":"aparte","etiqueta":"Garantía de participación"},
      {"de":["remate","fees","transferencia","cuenta_especial","grua","transporte_bolivia","transporte_chile","comision","documentacion","export","nacionalizacion"],"id":"total","op":"suma","tipo":"calculo","salida":"total","etiqueta":"TOTAL","descripcion":"Todo con papeles, fuera de Aduana Nacional Cochabamba (No incluye reparación)"}
    ],
    "grupos": [
      {"id":"compra","tono":"verde","plazo":"2 días","bucket":"exterior","etiqueta":"Compra"},
      {"id":"logistica","tono":"amarillo","plazo":"7 días","bucket":"exterior","etiqueta":"Logística"},
      {"id":"aduana","tono":"naranja","plazo":"4 meses (Aprox.)","bucket":"aduana","etiqueta":"Aduana"}
    ],
    "buckets": {
      "aduana": "tc_oficial",
      "exterior": "tc_paralelo"
    },
    "total_en": "tc_paralelo"
  }$j$;
  v_params := $j${
    "flete": 900,
    "export": 500,
    "ga_pct": 0.1,
    "tablas": {
      "depreciacion": [{"anio":2018,"factor":0.328},{"anio":2019,"factor":0.328},{"anio":2020,"factor":0.328},{"anio":2021,"factor":0.328},{"anio":2022,"factor":0.41},{"anio":2023,"factor":0.512},{"anio":2024,"factor":0.64},{"anio":2025,"factor":0.8},{"anio":2026,"factor":1}],
      "transporte_usa_chile": [{"tipo":"autos","cliente":2700,"oficina":2400},{"tipo":"vagonetas_medianas","cliente":3300,"oficina":3000},{"tipo":"vagonetas_grandes","cliente":3400,"oficina":3100},{"tipo":"camionetas_medianas","cliente":3400,"oficina":3100},{"tipo":"camionetas_grandes","cliente":3700,"oficina":3400},{"tipo":"utv","cliente":2700,"oficina":2400},{"tipo":"atv","cliente":null,"oficina":null},{"tipo":"motos","cliente":null,"oficina":null}],
      "comision_por_variante": [{"monto":400,"variante":"moto"},{"monto":500,"variante":"gasolina"},{"monto":400,"variante":"chile"},{"monto":500,"variante":"hibrido"}],
      "transporte_usa_bolivia": [{"tipo":"autos","cliente":3000,"oficina":2700},{"tipo":"vagonetas_medianas","cliente":3600,"oficina":3300},{"tipo":"vagonetas_grandes","cliente":3700,"oficina":3400},{"tipo":"camionetas_medianas","cliente":3700,"oficina":3400},{"tipo":"camionetas_grandes","cliente":4000,"oficina":3700},{"tipo":"utv","cliente":3000,"oficina":2700},{"tipo":"atv","cliente":null,"oficina":null},{"tipo":"motos","cliente":null,"oficina":null}]
    },
    "agencia": 150,
    "gas_sao": 70,
    "ice_pct": 0.15,
    "iva_pct": 0.1494,
    "fees_pct": 0.13,
    "utilidad": 20,
    "almacenaje": 0,
    "seguro_pct": 0.02,
    "garantia_pct": 0.15,
    "gasto_puerto": 35,
    "gasto_taller": 200,
    "documentacion": 700,
    "factura_venta": 300,
    "factura_taller": 100,
    "almacenaje_salida": 160,
    "transferencia_pct": 0.04
  }$j$;
  v_diseno := $j${
    "cabecera": {
      "modos": [],
      "ver_total_bs": false
    },
    "secciones": [
      {"id":"hoja","items":[{"nodo":"variante","tipo":"variante"},{"nodo":"cuenta_especial_usa","tipo":"interruptor","efecto":"habilita"}],"titulo":"Hoja","presentacion":"principal"},
      {"id":"compra","items":[{"nodo":"remate","tipo":"celda","ancho":"completo"},{"nodo":"fees","tipo":"celda","ancho":"mitad","secundario":"porcentaje"},{"nodo":"transferencia","tipo":"celda","ancho":"mitad","secundario":"porcentaje"},{"nodo":"cuenta_especial","tipo":"celda","ancho":"completo"}],"titulo":"Compra","presentacion":"principal"},
      {"id":"logistica","items":[{"nodo":"grua","tipo":"celda","ancho":"completo"},{"nodo":"transporte_bolivia","tipo":"celda","ancho":"mitad","ayuda":{"tabla":"transporte_usa_bolivia"}},{"nodo":"transporte_chile","tipo":"celda","ancho":"mitad","ayuda":{"tabla":"transporte_usa_chile"}},{"nodo":"comision","tipo":"celda","ancho":"mitad"},{"nodo":"documentacion","tipo":"celda","ancho":"mitad"},{"nodo":"export","tipo":"celda","ancho":"mitad"}],"titulo":"Logística","presentacion":"principal"},
      {"id":"aduana","items":[{"nodo":"nacionalizacion","tipo":"celda","ancho":"completo"}],"titulo":"Aduana","presentacion":"principal"},
      {"id":"cif","items":[{"nodo":"valor_tabla","tipo":"celda","ancho":"mitad"},{"nodo":"factor_dp","tipo":"atajos","filas":8,"columna":"anio"},{"nodo":"factor_dp","tipo":"celda","ancho":"mitad","ayuda":{"tabla":"depreciacion"}},{"nodo":"fob","tipo":"celda","ancho":"completo"},{"nodo":"seguro","tipo":"celda","ancho":"mitad","secundario":"porcentaje"},{"nodo":"flete","tipo":"celda","ancho":"tercio"},{"nodo":"gasto_puerto","tipo":"celda","ancho":"tercio"},{"nodo":"gasto_taller","tipo":"celda","ancho":"tercio"},{"nodo":"utilidad","tipo":"celda","ancho":"tercio"},{"nodo":"cif","tipo":"subtotal"}],"titulo":"Componentes CIF","nivel_ver":"costos","nivel_editar":"costos","presentacion":"avanzado"},
      {"id":"impuestos","items":[{"nodo":"ga","tipo":"celda","ancho":"tercio","secundario":"porcentaje"},{"nodo":"iva","tipo":"celda","ancho":"tercio","secundario":"porcentaje"},{"nodo":"ice","tipo":"celda","ancho":"tercio","secundario":"porcentaje"},{"nodo":"total_impuesto","tipo":"subtotal"}],"titulo":"Impuestos","nivel_ver":"costos","nivel_editar":"costos","presentacion":"avanzado"},
      {"id":"poliza","items":[{"nodo":"factura_taller","tipo":"celda","ancho":"mitad"},{"nodo":"almacenaje","tipo":"celda","ancho":"mitad"},{"nodo":"total_gastos","tipo":"subtotal"},{"nodo":"agencia","tipo":"celda","ancho":"tercio"},{"nodo":"gas_sao","tipo":"celda","ancho":"tercio"},{"nodo":"factura_venta","tipo":"celda","ancho":"tercio"},{"nodo":"almacenaje_salida","tipo":"celda","ancho":"tercio"}],"titulo":"Póliza","nivel_ver":"costos","nivel_editar":"costos","presentacion":"avanzado"},
      {"id":"garantia","items":[{"nodo":"garantia","tipo":"celda","ancho":"completo","secundario":"porcentaje"}],"titulo":"Garantía","presentacion":"principal"}
    ],
    "tarjeta_total": {
      "nodo": "total",
      "secundarios": ["garantia"]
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
    "filas": [
      {"id":"titulo","alto":34,"ocultar_si":"nunca"},
      {"id":"fecha","alto":25,"ocultar_si":"nunca"},
      {"id":"numero","alto":42,"ocultar_si":"nunca"},
      {"id":"asesor","alto":25,"ocultar_si":"nunca"},
      {"id":"vehiculo","alto":28,"ocultar_si":"nunca"},
      {"id":"cabecera","alto":25,"ocultar_si":"nunca"},
      {"id":"n_remate","alto":40,"nodo":"remate","ocultar_si":"no_aplica"},
      {"id":"n_fees","alto":40,"nodo":"fees","ocultar_si":"no_aplica"},
      {"id":"n_transferencia","alto":25,"nodo":"transferencia","ocultar_si":"no_aplica"},
      {"id":"n_cuenta_especial","alto":25,"nodo":"cuenta_especial","ocultar_si":"no_aplica"},
      {"id":"n_grua","alto":25,"nodo":"grua","ocultar_si":"no_aplica"},
      {"id":"n_transporte_bolivia","alto":40,"nodo":"transporte_bolivia","ocultar_si":"no_aplica"},
      {"id":"n_transporte_chile","alto":25,"nodo":"transporte_chile","ocultar_si":"no_aplica"},
      {"id":"n_comision","alto":25,"nodo":"comision","ocultar_si":"no_aplica"},
      {"id":"n_documentacion","alto":40,"nodo":"documentacion","ocultar_si":"no_aplica"},
      {"id":"n_export","alto":25,"nodo":"export","ocultar_si":"no_aplica"},
      {"id":"n_nacionalizacion","alto":42,"nodo":"nacionalizacion","ocultar_si":"no_aplica"},
      {"id":"total","alto":72,"ocultar_si":"nunca"},
      {"id":"a_garantia","alto":25,"nodo":"garantia","ocultar_si":"no_aplica"},
      {"id":"nota","alto":24,"ocultar_si":"nunca"}
    ],
    "forma": 2,
    "celdas": [
      {"id":"c_titulo_grupo","fila":"titulo","estilo":{"tamano":18,"negrita":true},"columna":"grupo","contenido":{"tipo":"dato","variable":"titulo_opcion"},"abarca_columnas":4},
      {"id":"c_logo","fila":"titulo","columna":"plazo","contenido":{"tipo":"logo"},"abarca_filas":4},
      {"id":"c_fecha_grupo","fila":"fecha","columna":"grupo","contenido":{"tipo":"dato","variable":"fecha_larga"}},
      {"id":"c_fecha_concepto","fila":"fecha","columna":"concepto","contenido":{"tipo":"dato","variable":"titulo"},"abarca_columnas":3},
      {"id":"c_numero_grupo","fila":"numero","columna":"grupo","contenido":{"tipo":"texto","texto":"Cotización n.º"}},
      {"id":"c_numero_concepto","fila":"numero","columna":"concepto","contenido":{"tipo":"dato","variable":"numero"},"abarca_columnas":3},
      {"id":"c_asesor_grupo","fila":"asesor","columna":"grupo","contenido":{"tipo":"texto","texto":"Asesor:"}},
      {"id":"c_asesor_concepto","fila":"asesor","columna":"concepto","contenido":{"tipo":"dato","variable":"asesor_nombre"},"abarca_columnas":3},
      {"id":"c_vehiculo_grupo","fila":"vehiculo","estilo":{"tamano":14,"negrita":true},"columna":"grupo","contenido":{"tipo":"dato","variable":"vehiculo_titulo"},"abarca_columnas":5},
      {"id":"c_cabecera_grupo","fila":"cabecera","columna":"grupo","contenido":{"tipo":"vacio"},"abarca_columnas":4},
      {"id":"c_cabecera_plazo","fila":"cabecera","estilo":{"bordes":{"todos":"fino"},"tamano":11,"alinear":"centro","negrita":true},"columna":"plazo","contenido":{"tipo":"texto","texto":"Plazo"}},
      {"id":"c_n_remate_grupo","fila":"n_remate","estilo":{"fondo":"verde","bordes":{"todos":"fino"},"negrita":true,"alinear_vertical":"arriba"},"columna":"grupo","contenido":{"tipo":"texto","texto":"Compra"},"abarca_filas":4},
      {"id":"c_n_remate_concepto","fila":"n_remate","estilo":{"fondo":"verde","bordes":{"todos":"fino"}},"columna":"concepto","contenido":{"nodo":"remate","tipo":"dato","mostrar":"etiqueta"}},
      {"id":"c_n_remate_monto","fila":"n_remate","estilo":{"fondo":"verde","bordes":{"todos":"fino"},"alinear":"derecha","negrita":true},"columna":"monto","contenido":{"nodo":"remate","tipo":"dato","mostrar":"monto"}},
      {"id":"c_n_remate_leyenda","fila":"n_remate","estilo":{"fondo":"verde","bordes":{"todos":"fino"},"tamano":11},"columna":"leyenda","contenido":{"nodo":"remate","tipo":"dato","mostrar":"descripcion"}},
      {"id":"c_n_remate_plazo","fila":"n_remate","estilo":{"fondo":"verde","bordes":{"todos":"fino"},"alinear":"centro"},"columna":"plazo","contenido":{"nodo":"remate","tipo":"dato","mostrar":"plazo"},"abarca_filas":4},
      {"id":"c_n_fees_concepto","fila":"n_fees","estilo":{"fondo":"verde","bordes":{"todos":"fino"}},"columna":"concepto","contenido":{"nodo":"fees","tipo":"dato","mostrar":"etiqueta"}},
      {"id":"c_n_fees_monto","fila":"n_fees","estilo":{"fondo":"verde","bordes":{"todos":"fino"},"alinear":"derecha","negrita":true},"columna":"monto","contenido":{"nodo":"fees","tipo":"dato","mostrar":"monto"}},
      {"id":"c_n_fees_leyenda","fila":"n_fees","estilo":{"fondo":"verde","bordes":{"todos":"fino"},"tamano":11},"columna":"leyenda","contenido":{"nodo":"fees","tipo":"dato","mostrar":"descripcion"}},
      {"id":"c_n_transferencia_concepto","fila":"n_transferencia","estilo":{"fondo":"verde","bordes":{"todos":"fino"}},"columna":"concepto","contenido":{"nodo":"transferencia","tipo":"dato","mostrar":"etiqueta"}},
      {"id":"c_n_transferencia_monto","fila":"n_transferencia","estilo":{"fondo":"verde","bordes":{"todos":"fino"},"alinear":"derecha","negrita":true},"columna":"monto","contenido":{"nodo":"transferencia","tipo":"dato","mostrar":"monto"}},
      {"id":"c_n_transferencia_leyenda","fila":"n_transferencia","estilo":{"fondo":"verde","bordes":{"todos":"fino"},"tamano":11},"columna":"leyenda","contenido":{"tipo":"texto","partes":["Comisión giro ",{"nodo":"transferencia","tipo":"dato","mostrar":"porcentaje"}]}},
      {"id":"c_n_cuenta_especial_concepto","fila":"n_cuenta_especial","estilo":{"fondo":"verde","bordes":{"todos":"fino"}},"columna":"concepto","contenido":{"nodo":"cuenta_especial","tipo":"dato","mostrar":"etiqueta"}},
      {"id":"c_n_cuenta_especial_monto","fila":"n_cuenta_especial","estilo":{"fondo":"verde","bordes":{"todos":"fino"},"alinear":"derecha","negrita":true},"columna":"monto","contenido":{"nodo":"cuenta_especial","tipo":"dato","mostrar":"monto"}},
      {"id":"c_n_cuenta_especial_leyenda","fila":"n_cuenta_especial","estilo":{"fondo":"verde","bordes":{"todos":"fino"},"tamano":11},"columna":"leyenda","contenido":{"nodo":"cuenta_especial","tipo":"dato","mostrar":"descripcion"}},
      {"id":"c_n_grua_grupo","fila":"n_grua","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"negrita":true,"alinear_vertical":"arriba"},"columna":"grupo","contenido":{"tipo":"texto","texto":"Logística"},"abarca_filas":6},
      {"id":"c_n_grua_concepto","fila":"n_grua","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"}},"columna":"concepto","contenido":{"nodo":"grua","tipo":"dato","mostrar":"etiqueta"}},
      {"id":"c_n_grua_monto","fila":"n_grua","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"alinear":"derecha","negrita":true},"columna":"monto","contenido":{"nodo":"grua","tipo":"dato","mostrar":"monto"}},
      {"id":"c_n_grua_leyenda","fila":"n_grua","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"tamano":11},"columna":"leyenda","contenido":{"nodo":"grua","tipo":"dato","mostrar":"descripcion"}},
      {"id":"c_n_grua_plazo","fila":"n_grua","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"alinear":"centro"},"columna":"plazo","contenido":{"nodo":"grua","tipo":"dato","mostrar":"plazo"},"abarca_filas":6},
      {"id":"c_n_transporte_bolivia_concepto","fila":"n_transporte_bolivia","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"}},"columna":"concepto","contenido":{"nodo":"transporte_bolivia","tipo":"dato","mostrar":"etiqueta"}},
      {"id":"c_n_transporte_bolivia_monto","fila":"n_transporte_bolivia","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"alinear":"derecha","negrita":true},"columna":"monto","contenido":{"nodo":"transporte_bolivia","tipo":"dato","mostrar":"monto"}},
      {"id":"c_n_transporte_bolivia_leyenda","fila":"n_transporte_bolivia","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"tamano":11},"columna":"leyenda","contenido":{"nodo":"transporte_bolivia","tipo":"dato","mostrar":"descripcion"}},
      {"id":"c_n_transporte_chile_concepto","fila":"n_transporte_chile","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"}},"columna":"concepto","contenido":{"nodo":"transporte_chile","tipo":"dato","mostrar":"etiqueta"}},
      {"id":"c_n_transporte_chile_monto","fila":"n_transporte_chile","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"alinear":"derecha","negrita":true},"columna":"monto","contenido":{"nodo":"transporte_chile","tipo":"dato","mostrar":"monto"}},
      {"id":"c_n_transporte_chile_leyenda","fila":"n_transporte_chile","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"tamano":11},"columna":"leyenda","contenido":{"nodo":"transporte_chile","tipo":"dato","mostrar":"descripcion"}},
      {"id":"c_n_comision_concepto","fila":"n_comision","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"}},"columna":"concepto","contenido":{"nodo":"comision","tipo":"dato","mostrar":"etiqueta"}},
      {"id":"c_n_comision_monto","fila":"n_comision","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"alinear":"derecha","negrita":true},"columna":"monto","contenido":{"nodo":"comision","tipo":"dato","mostrar":"monto"}},
      {"id":"c_n_comision_leyenda","fila":"n_comision","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"tamano":11},"columna":"leyenda","contenido":{"nodo":"comision","tipo":"dato","mostrar":"descripcion"}},
      {"id":"c_n_documentacion_concepto","fila":"n_documentacion","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"}},"columna":"concepto","contenido":{"nodo":"documentacion","tipo":"dato","mostrar":"etiqueta"}},
      {"id":"c_n_documentacion_monto","fila":"n_documentacion","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"alinear":"derecha","negrita":true},"columna":"monto","contenido":{"nodo":"documentacion","tipo":"dato","mostrar":"monto"}},
      {"id":"c_n_documentacion_leyenda","fila":"n_documentacion","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"tamano":11},"columna":"leyenda","contenido":{"nodo":"documentacion","tipo":"dato","mostrar":"descripcion"}},
      {"id":"c_n_export_concepto","fila":"n_export","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"}},"columna":"concepto","contenido":{"nodo":"export","tipo":"dato","mostrar":"etiqueta"}},
      {"id":"c_n_export_monto","fila":"n_export","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"alinear":"derecha","negrita":true},"columna":"monto","contenido":{"nodo":"export","tipo":"dato","mostrar":"monto"}},
      {"id":"c_n_export_leyenda","fila":"n_export","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"tamano":11},"columna":"leyenda","contenido":{"nodo":"export","tipo":"dato","mostrar":"descripcion"}},
      {"id":"c_n_nacionalizacion_grupo","fila":"n_nacionalizacion","estilo":{"fondo":"naranja","bordes":{"todos":"fino"},"negrita":true,"alinear_vertical":"arriba"},"columna":"grupo","contenido":{"tipo":"texto","texto":"Aduana"}},
      {"id":"c_n_nacionalizacion_concepto","fila":"n_nacionalizacion","estilo":{"fondo":"naranja","bordes":{"todos":"fino"}},"columna":"concepto","contenido":{"nodo":"nacionalizacion","tipo":"dato","mostrar":"etiqueta"}},
      {"id":"c_n_nacionalizacion_monto","fila":"n_nacionalizacion","estilo":{"fondo":"naranja","bordes":{"todos":"fino"},"alinear":"derecha","negrita":true},"columna":"monto","contenido":{"nodo":"nacionalizacion","tipo":"dato","mostrar":"monto"}},
      {"id":"c_n_nacionalizacion_leyenda","fila":"n_nacionalizacion","estilo":{"fondo":"naranja","bordes":{"todos":"fino"},"tamano":11},"columna":"leyenda","contenido":{"nodo":"nacionalizacion","tipo":"dato","mostrar":"descripcion"}},
      {"id":"c_n_nacionalizacion_plazo","fila":"n_nacionalizacion","estilo":{"fondo":"naranja","bordes":{"todos":"fino"},"alinear":"centro"},"columna":"plazo","contenido":{"nodo":"nacionalizacion","tipo":"dato","mostrar":"plazo"}},
      {"id":"c_total_grupo","fila":"total","estilo":{"bordes":{"todos":"fino"},"tamano":14,"negrita":true},"columna":"grupo","contenido":{"tipo":"texto","texto":"TOTAL DÓLARES"},"abarca_columnas":2},
      {"id":"c_total_monto","fila":"total","estilo":{"bordes":{"todos":"fino"},"tamano":14,"alinear":"derecha","negrita":true},"columna":"monto","contenido":{"nodo":"total","tipo":"dato","mostrar":"monto"}},
      {"id":"c_total_leyenda","fila":"total","estilo":{"bordes":{"todos":"fino"},"tamano":11},"columna":"leyenda","contenido":{"tipo":"texto","texto":"Todo con papeles, fuera de Aduana Nacional Cochabamba (No incluye reparación)"}},
      {"id":"c_a_garantia_grupo","fila":"a_garantia","estilo":{"bordes":{"todos":"fino"}},"columna":"grupo","contenido":{"tipo":"texto","texto":"GARANTÍA PARA LA PARTICIPACIÓN"},"abarca_columnas":2},
      {"id":"c_a_garantia_monto","fila":"a_garantia","estilo":{"bordes":{"todos":"fino"},"alinear":"derecha"},"columna":"monto","contenido":{"nodo":"garantia","tipo":"dato","mostrar":"monto"}},
      {"id":"c_nota_grupo","fila":"nota","estilo":{"tamano":11,"cursiva":true},"columna":"grupo","contenido":{"tipo":"texto","texto":"Nota: Esta es una cotización referencial; los montos pueden variar con el tipo de cambio."},"abarca_columnas":5}
    ],
    "columnas": [
      {"id":"grupo","ancho":100},
      {"id":"concepto","ancho":190},
      {"id":"monto","ancho":130},
      {"id":"leyenda","ancho":170},
      {"id":"plazo","ancho":90}
    ]
  }$j$;
  -- La tarjeta publicada de esa fórmula del origen (versión 1), validada contra la fórmula, su hoja y su visibilidad como al publicarla.
  perform public.validar_plantilla(v_tarjeta, v_def, v_diseno, v_visibilidad, array(select t.clave from public.tonos t));
  insert into public.plantillas_tarjeta (id, origen_id, formula_del_origen_id, version, estado, definicion, nota, publicado_en)
  values ((v_versiones #>> '{tarjeta,id}')::uuid, v_origen, (v_versiones #>> '{formula_del_origen,id}')::uuid, 1, 'publicada', v_tarjeta,
          v_versiones #>> '{tarjeta,nota}', now());
end $$;
