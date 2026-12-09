// El SQL de cada archivo de la semilla del cotizador, a partir del documento ya ordenado y revisado (`escribir.mjs`). Puro.
import { formatear } from './json.mjs'

const GENERADO = [
  '-- Generado por `pnpm semilla:cotizador` (`scripts/semilla-cotizador.mjs`) de la configuración del cotizador de la demo: no se edita a mano.',
]

// Un bloque `v_<x> := $j$…$j$;`, con un elemento (o clave) por línea hasta `profundidad` niveles.
const bloque = (variable, valor, profundidad) =>
  `  ${variable} := $j$${formatear(valor, profundidad, '  ')}$j$;`

/** `cotizador-comun.sql`: monedas, tipos de cambio, colores y niveles. */
export function sqlComun(d) {
  return [
    ...GENERADO,
    '-- Lo común del cotizador, antes de la fórmula de cada origen: las monedas que nombran sus tipos de cambio, los tipos de cambio (con el por',
    '-- defecto y los de la barra), los colores (`tonos`) y los niveles de la hoja. En una base sin fórmulas, los colores de la migración toman los de',
    '-- la demo (por id) y los que la demo no tiene se quitan; con fórmulas, sólo se suma lo que falta. Un nivel que falta nace con sus permisos',
    '-- (`_nivel_permisos_crear()`, como en `nivel_crear()`); uno que ya está no se toca (`trg_nivel_protegido`).',
    'do $$',
    'declare v_monedas jsonb; v_tipos_cambio jsonb; v_tonos jsonb; v_niveles jsonb; v_nivel record;',
    '  v_sin_formulas boolean := not exists (select 1 from public.formulas);',
    'begin',
    bloque('v_monedas', d.monedas, 1),
    '  insert into public.monedas (codigo, nombre, simbolo, decimales, activa, orden)',
    '  select m.codigo, m.nombre, m.simbolo, m.decimales, m.activa, m.orden from jsonb_populate_recordset(null::public.monedas, v_monedas) m',
    '  on conflict do nothing;',
    '',
    bloque('v_tipos_cambio', d.tipos_cambio, 1),
    '  insert into public.tipos_cambio (id, clave, nombre, moneda_de, moneda_a, valor, es_default, activo, orden, en_la_barra)',
    '  select t.id, t.clave, t.nombre, t.moneda_de, t.moneda_a, t.valor, t.es_default, t.activo, t.orden, t.en_la_barra',
    '    from jsonb_populate_recordset(null::public.tipos_cambio, v_tipos_cambio) t',
    '  on conflict do nothing;',
    '',
    bloque('v_tonos', d.tonos, 1),
    '  insert into public.tonos (id, clave, nombre, hex, claro_fondo, claro_borde, claro_tinta, oscuro_fondo, oscuro_borde, oscuro_tinta)',
    '  select t.id, t.clave, t.nombre, t.hex, t.claro_fondo, t.claro_borde, t.claro_tinta, t.oscuro_fondo, t.oscuro_borde, t.oscuro_tinta',
    '    from jsonb_populate_recordset(null::public.tonos, v_tonos) t',
    '  on conflict (id) do update set nombre = excluded.nombre, hex = excluded.hex, claro_fondo = excluded.claro_fondo,',
    '    claro_borde = excluded.claro_borde, claro_tinta = excluded.claro_tinta, oscuro_fondo = excluded.oscuro_fondo,',
    '    oscuro_borde = excluded.oscuro_borde, oscuro_tinta = excluded.oscuro_tinta',
    '  where v_sin_formulas;',
    '  if v_sin_formulas then',
    "    delete from public.tonos t where t.id not in (select (x ->> 'id')::uuid from jsonb_array_elements(v_tonos) x);",
    '  end if;',
    '',
    bloque('v_niveles', d.niveles, 1),
    '  for v_nivel in select n.* from jsonb_to_recordset(v_niveles) n (id uuid, clave text, nombre text, retirado boolean) loop',
    '    insert into public.cotizaciones_niveles (id, clave, nombre, retirado_en)',
    '    values (v_nivel.id, v_nivel.clave, v_nivel.nombre, case when v_nivel.retirado then now() end)',
    '    on conflict do nothing;',
    '    if found then perform public._nivel_permisos_crear(v_nivel.clave, v_nivel.nombre, true); end if;',
    '  end loop;',
    'end $$;',
    '',
  ].join('\n')
}

const TABLAS = [
  '  insert into public.tablas_referencia (id, origen_id, clave, nombre, descripcion, columnas, activa, version, nota)',
  '  select t.id, v_origen, t.clave, t.nombre, t.descripcion, t.columnas, t.activa, t.version, t.nota',
  '    from jsonb_populate_recordset(null::public.tablas_referencia, v_tablas) t',
  '  on conflict do nothing;',
  '  insert into public.tablas_referencia_filas (id, tabla_id, valores, orden, activa)',
  "  select f.id, (t.x ->> 'id')::uuid, f.valores, f.orden, f.activa",
  '    from jsonb_array_elements(v_tablas) t (x)',
  "    cross join lateral jsonb_populate_recordset(null::public.tablas_referencia_filas, coalesce(t.x -> 'filas', '[]')) f",
  "   where exists (select 1 from public.tablas_referencia r where r.id = (t.x ->> 'id')::uuid and r.origen_id = v_origen)",
  '  on conflict do nothing;',
]

