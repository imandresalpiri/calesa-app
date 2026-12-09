-- La configuración del cotizador de una base (la demo enlazada, la local o PGlite), en una fila `doc` (texto JSON): sólo `select`, nunca escribe.
-- La lee `scripts/semilla-cotizador.mjs` y la convierte en `supabase/semillas/cotizador-*.sql` (`escribir.mjs`). Sin fechas ni personas; el orden
-- lo pone `escribir.mjs`. Usa sólo columnas que existen en la demo y en `main`: una columna nueva entra en las dos o no entra.
select jsonb_build_object(
  'origenes', coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', o.id, 'clave', o.clave, 'nombre', o.nombre, 'sustantivo', o.sustantivo, 'genero', o.genero, 'tipo', o.tipo,
      'color', o.color, 'icono', o.icono, 'orden', o.orden, 'apibara_plataformas', o.apibara_plataformas, 'activo', o.activo,
      -- La fórmula del origen activa (formulas_del_origen_activa_unica) y su publicada: la que se cotiza hoy.
      'formula_del_origen', (
        select jsonb_build_object('id', d.id, 'nombre', d.nombre)
          from public.formulas_del_origen d where d.origen_id = o.id and d.activa),
      'formula', (
        select jsonb_build_object('id', f.id, 'version', f.version, 'nota', f.nota, 'definicion', f.definicion, 'params', f.params,
                                  'diseno', f.diseno)
          from public.formulas_del_origen d join public.formulas f on f.formula_del_origen_id = d.id and f.estado = 'publicada'
         where d.origen_id = o.id and d.activa
         order by f.version desc limit 1),
      -- La tarjeta publicada de esa misma fórmula del origen (plantillas_publicada_unica).
      'tarjeta', (
        select jsonb_build_object('id', p.id, 'version', p.version, 'nota', p.nota, 'definicion', p.definicion)
          from public.formulas_del_origen d join public.plantillas_tarjeta p on p.formula_del_origen_id = d.id and p.estado = 'publicada'
         where d.origen_id = o.id and d.activa
         order by p.version desc limit 1),
      'tablas', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', t.id, 'clave', t.clave, 'nombre', t.nombre, 'descripcion', t.descripcion, 'columnas', t.columnas, 'activa', t.activa,
          'version', t.version, 'nota', t.nota,
          'filas', coalesce((
            select jsonb_agg(jsonb_build_object('id', r.id, 'valores', r.valores, 'orden', r.orden, 'activa', r.activa))
              from public.tablas_referencia_filas r where r.tabla_id = t.id), '[]'::jsonb)))
          from public.tablas_referencia t where t.origen_id = o.id), '[]'::jsonb)))
      from public.origenes o), '[]'::jsonb),
  'tonos', coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', t.id, 'clave', t.clave, 'nombre', t.nombre, 'hex', t.hex, 'claro_fondo', t.claro_fondo, 'claro_borde', t.claro_borde,
      'claro_tinta', t.claro_tinta, 'oscuro_fondo', t.oscuro_fondo, 'oscuro_borde', t.oscuro_borde, 'oscuro_tinta', t.oscuro_tinta))
      from public.tonos t), '[]'::jsonb),
  'niveles', coalesce((
    select jsonb_agg(jsonb_build_object('id', n.id, 'clave', n.clave, 'nombre', n.nombre, 'retirado', n.retirado_en is not null))
      from public.cotizaciones_niveles n), '[]'::jsonb),
  'tipos_cambio', coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', t.id, 'clave', t.clave, 'nombre', t.nombre, 'moneda_de', t.moneda_de, 'moneda_a', t.moneda_a, 'valor', t.valor,
      'es_default', t.es_default, 'activo', t.activo, 'orden', t.orden, 'en_la_barra', t.en_la_barra))
      from public.tipos_cambio t), '[]'::jsonb),
  -- Las monedas que nombra un tipo de cambio: sin ellas no se inserta.
  'monedas', coalesce((
    select jsonb_agg(jsonb_build_object(
      'codigo', m.codigo, 'nombre', m.nombre, 'simbolo', m.simbolo, 'decimales', m.decimales, 'activa', m.activa, 'orden', m.orden))
      from public.monedas m
     where m.codigo in (select t.moneda_de from public.tipos_cambio t union select t.moneda_a from public.tipos_cambio t)), '[]'::jsonb)
)::text as doc;
