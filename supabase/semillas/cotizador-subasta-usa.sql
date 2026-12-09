-- Generado por `pnpm semilla:cotizador` (`scripts/semilla-cotizador.mjs`) de la configuración del cotizador de la demo: no se edita a mano.
-- subasta_usa: su fórmula activa (la versión publicada, sembrada como versión 1) con su hoja, su tarjeta publicada y sus tablas de referencia,
-- con los ids de la demo (una URL guardada sirve en las dos). Un origen que ya tiene fórmula no se toca. El origen nace en seed.sql (lo
-- necesitan los flujos): acá sólo se suma si falta, y falla si seed.sql le dio otro id.
-- El logo de la empresa vive en Storage: la semilla no lo trae y la tarjeta dibuja el de fábrica.
do $$
declare v_origen uuid := 'a9230b48-d093-471f-9e44-ecaf6ee854f8'; v_fila_del_origen jsonb; v_tablas jsonb; v_versiones jsonb; v_def jsonb; v_params jsonb; v_diseno jsonb; v_visibilidad jsonb; v_tarjeta jsonb;
begin
  v_fila_del_origen := $j${
    "id": "a9230b48-d093-471f-9e44-ecaf6ee854f8",
    "clave": "subasta_usa",
    "nombre": "Subasta EE. UU.",
    "sustantivo": "vehículo",
    "genero": "m",
    "tipo": "subasta",
    "color": "#465fff",
    "icono": null,
    "orden": 0,
    "apibara_plataformas": ["copart","iaai"],
    "activo": true
  }$j$;
  insert into public.origenes (id, clave, nombre, sustantivo, genero, tipo, color, icono, orden, apibara_plataformas, activo)
  select r.id, r.clave, r.nombre, r.sustantivo, r.genero, r.tipo, r.color, r.icono, r.orden, r.apibara_plataformas, r.activo
    from jsonb_populate_record(null::public.origenes, v_fila_del_origen) r
  on conflict (clave) do nothing;
  if not exists (select 1 from public.origenes where id = v_origen and clave = 'subasta_usa') then
    raise exception 'El origen «subasta_usa» de seed.sql no tiene el id de la demo (%): pónselo.', v_origen;
  end if;
  if exists (select 1 from public.formulas where origen_id = v_origen) then return; end if;

  -- Las tablas de referencia, con sus filas.
  v_tablas := $j$[
    {
      "id": "4618f7c3-545b-428f-a67e-10a5878cb103",
      "nota": null,
      "clave": "comision_por_variante",
      "filas": [
        {"id":"6ce4af49-a2df-4c96-9f53-9c814c2971fc","orden":0,"activa":true,"valores":{"monto":400,"variante":"moto"}},
        {"id":"d7d01dd2-ade9-47d9-ba67-bc29e6b8f269","orden":1,"activa":true,"valores":{"monto":500,"variante":"gasolina"}},
        {"id":"3ec90108-81fe-4c54-87f5-6b9c8a16059f","orden":2,"activa":true,"valores":{"monto":400,"variante":"chile"}},
        {"id":"a0c2bb66-72f5-4b90-bd3d-3c6868c98ff3","orden":3,"activa":true,"valores":{"monto":500,"variante":"hibrido"}}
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
      "id": "cf49681d-c605-4d22-beba-154229f9f472",
      "nota": null,
      "clave": "depreciacion",
      "filas": [
        {"id":"7a37e030-a1dc-4d34-bf75-e6dc9adbce04","orden":0,"activa":true,"valores":{"anio":2018,"factor":0.328}},
        {"id":"611df3cb-8243-428a-a15b-5b28bee16f86","orden":1,"activa":true,"valores":{"anio":2019,"factor":0.328}},
        {"id":"be19b8ac-e218-4d61-81e4-8ce19127a8d1","orden":2,"activa":true,"valores":{"anio":2020,"factor":0.328}},
        {"id":"8bb558c7-f9d8-47e3-b5ec-362979e45709","orden":3,"activa":true,"valores":{"anio":2021,"factor":0.328}},
        {"id":"db2c18bc-324e-40dc-a133-80c01e09f7ed","orden":4,"activa":true,"valores":{"anio":2022,"factor":0.41}},
        {"id":"29071909-f86a-478e-b63a-40afd25107e0","orden":5,"activa":true,"valores":{"anio":2023,"factor":0.512}},
        {"id":"a9c98c56-081a-431c-8a9f-778db6eaf1ed","orden":6,"activa":true,"valores":{"anio":2024,"factor":0.64}},
        {"id":"6310028c-c84e-43c3-933f-f279757a7353","orden":7,"activa":true,"valores":{"anio":2025,"factor":0.8}},
        {"id":"80f78ec8-983e-41e6-8a93-d0c5739c7afd","orden":8,"activa":true,"valores":{"anio":2026,"factor":1}}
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
      "id": "51191dba-1cf6-4417-8e6b-f94abf5dccba",
      "nota": null,
      "clave": "transporte_usa_bolivia",
      "filas": [
        {"id":"dca8bbe4-b72f-44f1-838c-39b4f5eb79f4","orden":0,"activa":true,"valores":{"tipo":"autos","cliente":3000,"oficina":2700}},
        {"id":"0f692cfd-fe21-463a-84e3-e05455cd8878","orden":1,"activa":true,"valores":{"tipo":"vagonetas_medianas","cliente":3600,"oficina":3300}},
        {"id":"4fd71f54-f4a3-443c-af1f-3f33cf0cc20e","orden":2,"activa":true,"valores":{"tipo":"vagonetas_grandes","cliente":3700,"oficina":3400}},
        {"id":"36d91bb5-ce7a-4d7b-8acc-3cb65c056629","orden":3,"activa":true,"valores":{"tipo":"camionetas_medianas","cliente":3700,"oficina":3400}},
        {"id":"d1396bce-bdf3-47d6-b9ed-04f4b620244d","orden":4,"activa":true,"valores":{"tipo":"camionetas_grandes","cliente":4000,"oficina":3700}},
        {"id":"216962a7-a5eb-4a3d-a77f-4975d783475a","orden":5,"activa":true,"valores":{"tipo":"utv","cliente":3000,"oficina":2700}},
        {"id":"a9a33b3c-1b6c-47ed-916c-478d24d48981","orden":6,"activa":true,"valores":{"tipo":"atv","cliente":null,"oficina":null}},
        {"id":"d1a7d367-aaf2-4ec9-9629-f64a7255a385","orden":7,"activa":true,"valores":{"tipo":"motos","cliente":null,"oficina":null}}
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
      "id": "f3e5b52e-3e7c-4792-b1ba-bcd4ec35f85f",
      "nota": null,
      "clave": "transporte_usa_chile",
      "filas": [
        {"id":"be076ee9-8686-4aa4-bb3a-18deea0537a0","orden":0,"activa":true,"valores":{"tipo":"autos","cliente":2700,"oficina":2400}},
        {"id":"a32063ba-919a-4456-883c-ccd5cec1bf70","orden":1,"activa":true,"valores":{"tipo":"vagonetas_medianas","cliente":3300,"oficina":3000}},
        {"id":"9150edd1-03f0-4033-9740-d09a304207f8","orden":2,"activa":true,"valores":{"tipo":"vagonetas_grandes","cliente":3400,"oficina":3100}},
        {"id":"64a5513f-bdfa-482c-ba20-a83a6e618b3f","orden":3,"activa":true,"valores":{"tipo":"camionetas_medianas","cliente":3400,"oficina":3100}},
        {"id":"20f1fe2f-b003-44f3-ae08-deca3bb9ee9f","orden":4,"activa":true,"valores":{"tipo":"camionetas_grandes","cliente":3700,"oficina":3400}},
        {"id":"78af984f-33a9-4c1d-aa47-cb6560964508","orden":5,"activa":true,"valores":{"tipo":"utv","cliente":2700,"oficina":2400}},
        {"id":"4ec8ab00-bda2-4a22-9141-d99fff8fe26f","orden":6,"activa":true,"valores":{"tipo":"atv","cliente":null,"oficina":null}},
        {"id":"deff69cb-2b27-4baf-98c1-aa7b4f4e75a9","orden":7,"activa":true,"valores":{"tipo":"motos","cliente":null,"oficina":null}}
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
    "formula_del_origen": {"id":"acf869d7-024e-49d8-93a9-410ce4c067c2","nombre":"Fórmula"},
    "formula": {"id":"10ebcc8b-ee42-4776-99b2-949ff9be48bb","nota":"+ oficial"},
    "tarjeta": {"id":"1512f598-199b-4b00-a17d-f68fbdd74a76","nota":"modificación de colores"}
  }$j$;
  v_def := $j${
    "nodos": [
      {"id":"variante","tipo":"opcion","etiqueta":"Variante","opciones":[{"clave":"moto","titulo":"COTIZACIÓN MOTO EEUU - BOLIVIA","etiqueta":"Moto"},{"clave":"gasolina","titulo":"COTIZACIÓN VEHÍCULOS A GASOLINA EEUU - BOL","etiqueta":"Auto gasolina"},{"clave":"chile","titulo":"COTIZACIÓN VEHÍCULOS EEUU - CHILE","etiqueta":"USA → Chile"},{"clave":"hibrido","titulo":"COTIZACIÓN HÍBRIDOS Y ELÉCTRICOS EEUU - BOL","etiqueta":"Híbrido / eléctrico"}],"por_defecto":"gasolina"},
      {"id":"tc_oficial","tipo":"tipo_cambio","clave":"oficial","formato":"raw","etiqueta":"TC oficial"},
      {"id":"tc_paralelo","tipo":"tipo_cambio","clave":"paralelo","formato":"raw","etiqueta":"TC paralelo"},
      {"id":"tc_unificado","tipo":"tipo_cambio","clave":"unificado","formato":"raw","etiqueta":"Dólar unificado"},
      {"id":"anio","tipo":"campo_vehiculo","campo":"anio","formato":"raw","etiqueta":"Año"},
      {"id":"cuenta_especial_usa","tipo":"bandera","formato":"raw","etiqueta":"Cuenta especial USA"},
      {"id":"mostrar_garantia","tipo":"bandera","formato":"raw","etiqueta":"Mostrar garantía de participación"},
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
      {"de":["remate"],"id":"garantia","op":"porcentaje_de","pct":"garantia_pct","tipo":"calculo","salida":"aparte","etiqueta":"Garantía de participación","condicion":"mostrar_garantia"},
      {"de":["remate","fees","transferencia","cuenta_especial","grua","transporte_bolivia","transporte_chile","comision","documentacion","export","nacionalizacion"],"id":"total","op":"suma","tipo":"calculo","salida":"total","formato":"usd","etiqueta":"TOTAL","descripcion":"Todo con papeles, fuera de Aduana Nacional Cochabamba (No incluye reparación)"}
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
    "ga_pct": 0.05,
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
    "avanzado": {
      "fila": 2
    },
    "cabecera": {
      "modos": [{"clave":"paralelo","nombre":"Paralelo","buckets":[{"nodo":"tc_paralelo","bucket":"exterior"},{"nodo":"tc_oficial","bucket":"aduana"}],"total_en":"tc_paralelo"},{"clave":"unificado","nombre":"Unificado","buckets":[{"nodo":"tc_unificado","bucket":"exterior"},{"nodo":"tc_unificado","bucket":"aduana"}],"total_en":"tc_unificado"},{"clave":"aduana","nombre":"Aduana","buckets":[{"nodo":"tc_oficial","bucket":"aduana"},{"nodo":"tc_oficial","bucket":"exterior"}],"total_en":"tc_oficial"}],
      "ver_total_bs": true
    },
    "secciones": [
      {"id":"hoja","ancho":12,"items":[{"nodo":"tc_unificado","tipo":"celda","ancho":3,"letra":"chica","posicion":{"fila":1,"columna":1}},{"nodo":"tc_paralelo","tipo":"celda","ancho":3,"letra":"chica","posicion":{"fila":1,"columna":4}},{"nodo":"remate","tipo":"celda","ancho":6,"posicion":{"fila":1,"columna":7}},{"nodo":"tc_oficial","tipo":"celda","ancho":6,"posicion":{"fila":2,"columna":1}},{"nodo":"cuenta_especial_usa","tipo":"interruptor","ancho":6,"efecto":"habilita","posicion":{"fila":2,"columna":7}},{"nodo":"valor_tabla","tipo":"celda","ancho":"mitad","posicion":{"fila":3,"columna":1}},{"nodo":"cuenta_especial","tipo":"celda","ancho":6,"posicion":{"fila":3,"columna":7}},{"nodo":"factor_dp","tipo":"celda","ancho":"mitad","ayuda":{"tabla":"depreciacion"},"posicion":{"fila":4,"columna":1}},{"nodo":"fees","tipo":"celda","ancho":"mitad","posicion":{"fila":4,"columna":7},"secundario":"porcentaje"},{"nodo":"factor_dp","tipo":"atajos","ancho":6,"filas":5,"columna":"anio","posicion":{"fila":5,"columna":1}},{"nodo":"transferencia","tipo":"celda","ancho":"mitad","posicion":{"fila":5,"columna":7},"secundario":"porcentaje"},{"nodo":"variante","tipo":"variante","ancho":6,"posicion":{"fila":6,"columna":7}},{"nodo":"grua","tipo":"celda","ancho":3,"posicion":{"fila":7,"columna":7}},{"nodo":"comision","tipo":"celda","ancho":3,"posicion":{"fila":7,"columna":10}},{"nodo":"transporte_bolivia","tipo":"celda","ancho":3,"ayuda":{"tabla":"transporte_usa_bolivia"},"posicion":{"fila":8,"columna":7}},{"nodo":"transporte_chile","tipo":"celda","ancho":3,"ayuda":{"tabla":"transporte_usa_chile"},"posicion":{"fila":8,"columna":10}},{"nodo":"mostrar_garantia","tipo":"interruptor","ancho":6,"efecto":"habilita","posicion":{"fila":9,"columna":1}},{"nodo":"documentacion","tipo":"celda","ancho":"mitad","posicion":{"fila":9,"columna":7}},{"nodo":"garantia","tipo":"celda","ancho":6,"posicion":{"fila":10,"columna":1},"secundario":"porcentaje"},{"nodo":"export","tipo":"celda","ancho":"mitad","posicion":{"fila":10,"columna":7}},{"nodo":"total","tipo":"subtotal","ancho":6,"letra":"grande","enfasis":"fuerte","posicion":{"fila":11,"columna":1}},{"nodo":"nacionalizacion","tipo":"celda","ancho":6,"posicion":{"fila":11,"columna":7}},{"nodo":"iva","tipo":"celda","ancho":"tercio","posicion":{"fila":12,"columna":1},"secundario":"porcentaje"},{"nodo":"ga","tipo":"celda","ancho":"tercio","posicion":{"fila":12,"columna":5},"secundario":"porcentaje"},{"nodo":"ice","tipo":"celda","ancho":"tercio","posicion":{"fila":12,"columna":9},"secundario":"porcentaje"}],"letra":"chica","titulo":"Hoja","densidad":"compacta","posicion":{"fila":1,"columna":1},"separacion":"chica","presentacion":"principal"},
      {"id":"cif","items":[{"nodo":"total_impuesto","tipo":"subtotal","posicion":{"fila":1,"columna":1}},{"nodo":"flete","tipo":"celda","ancho":6,"posicion":{"fila":2,"columna":1}},{"nodo":"seguro","tipo":"celda","ancho":"mitad","posicion":{"fila":2,"columna":7},"secundario":"porcentaje"},{"nodo":"gasto_puerto","tipo":"celda","ancho":"tercio","posicion":{"fila":3,"columna":1}},{"nodo":"gasto_taller","tipo":"celda","ancho":"tercio","posicion":{"fila":3,"columna":5}},{"nodo":"utilidad","tipo":"celda","ancho":"tercio","posicion":{"fila":3,"columna":9}},{"nodo":"cif","tipo":"subtotal","posicion":{"fila":4,"columna":1}},{"nodo":"factura_taller","tipo":"celda","ancho":4,"posicion":{"fila":5,"columna":1}},{"nodo":"agencia","tipo":"celda","ancho":"tercio","posicion":{"fila":5,"columna":5}},{"nodo":"gas_sao","tipo":"celda","ancho":"tercio","posicion":{"fila":5,"columna":9}},{"nodo":"factura_venta","tipo":"celda","ancho":6,"posicion":{"fila":6,"columna":1}},{"nodo":"almacenaje_salida","tipo":"celda","ancho":6,"posicion":{"fila":6,"columna":7}},{"nodo":"total_gastos","tipo":"subtotal","posicion":{"fila":7,"columna":1}}],"letra":"chica","titulo":"Principal","relleno":"chico","densidad":"compacta","posicion":{"fila":1,"columna":1},"separacion":"chica","presentacion":"avanzado"},
      {"id":"seccion_3","items":[{"nodo":"fob","tipo":"celda","ancho":6,"posicion":{"fila":1,"columna":1}},{"nodo":"almacenaje","tipo":"celda","ancho":"mitad","posicion":{"fila":1,"columna":7}}],"titulo":"Extras","posicion":{"fila":2,"columna":1},"presentacion":"avanzado"}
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
      {"id":"vehiculo","alto":40,"ocultar_si":"nunca"},
      {"id":"cabecera","alto":40,"ocultar_si":"nunca"},
      {"id":"n_remate","alto":40,"nodo":"remate","ocultar_si":"no_aplica"},
      {"id":"n_fees","alto":40,"nodo":"fees","ocultar_si":"no_aplica"},
      {"id":"n_transferencia","alto":40,"nodo":"transferencia","ocultar_si":"no_aplica"},
      {"id":"n_cuenta_especial","alto":25,"nodo":"cuenta_especial","ocultar_si":"no_aplica"},
      {"id":"n_grua","alto":40,"nodo":"grua","ocultar_si":"no_aplica"},
      {"id":"n_transporte_bolivia","alto":40,"nodo":"transporte_bolivia","ocultar_si":"no_aplica"},
      {"id":"n_transporte_chile","alto":25,"nodo":"transporte_chile","ocultar_si":"no_aplica"},
      {"id":"n_comision","alto":40,"nodo":"comision","ocultar_si":"no_aplica"},
      {"id":"n_documentacion","alto":40,"nodo":"documentacion","ocultar_si":"no_aplica"},
      {"id":"n_export","alto":25,"nodo":"export","ocultar_si":"no_aplica"},
      {"id":"n_nacionalizacion","alto":40,"nodo":"nacionalizacion","ocultar_si":"no_aplica"},
      {"id":"total","alto":72,"ocultar_si":"nunca"},
      {"id":"a_garantia","alto":25,"nodo":"garantia","ocultar_si":"no_aplica"},
      {"id":"nota","alto":36,"ocultar_si":"nunca"},
      {"id":"f1","alto":36,"ocultar_si":"nunca"}
    ],
    "forma": 2,
    "celdas": [
      {"id":"c_cabecera_tipo_cambio","fila":"cabecera","estilo":{"bordes":{"todos":"fino"},"tamano":11,"alinear":"centro","negrita":true},"columna":"tipo_cambio","contenido":{"tipo":"texto","texto":"Tipo de cambio"}},
      {"id":"c_cabecera_plazo","fila":"cabecera","estilo":{"bordes":{"todos":"fino"},"tamano":11,"alinear":"centro","negrita":true},"columna":"plazo","contenido":{"tipo":"texto","texto":"Plazo"}},
      {"id":"c_n_remate_concepto","fila":"n_remate","estilo":{"fondo":"verde","bordes":{"todos":"fino"},"tamano":16,"negrita":true},"columna":"concepto","contenido":{"nodo":"remate","tipo":"dato","mostrar":"etiqueta"},"abarca_columnas":2},
      {"id":"c_n_remate_monto","fila":"n_remate","estilo":{"fondo":"verde","bordes":{"todos":"fino"},"tamano":16,"alinear":"derecha","negrita":true},"columna":"monto","contenido":{"nodo":"remate","tipo":"dato","mostrar":"monto"}},
      {"id":"c_n_remate_leyenda","fila":"n_remate","estilo":{"fondo":"verde","bordes":{"todos":"fino"},"tamano":14,"negrita":true},"columna":"leyenda","contenido":{"nodo":"remate","tipo":"dato","mostrar":"descripcion"}},
      {"id":"c_n_remate_tipo_cambio","fila":"n_remate","estilo":{"fondo":"verde","bordes":{"todos":"fino"},"tamano":14,"alinear":"centro","negrita":true},"columna":"tipo_cambio","contenido":{"nodo":"remate","tipo":"dato","mostrar":"tc_nombre"},"abarca_filas":4},
      {"id":"c_n_remate_plazo","fila":"n_remate","estilo":{"fondo":"verde","bordes":{"todos":"fino"},"tamano":14,"alinear":"centro","negrita":true},"columna":"plazo","contenido":{"nodo":"remate","tipo":"dato","mostrar":"plazo"},"abarca_filas":4},
      {"id":"c_n_fees_concepto","fila":"n_fees","estilo":{"fondo":"verde","bordes":{"todos":"fino"},"tamano":16,"negrita":true},"columna":"concepto","contenido":{"nodo":"fees","tipo":"dato","mostrar":"etiqueta"},"abarca_columnas":2},
      {"id":"c_n_fees_monto","fila":"n_fees","estilo":{"fondo":"verde","bordes":{"todos":"fino"},"tamano":16,"alinear":"derecha","negrita":true},"columna":"monto","contenido":{"nodo":"fees","tipo":"dato","mostrar":"monto"}},
      {"id":"c_n_fees_leyenda","fila":"n_fees","estilo":{"fondo":"verde","bordes":{"todos":"fino"},"tamano":14,"negrita":true},"columna":"leyenda","contenido":{"nodo":"fees","tipo":"dato","mostrar":"descripcion"}},
      {"id":"c_n_transferencia_concepto","fila":"n_transferencia","estilo":{"fondo":"verde","bordes":{"todos":"fino"},"tamano":16,"negrita":true},"columna":"concepto","contenido":{"nodo":"transferencia","tipo":"dato","mostrar":"etiqueta"},"abarca_columnas":2},
      {"id":"c_n_transferencia_monto","fila":"n_transferencia","estilo":{"fondo":"verde","bordes":{"todos":"fino"},"tamano":16,"alinear":"derecha","negrita":true},"columna":"monto","contenido":{"nodo":"transferencia","tipo":"dato","mostrar":"monto"}},
      {"id":"c_n_transferencia_leyenda","fila":"n_transferencia","estilo":{"fondo":"verde","bordes":{"todos":"fino"},"tamano":14,"negrita":true},"columna":"leyenda","contenido":{"tipo":"texto","partes":["Comisión giro ",{"nodo":"transferencia","tipo":"dato","mostrar":"porcentaje"}]}},
      {"id":"c_n_cuenta_especial_concepto","fila":"n_cuenta_especial","estilo":{"fondo":"verde","bordes":{"todos":"fino"},"tamano":16,"negrita":true},"columna":"concepto","contenido":{"nodo":"cuenta_especial","tipo":"dato","mostrar":"etiqueta"}},
      {"id":"c_n_cuenta_especial_monto","fila":"n_cuenta_especial","estilo":{"fondo":"verde","bordes":{"todos":"fino"},"tamano":16,"alinear":"derecha","negrita":true},"columna":"monto","contenido":{"nodo":"cuenta_especial","tipo":"dato","mostrar":"monto"}},
      {"id":"c_n_cuenta_especial_leyenda","fila":"n_cuenta_especial","estilo":{"fondo":"verde","bordes":{"todos":"fino"},"tamano":14,"negrita":true},"columna":"leyenda","contenido":{"nodo":"cuenta_especial","tipo":"dato","mostrar":"descripcion"}},
      {"id":"c_n_grua_concepto","fila":"n_grua","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"tamano":16,"negrita":true},"columna":"concepto","contenido":{"nodo":"grua","tipo":"dato","mostrar":"etiqueta"},"abarca_columnas":2},
      {"id":"c_n_grua_monto","fila":"n_grua","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"tamano":16,"alinear":"derecha","negrita":true},"columna":"monto","contenido":{"nodo":"grua","tipo":"dato","mostrar":"monto"}},
      {"id":"c_n_grua_leyenda","fila":"n_grua","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"tamano":14,"negrita":true},"columna":"leyenda","contenido":{"nodo":"grua","tipo":"dato","mostrar":"descripcion"}},
      {"id":"c_n_grua_tipo_cambio","fila":"n_grua","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"tamano":14,"alinear":"centro","negrita":true},"columna":"tipo_cambio","contenido":{"nodo":"grua","tipo":"dato","mostrar":"tc_nombre"},"abarca_filas":6},
      {"id":"c_n_grua_plazo","fila":"n_grua","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"tamano":14,"alinear":"centro","negrita":true},"columna":"plazo","contenido":{"nodo":"grua","tipo":"dato","mostrar":"plazo"},"abarca_filas":6},
      {"id":"c_n_transporte_bolivia_concepto","fila":"n_transporte_bolivia","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"tamano":16,"negrita":true},"columna":"concepto","contenido":{"nodo":"transporte_bolivia","tipo":"dato","mostrar":"etiqueta"},"abarca_columnas":2},
      {"id":"c_n_transporte_bolivia_monto","fila":"n_transporte_bolivia","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"tamano":16,"alinear":"derecha","negrita":true},"columna":"monto","contenido":{"nodo":"transporte_bolivia","tipo":"dato","mostrar":"monto"}},
      {"id":"c_n_transporte_bolivia_leyenda","fila":"n_transporte_bolivia","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"tamano":14,"negrita":true},"columna":"leyenda","contenido":{"nodo":"transporte_bolivia","tipo":"dato","mostrar":"descripcion"}},
      {"id":"c_n_transporte_chile_concepto","fila":"n_transporte_chile","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"tamano":16,"negrita":true},"columna":"concepto","contenido":{"nodo":"transporte_chile","tipo":"dato","mostrar":"etiqueta"}},
      {"id":"c_n_transporte_chile_monto","fila":"n_transporte_chile","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"tamano":16,"alinear":"derecha","negrita":true},"columna":"monto","contenido":{"nodo":"transporte_chile","tipo":"dato","mostrar":"monto"}},
      {"id":"c_n_transporte_chile_leyenda","fila":"n_transporte_chile","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"tamano":14,"negrita":true},"columna":"leyenda","contenido":{"nodo":"transporte_chile","tipo":"dato","mostrar":"descripcion"}},
      {"id":"c_n_comision_concepto","fila":"n_comision","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"tamano":16,"negrita":true},"columna":"concepto","contenido":{"nodo":"comision","tipo":"dato","mostrar":"etiqueta"},"abarca_columnas":2},
      {"id":"c_n_comision_monto","fila":"n_comision","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"tamano":16,"alinear":"derecha","negrita":true},"columna":"monto","contenido":{"nodo":"comision","tipo":"dato","mostrar":"monto"}},
      {"id":"c_n_comision_leyenda","fila":"n_comision","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"tamano":14,"negrita":true},"columna":"leyenda","contenido":{"nodo":"comision","tipo":"dato","mostrar":"descripcion"}},
      {"id":"c_n_documentacion_concepto","fila":"n_documentacion","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"tamano":16,"negrita":true},"columna":"concepto","contenido":{"nodo":"documentacion","tipo":"dato","mostrar":"etiqueta"},"abarca_columnas":2},
      {"id":"c_n_documentacion_monto","fila":"n_documentacion","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"tamano":16,"alinear":"derecha","negrita":true},"columna":"monto","contenido":{"nodo":"documentacion","tipo":"dato","mostrar":"monto"}},
      {"id":"c_n_documentacion_leyenda","fila":"n_documentacion","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"tamano":14,"negrita":true},"columna":"leyenda","contenido":{"nodo":"documentacion","tipo":"dato","mostrar":"descripcion"}},
      {"id":"c_n_export_concepto","fila":"n_export","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"tamano":16,"negrita":true},"columna":"concepto","contenido":{"nodo":"export","tipo":"dato","mostrar":"etiqueta"}},
      {"id":"c_n_export_monto","fila":"n_export","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"tamano":16,"alinear":"derecha","negrita":true},"columna":"monto","contenido":{"nodo":"export","tipo":"dato","mostrar":"monto"}},
      {"id":"c_n_export_leyenda","fila":"n_export","estilo":{"fondo":"amarillo","bordes":{"todos":"fino"},"tamano":14,"negrita":true},"columna":"leyenda","contenido":{"nodo":"export","tipo":"dato","mostrar":"descripcion"}},
      {"id":"c_n_nacionalizacion_concepto","fila":"n_nacionalizacion","estilo":{"fondo":"naranja","bordes":{"todos":"fino"},"tamano":16,"negrita":true},"columna":"concepto","contenido":{"nodo":"nacionalizacion","tipo":"dato","mostrar":"etiqueta"},"abarca_columnas":2},
      {"id":"c_n_nacionalizacion_monto","fila":"n_nacionalizacion","estilo":{"fondo":"naranja","bordes":{"todos":"fino"},"tamano":16,"alinear":"derecha","negrita":true},"columna":"monto","contenido":{"nodo":"nacionalizacion","tipo":"dato","mostrar":"monto"}},
      {"id":"c_n_nacionalizacion_leyenda","fila":"n_nacionalizacion","estilo":{"fondo":"naranja","bordes":{"todos":"fino"},"tamano":14,"negrita":true},"columna":"leyenda","contenido":{"nodo":"nacionalizacion","tipo":"dato","mostrar":"descripcion"}},
      {"id":"c_n_nacionalizacion_tipo_cambio","fila":"n_nacionalizacion","estilo":{"fondo":"naranja","bordes":{"todos":"fino"},"tamano":14,"alinear":"centro","negrita":true},"columna":"tipo_cambio","contenido":{"nodo":"nacionalizacion","tipo":"dato","mostrar":"tc_nombre"}},
      {"id":"c_n_nacionalizacion_plazo","fila":"n_nacionalizacion","estilo":{"fondo":"naranja","bordes":{"todos":"fino"},"tamano":14,"alinear":"centro","negrita":true},"columna":"plazo","contenido":{"nodo":"nacionalizacion","tipo":"dato","mostrar":"plazo"}},
      {"id":"c_total_monto","fila":"total","estilo":{"bordes":{"todos":"fino"},"tamano":18,"alinear":"derecha","negrita":true},"columna":"monto","contenido":{"nodo":"total","tipo":"dato","mostrar":"monto"}},
      {"id":"c_total_leyenda","fila":"total","estilo":{"bordes":{"todos":"fino"},"tamano":11},"columna":"leyenda","contenido":{"tipo":"texto","texto":"Todo con papeles, fuera de Aduana Nacional Cochabamba (No incluye reparación)"}},
      {"id":"c_a_garantia_grupo","fila":"a_garantia","estilo":{"bordes":{"todos":"fino"}},"columna":"concepto","contenido":{"tipo":"texto","texto":"GARANTÍA PARA LA PARTICIPACIÓN"}},
      {"id":"c_a_garantia_monto","fila":"a_garantia","estilo":{"bordes":{"todos":"fino"},"alinear":"derecha"},"columna":"monto","contenido":{"nodo":"garantia","tipo":"dato","mostrar":"monto"}},
      {"id":"c_nota_grupo","fila":"nota","estilo":{"tamano":14,"cursiva":true},"columna":"concepto","contenido":{"tipo":"texto","texto":"Nota: Esta es una cotización referencial; los montos pueden variar con el tipo de cambio."},"abarca_columnas":6},
      {"id":"c1","fila":"total","estilo":{"bordes":{"todos":"fino"},"tamano":18,"negrita":true},"columna":"concepto","contenido":{"tipo":"texto","texto":"TOTAL DÓLARES"},"abarca_columnas":2},
      {"id":"c3","fila":"cabecera","estilo":{"fondo":"azul","bordes":{"todos":"fino"},"tamano":18,"alinear":"centro","negrita":true},"columna":"concepto","contenido":{"tipo":"respaldo","datos":[{"tipo":"dato","variable":"vehiculo_titulo"},{"tipo":"dato","variable":"titulo"}]},"abarca_columnas":4},
      {"id":"c2","fila":"total","estilo":{"alinear":"centro"},"columna":"tipo_cambio","contenido":{"tipo":"logo"},"abarca_columnas":2},
      {"id":"c7","fila":"vehiculo","estilo":{"tamano":16,"alinear":"centro","negrita":true},"columna":"monto","contenido":{"tipo":"dato","variable":"titulo_opcion"},"abarca_columnas":2},
      {"id":"c9","fila":"vehiculo","estilo":{"tamano":16,"negrita":true},"columna":"concepto","contenido":{"tipo":"dato","variable":"numero"}},
      {"id":"c6","fila":"vehiculo","estilo":{"tamano":16,"negrita":true},"columna":"k1","contenido":{"tipo":"dato","variable":"fecha_larga"}},
      {"id":"c5","fila":"vehiculo","estilo":{"tamano":16,"negrita":true},"columna":"tipo_cambio","contenido":{"tipo":"dato","variable":"asesor_nombre"},"abarca_columnas":2},
      {"id":"c4","fila":"n_cuenta_especial","estilo":{"tamano":16,"negrita":true},"columna":"k1","contenido":{"tipo":"vacio"}},
      {"id":"c8","fila":"n_transporte_chile","estilo":{"tamano":16,"negrita":true},"columna":"k1","contenido":{"tipo":"vacio"}},
      {"id":"ca","fila":"n_export","estilo":{"tamano":16,"negrita":true},"columna":"k1","contenido":{"tipo":"vacio"}}
    ],
    "columnas": [
      {"id":"concepto","ancho":128},
      {"id":"k1","ancho":245},
      {"id":"monto","ancho":195},
      {"id":"leyenda","ancho":390},
      {"id":"tipo_cambio","ancho":148},
      {"id":"plazo","ancho":148}
    ]
  }$j$;
  -- La tarjeta publicada de esa fórmula del origen (versión 1), validada contra la fórmula, su hoja y su visibilidad como al publicarla.
  perform public.validar_plantilla(v_tarjeta, v_def, v_diseno, v_visibilidad, array(select t.clave from public.tonos t));
  insert into public.plantillas_tarjeta (id, origen_id, formula_del_origen_id, version, estado, definicion, nota, publicado_en)
  values ((v_versiones #>> '{tarjeta,id}')::uuid, v_origen, (v_versiones #>> '{formula_del_origen,id}')::uuid, 1, 'publicada', v_tarjeta,
          v_versiones #>> '{tarjeta,nota}', now());
end $$;