const FORMULA = [
  '  -- La fórmula del origen (la activa: la activa el trigger `trg_fdo_asignar` con su primera publicada) y su versión 1, publicada por el',
  '  -- mismo camino que publicar: `_preparar_publicacion()` valida la fórmula y la hoja (con los niveles y los colores de verdad) y compila la',
  '  -- visibilidad. Una forma inválida tumba el seed con su regla y su `donde`.',
  '  insert into public.formulas_del_origen (id, origen_id, nombre)',
  "  values ((v_versiones #>> '{formula_del_origen,id}')::uuid, v_origen, v_versiones #>> '{formula_del_origen,nombre}');",
  '  v_visibilidad := public._preparar_publicacion(v_def, v_params, v_diseno, false);',
  '  insert into public.formulas (id, origen_id, formula_del_origen_id, version, estado, definicion, params, diseno, visibilidad, nota, publicado_en)',
  "  values ((v_versiones #>> '{formula,id}')::uuid, v_origen, (v_versiones #>> '{formula_del_origen,id}')::uuid, 1, 'publicada', v_def, v_params,",
  "          v_diseno, v_visibilidad, v_versiones #>> '{formula,nota}', now());",
]

const TARJETA = [
  '  -- La tarjeta publicada de esa fórmula del origen (versión 1), validada contra la fórmula, su hoja y su visibilidad como al publicarla.',
  '  perform public.validar_plantilla(v_tarjeta, v_def, v_diseno, v_visibilidad, array(select t.clave from public.tonos t));',
  '  insert into public.plantillas_tarjeta (id, origen_id, formula_del_origen_id, version, estado, definicion, nota, publicado_en)',
  "  values ((v_versiones #>> '{tarjeta,id}')::uuid, v_origen, (v_versiones #>> '{formula_del_origen,id}')::uuid, 1, 'publicada', v_tarjeta,",
  "          v_versiones #>> '{tarjeta,nota}', now());",
]

function explicacion(o, v) {
  const l = [
    `-- ${o.clave}: su fórmula activa (la versión publicada, sembrada como versión 1) con su hoja, su tarjeta publicada y sus tablas de referencia,`,
    '-- con los ids de la demo (una URL guardada sirve en las dos). Un origen que ya tiene fórmula no se toca. El origen nace en seed.sql (lo',
    '-- necesitan los flujos): acá sólo se suma si falta, y falla si seed.sql le dio otro id.',
    '-- El logo de la empresa vive en Storage: la semilla no lo trae y la tarjeta dibuja el de fábrica.',
  ]
  if (!v.formula)
    l.push(`-- ${o.clave}: la demo no tiene fórmula publicada; se siembra sin fórmula.`)
  else if (!v.tarjeta)
    l.push(`-- ${o.clave}: la demo no tiene tarjeta publicada; se dibuja la de por omisión.`)
  return l
}

/** `cotizador-<origen>.sql`: el origen si falta, sus tablas de referencia, su fórmula y su tarjeta. */
export function sqlDelOrigen(o, fila, v) {
  const variables = ['v_fila_del_origen', 'v_tablas']
  if (v.formula) variables.push('v_versiones', 'v_def', 'v_params', 'v_diseno', 'v_visibilidad')
  if (v.tarjeta) variables.push('v_tarjeta')
  return [
    ...GENERADO,
    ...explicacion(o, v),
    'do $$',
    `declare v_origen uuid := '${o.id}'; ${variables.join(' jsonb; ')} jsonb;`,
    'begin',
    bloque('v_fila_del_origen', fila, 1),
    '  insert into public.origenes (id, clave, nombre, sustantivo, genero, tipo, color, icono, orden, apibara_plataformas, activo)',
    '  select r.id, r.clave, r.nombre, r.sustantivo, r.genero, r.tipo, r.color, r.icono, r.orden, r.apibara_plataformas, r.activo',
    '    from jsonb_populate_record(null::public.origenes, v_fila_del_origen) r',
    '  on conflict (clave) do nothing;',
    `  if not exists (select 1 from public.origenes where id = v_origen and clave = '${o.clave}') then`,
    `    raise exception 'El origen «${o.clave}» de seed.sql no tiene el id de la demo (%): pónselo.', v_origen;`,
    '  end if;',
    '  if exists (select 1 from public.formulas where origen_id = v_origen) then return; end if;',
    '',
    '  -- Las tablas de referencia, con sus filas.',
    bloque('v_tablas', o.tablas, 3),
    ...TABLAS,
    ...(v.formula
      ? [
          '',
          bloque('v_versiones', v, 1),
          bloque('v_def', o.formula.definicion, 2),
          bloque('v_params', o.formula.params, 2),
          bloque('v_diseno', o.formula.diseno, 2),
          ...FORMULA,
        ]
      : []),
    ...(v.tarjeta ? ['', bloque('v_tarjeta', o.tarjeta.definicion, 2), ...TARJETA] : []),
    'end $$;',
    '',
  ].join('\n')
}

/** `cotizador-<origen>-tabla-<clave>.sql`: las filas de una tabla de más de `TOPE_DE_FILAS`, después del archivo de su origen. */
export function sqlDeLaTablaGrande(origen, t) {
  return [
    ...GENERADO,
    `-- ${origen}: las filas de la tabla de referencia «${t.clave}», que pasan de 2.000 y van en su propio archivo, después del de su origen.`,
    '-- Sólo si la tabla existe y no tiene filas.',
    'do $$',
    `declare v_tabla uuid := '${t.id}'; v_filas jsonb;`,
    'begin',
    '  if not exists (select 1 from public.tablas_referencia where id = v_tabla)',
    '     or exists (select 1 from public.tablas_referencia_filas where tabla_id = v_tabla) then return; end if;',
    bloque('v_filas', t.filas, 1),
    '  insert into public.tablas_referencia_filas (id, tabla_id, valores, orden, activa)',
    '  select f.id, v_tabla, f.valores, f.orden, f.activa from jsonb_populate_recordset(null::public.tablas_referencia_filas, v_filas) f',
    '  on conflict do nothing;',
    'end $$;',
    '',
  ].join('\n')
}
