-- La acción rápida de cada persona (docs/GLOSARIO.md › «Acción rápida»): la clave de «Nuevo» que hace el botón de arriba del menú lateral.
-- Vive en preferencias_usuario (clave menu.accion_rapida; sin fila = la primera que puede). Sólo admite una de las claves de «Nuevo»
-- (src/shared/lib/claves-de-nuevo.ts): si «Nuevo» suma una, esta lista y la de ese archivo cambian juntas.

alter table public.preferencias_usuario
  add constraint preferencias_accion_rapida_valida
  check (
    clave <> 'menu.accion_rapida'
    or valor = any (array[
      '"lead"'::jsonb, '"vehiculo"'::jsonb, '"vehiculo-al-cotizar"'::jsonb, '"cotizacion"'::jsonb, '"proyecto"'::jsonb,
      '"seguimiento"'::jsonb, '"recordatorio"'::jsonb, '"evento"'::jsonb, '"tarea"'::jsonb
    ])
  );
